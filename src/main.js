const {
  app,
  BrowserWindow,
  ipcMain,
  shell,
  dialog,
  clipboard,
  powerSaveBlocker,
  nativeTheme,
  session,
} = require('electron');
const path = require('path');
const http = require('http');
const https = require('https');
const zlib = require('zlib');
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');

let mainWindow = null;
let keepAwakeId = null;
const pendingDownloadNames = new Map();
const downloadsStore = [];
let downloadsStoreLoaded = false;

function getDownloadsStoreFile() {
  return path.join(app.getPath('userData'), 'downloads.json');
}

function loadDownloadsStore() {
  if (downloadsStoreLoaded) return;
  downloadsStoreLoaded = true;
  try {
    const p = getDownloadsStoreFile();
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      if (Array.isArray(parsed)) {
        downloadsStore.splice(0, downloadsStore.length, ...parsed.slice(0, 60));
      }
    }
  } catch (_) {}
}

function saveDownloadsStore() {
  try {
    fs.writeFileSync(getDownloadsStoreFile(), JSON.stringify(downloadsStore.slice(0, 60), null, 2), 'utf8');
  } catch (_) {}
}
let remuxServer = null;
let remuxPort = 0;
let activeRemuxProc = null;
let resolvedFfmpegPath = null;
let resolvedFfprobePath = null;

// Prevent duplicate instances on Windows
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function sendToast(title, sub = '', kind = 'info') {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('cp-toast', { title, sub, kind });
    }
  } catch (_) {}
}

function releaseKeepAwake() {
  if (keepAwakeId !== null) {
    try {
      powerSaveBlocker.stop(keepAwakeId);
    } catch (_) {}
    keepAwakeId = null;
  }
}

/* ============================================================
   LOCAL FFMPEG AUDIO REMUX PROXY (Fixes silent AC3/EAC3/DTS/TrueHD
   movies inside Electron HTML5 <video> with zero video re-encoding)
   ============================================================ */
function findFfmpegPath() {
  if (resolvedFfmpegPath !== null) return resolvedFfmpegPath;
  const localAppData = process.env.LOCALAPPDATA || '';
  const candidates = [
    path.join(process.resourcesPath || '', 'ffmpeg.exe'),
    path.join(localAppData, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe'),
    'C:\\ffmpeg\\bin\\ffmpeg.exe',
    'C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe',
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) {
      resolvedFfmpegPath = p;
      return p;
    }
  }
  try {
    const res = spawnSync('where', ['ffmpeg'], { encoding: 'utf8', windowsHide: true });
    if (res.status === 0 && res.stdout) {
      const first = res.stdout.split(/\r?\n/).map((s) => s.trim()).find((s) => s && fs.existsSync(s));
      if (first) {
        resolvedFfmpegPath = first;
        return first;
      }
    }
  } catch (_) {}
  resolvedFfmpegPath = '';
  return '';
}

function findFfprobePath() {
  if (resolvedFfprobePath !== null) return resolvedFfprobePath;
  const ff = findFfmpegPath();
  if (ff) {
    const sibling = path.join(path.dirname(ff), 'ffprobe.exe');
    if (fs.existsSync(sibling)) {
      resolvedFfprobePath = sibling;
      return sibling;
    }
  }
  const localAppData = process.env.LOCALAPPDATA || '';
  const candidates = [
    path.join(process.resourcesPath || '', 'ffprobe.exe'),
    path.join(localAppData, 'Microsoft', 'WinGet', 'Links', 'ffprobe.exe'),
    'C:\\ffmpeg\\bin\\ffprobe.exe',
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) {
      resolvedFfprobePath = p;
      return p;
    }
  }
  try {
    const res = spawnSync('where', ['ffprobe'], { encoding: 'utf8', windowsHide: true });
    if (res.status === 0 && res.stdout) {
      const first = res.stdout.split(/\r?\n/).map((s) => s.trim()).find((s) => s && fs.existsSync(s));
      if (first) {
        resolvedFfprobePath = first;
        return first;
      }
    }
  } catch (_) {}
  resolvedFfprobePath = '';
  return '';
}

function stopActiveRemux() {
  if (activeRemuxProc) {
    try {
      activeRemuxProc.kill('SIGKILL');
    } catch (_) {}
    activeRemuxProc = null;
  }
}

function ensureRemuxServer() {
  if (remuxServer && remuxPort > 0) return remuxPort;
  const ffBin = findFfmpegPath();
  if (!ffBin) return 0;

  remuxServer = http.createServer((req, res) => {
    try {
      const parsed = new URL(req.url || '/', 'http://127.0.0.1');
      if (parsed.pathname !== '/remux') {
        res.writeHead(404);
        res.end();
        return;
      }
      const targetUrl = String(parsed.searchParams.get('u') || '').trim();
      const seekSec = Math.max(0, parseFloat(parsed.searchParams.get('t') || '0') || 0);
      const audioIdx = Math.max(0, Math.min(15, parseInt(parsed.searchParams.get('a') || '0', 10) || 0));
      const isHttp = /^https?:\/\//i.test(targetUrl);
      const isLocalFile = !isHttp && targetUrl.startsWith('file://');
      const inputArg = isLocalFile ? decodeURIComponent(targetUrl.replace(/^file:\/\/\//i, '')) : targetUrl;
      if (!isHttp && !(isLocalFile && fs.existsSync(inputArg))) {
        res.writeHead(400);
        res.end('invalid url');
        return;
      }

      stopActiveRemux();

      const args = ['-hide_banner', '-loglevel', 'error'];
      if (isHttp) {
        args.push(
          '-user_agent', 'Mozilla/5.0 (Linux; Android 14) CinemaPlus/2.19',
          '-reconnect', '1',
          '-reconnect_streamed', '1',
          '-reconnect_delay_max', '5'
        );
      }
      if (seekSec > 0) {
        args.push('-ss', String(seekSec));
      }
      args.push(
        '-i', inputArg,
        '-map', '0:v:0',
        '-map', `0:a:${audioIdx}?`,
        '-c:v', 'copy',
        '-c:a', 'aac',
        '-ac', '2',
        '-b:a', '192k',
        '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
        '-f', 'mp4',
        'pipe:1'
      );

      const ff = spawn(ffBin, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      activeRemuxProc = ff;

      res.writeHead(200, {
        'Content-Type': 'video/mp4',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      });

      ff.stdout.pipe(res);

      const cleanup = () => {
        if (activeRemuxProc === ff) activeRemuxProc = null;
        try { ff.kill('SIGKILL'); } catch (_) {}
      };
      req.on('close', cleanup);
      res.on('close', cleanup);
      ff.on('error', () => {
        cleanup();
        try { res.end(); } catch (_) {}
      });
      ff.on('exit', () => {
        if (activeRemuxProc === ff) activeRemuxProc = null;
        try { if (!res.writableEnded) res.end(); } catch (_) {}
      });
    } catch (_) {
      try {
        res.writeHead(500);
        res.end();
      } catch (__) {}
    }
  });

  remuxServer.listen(0, '127.0.0.1', () => {
    const addr = remuxServer.address();
    remuxPort = addr && typeof addr === 'object' ? addr.port : 0;
  });
  return remuxPort;
}

/* ============================================================
   NATIVE NODE HTTP/HTTPS BRIDGE (Fixes forbidden XHR headers:
   Host: mjappservers.com, custom User-Agent, MovieBox Content-Length,
   dead .cf host rewrite, gzip decompression & Windows-1256 Persian subs)
   ============================================================ */
function decodeResponseBuffer(buf) {
  const utf8 = buf.toString('utf8');
  if (utf8.includes('\uFFFD')) {
    try {
      return new TextDecoder('windows-1256').decode(buf);
    } catch (_) {
      return utf8;
    }
  }
  return utf8;
}

function performNodeRequest({ method = 'GET', url, headers = {}, body = '', requireOk = false }, redirectsLeft = 5) {
  return new Promise((resolve) => {
    try {
      let cleanUrl = String(url || '').trim().replace(/ /g, '%20');
      if (cleanUrl.includes('cdn.p1kp9726i2hf0yu21upnpio3bls6.cf')) {
        cleanUrl = cleanUrl.replace('cdn.p1kp9726i2hf0yu21upnpio3bls6.cf', '31.214.173.222');
      }

      const parsed = new URL(cleanUrl);
      const isHttps = parsed.protocol === 'https:';
      const transport = isHttps ? https : http;

      const reqHeaders = {};
      for (const [k, v] of Object.entries(headers || {})) {
        if (v !== undefined && v !== null) reqHeaders[k] = String(v);
      }

      const hasUA = Object.keys(reqHeaders).some((k) => k.toLowerCase() === 'user-agent');
      if (!hasUA) {
        reqHeaders['User-Agent'] = 'Mozilla/5.0 (Linux; Android 14) CinemaPlus/2.16';
      }
      const hasAE = Object.keys(reqHeaders).some((k) => k.toLowerCase() === 'accept-encoding');
      if (!hasAE) {
        reqHeaders['Accept-Encoding'] = 'gzip, deflate, br';
      }

      const methodUpper = String(method || 'GET').toUpperCase();
      let bodyBuf = null;
      if (methodUpper !== 'GET' && methodUpper !== 'HEAD' && body) {
        bodyBuf = Buffer.from(String(body), 'utf8');
        const hasCL = Object.keys(reqHeaders).some((k) => k.toLowerCase() === 'content-length');
        if (!hasCL) reqHeaders['Content-Length'] = String(bodyBuf.length);
      }

      const req = transport.request(
        {
          protocol: parsed.protocol,
          hostname: parsed.hostname,
          port: parsed.port || (isHttps ? 443 : 80),
          path: parsed.pathname + parsed.search,
          method: methodUpper,
          headers: reqHeaders,
          timeout: 10000,
        },
        (res) => {
          const code = res.statusCode || 0;
          if ([301, 302, 303, 307, 308].includes(code) && res.headers.location && redirectsLeft > 0) {
            res.resume();
            const nextUrl = new URL(res.headers.location, cleanUrl).toString();
            const nextMethod = code === 303 ? 'GET' : methodUpper;
            resolve(
              performNodeRequest(
                { method: nextMethod, url: nextUrl, headers: reqHeaders, body: nextMethod === 'GET' ? '' : body, requireOk },
                redirectsLeft - 1
              )
            );
            return;
          }

          const chunks = [];
          let stream = res;
          const enc = String(res.headers['content-encoding'] || '').toLowerCase();
          if (enc === 'gzip') stream = res.pipe(zlib.createGunzip());
          else if (enc === 'deflate') stream = res.pipe(zlib.createInflate());
          else if (enc === 'br' && typeof zlib.createBrotliDecompress === 'function') {
            stream = res.pipe(zlib.createBrotliDecompress());
          }

          stream.on('data', (c) => chunks.push(c));
          stream.on('end', () => {
            if (requireOk && (code < 200 || code >= 300)) {
              resolve('');
              return;
            }
            resolve(decodeResponseBuffer(Buffer.concat(chunks)));
          });
          stream.on('error', () => resolve(''));
        }
      );

      req.on('timeout', () => {
        req.destroy();
        resolve('');
      });
      req.on('error', () => resolve(''));

      if (bodyBuf) req.write(bodyBuf);
      req.end();
    } catch (_) {
      resolve('');
    }
  });
}

ipcMain.handle('cp-net-request-async', async (_event, payload) => {
  let parsedHeaders = {};
  try {
    if (payload && payload.headersJson) parsedHeaders = JSON.parse(payload.headersJson);
  } catch (_) {}

  try {
    return (
      (await performNodeRequest({
        method: payload?.method || 'GET',
        url: payload?.url || '',
        headers: parsedHeaders,
        body: payload?.body || '',
        requireOk: !!payload?.requireOk,
      })) || ''
    );
  } catch (_) {
    return '';
  }
});

ipcMain.on('cp-net-request', (event, payload) => {
  let parsedHeaders = {};
  try {
    if (payload && payload.headersJson) parsedHeaders = JSON.parse(payload.headersJson);
  } catch (_) {}

  performNodeRequest({
    method: payload?.method || 'GET',
    url: payload?.url || '',
    headers: parsedHeaders,
    body: payload?.body || '',
    requireOk: !!payload?.requireOk,
  })
    .then((text) => {
      event.returnValue = text || '';
    })
    .catch(() => {
      event.returnValue = '';
    });
});

/* ============================================================
   IMAGE INTERCEPTOR (Fixes 31.214.173.* Host header & dead .cf)
   ============================================================ */
function setupNetworkInterceptors() {
  const ses = session.defaultSession;

  ses.webRequest.onBeforeRequest(
    { urls: ['*://cdn.p1kp9726i2hf0yu21upnpio3bls6.cf/*', '*://almasmovie.org/*'] },
    (details, callback) => {
      let redirectURL = details.url;
      if (redirectURL.includes('cdn.p1kp9726i2hf0yu21upnpio3bls6.cf')) {
        redirectURL = redirectURL.replace('cdn.p1kp9726i2hf0yu21upnpio3bls6.cf', '31.214.173.222');
      } else if (redirectURL.includes('almasmovie.org')) {
        redirectURL = redirectURL.replace('almasmovie.org', 'almasandroid.com');
      }
      callback({ redirectURL });
    }
  );

  ses.webRequest.onBeforeSendHeaders(
    { urls: ['http://31.214.173.76/*', 'http://31.214.173.222/*'] },
    (details, callback) => {
      const requestHeaders = { ...details.requestHeaders };
      requestHeaders['Host'] = 'mjappservers.com';
      requestHeaders['User-Agent'] = 'Mozilla/5.0 (Linux; Android 14) CinemaPlus/2.15';
      callback({ requestHeaders });
    }
  );
}

/* ============================================================
   MAIN WINDOW
   ============================================================ */
function createWindow() {
  nativeTheme.themeSource = 'dark';

  const iconCandidate = path.join(__dirname, '..', 'build', 'icon.png');
  const winOpts = {
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 620,
    title: 'سینما پلاس | CinemaPlus',
    backgroundColor: '#05070D',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false,
    },
  };
  if (fs.existsSync(iconCandidate)) winOpts.icon = iconCandidate;

  mainWindow = new BrowserWindow(winOpts);

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  mainWindow.on('closed', () => {
    releaseKeepAwake();
    mainWindow = null;
  });

  // F11 toggles fullscreen cleanly on Windows
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'www', 'index.html'));

  // External links open in default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (url.startsWith('http://') || url.startsWith('https://')) {
        shell.openExternal(url);
      }
    }
  });

  // Download Manager: preserves requested movie filename + extension
  mainWindow.webContents.session.on('will-download', (event, item) => {
    const chain = item.getURLChain();
    let preferredName = pendingDownloadNames.get(item.getURL());
    if (!preferredName && chain.length) {
      for (const u of chain) {
        if (pendingDownloadNames.has(u)) {
          preferredName = pendingDownloadNames.get(u);
          pendingDownloadNames.delete(u);
          break;
        }
      }
    }
    pendingDownloadNames.delete(item.getURL());

    const rawName = (preferredName || item.getFilename() || 'cinemaplus_video.mp4')
      .replace(/[<>:"/\\|?*]+/g, '_')
      .trim();
    const safeName = /\.(mp4|mkv|avi|mov|webm|srt|vtt)$/i.test(rawName) ? rawName : `${rawName}.mp4`;

    const savePath = dialog.showSaveDialogSync(mainWindow, {
      defaultPath: path.join(app.getPath('downloads'), safeName),
      title: 'ذخیره فایل ویدیویی',
      filters: [
        { name: 'ویدیو (MP4 / MKV)', extensions: ['mp4', 'mkv', 'webm', 'avi'] },
        { name: 'همه فایل‌ها', extensions: ['*'] },
      ],
    });

    if (!savePath) {
      item.cancel();
      return;
    }

    item.setSavePath(savePath);
    sendToast('دانلود آغاز شد', path.basename(savePath), 'info');

    loadDownloadsStore();
    const dlEntry = {
      id: 'dl-' + Date.now().toString(36),
      title: path.basename(savePath),
      filename: path.basename(savePath),
      status: 'running',
      downloadedBytes: 0,
      totalBytes: item.getTotalBytes() || 0,
      localPath: 'file:///' + savePath.replace(/\\/g, '/'),
      savePath,
      createdAt: Date.now(),
    };
    downloadsStore.unshift(dlEntry);
    saveDownloadsStore();

    item.on('updated', () => {
      dlEntry.downloadedBytes = item.getReceivedBytes() || 0;
      dlEntry.totalBytes = item.getTotalBytes() || dlEntry.totalBytes;
      dlEntry.status = 'running';
    });

    item.once('done', (_e, state) => {
      dlEntry.downloadedBytes = item.getReceivedBytes() || dlEntry.downloadedBytes;
      dlEntry.totalBytes = item.getTotalBytes() || dlEntry.totalBytes;
      if (state === 'completed') {
        dlEntry.status = 'completed';
        sendToast('دانلود با موفقیت کامل شد', path.basename(savePath), 'success');
      } else if (state === 'cancelled') {
        dlEntry.status = 'failed';
        sendToast('دانلود لغو شد', '', 'warning');
      } else {
        dlEntry.status = 'failed';
        sendToast('دانلود ناموفق بود', 'اتصال اینترنت را بررسی کنید', 'error');
      }
      saveDownloadsStore();
    });
  });
}

// Audio Remux Proxy URL (for AC3/E-AC3/DTS movies & multi-track dub switching on Windows)
ipcMain.on('cp-get-remux-url', (event, payload) => {
  const url = String(payload?.url || '').trim();
  const seekSec = Math.max(0, Math.floor(Number(payload?.seekSec) || 0));
  const audioIdx = Math.max(0, Math.min(15, Math.floor(Number(payload?.audioIdx) || 0)));
  if (!url || !findFfmpegPath()) {
    event.returnValue = '';
    return;
  }
  if (!remuxPort && remuxServer) {
    const addr = remuxServer.address();
    remuxPort = addr && typeof addr === 'object' ? addr.port : 0;
  }
  if (!remuxPort) {
    event.returnValue = '';
    return;
  }
  event.returnValue = `http://127.0.0.1:${remuxPort}/remux?u=${encodeURIComponent(url)}&t=${seekSec}&a=${audioIdx}&_=${Date.now()}`;
});

ipcMain.handle('cp-probe-audio-tracks', async (_event, targetUrl) => {
  const url = String(targetUrl || '').trim();
  const probeBin = findFfprobePath();
  if (!url || !probeBin || !/^https?:\/\//i.test(url)) return [];
  return new Promise((resolve) => {
    try {
      const child = spawn(
        probeBin,
        [
          '-v', 'quiet',
          '-print_format', 'json',
          '-show_streams',
          '-select_streams', 'a',
          '-user_agent', 'Mozilla/5.0 (Linux; Android 14) CinemaPlus/2.18',
          url,
        ],
        { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }
      );
      let out = '';
      const timer = setTimeout(() => {
        try { child.kill('SIGKILL'); } catch (_) {}
        resolve([]);
      }, 8000);
      child.stdout.on('data', (d) => { out += d.toString('utf8'); });
      child.on('error', () => { clearTimeout(timer); resolve([]); });
      child.on('close', () => {
        clearTimeout(timer);
        try {
          const parsed = JSON.parse(out || '{}');
          const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
          resolve(
            streams.map((s, idx) => ({
              index: idx,
              codec: s.codec_name || '',
              channels: Number(s.channels) || 2,
              lang: s.tags?.language || s.tags?.LANGUAGE || '',
              title: s.tags?.title || s.tags?.TITLE || '',
            }))
          );
        } catch (_) {
          resolve([]);
        }
      });
    } catch (_) {
      resolve([]);
    }
  });
});

ipcMain.on('cp-stop-remux', () => {
  stopActiveRemux();
});

ipcMain.on('cp-set-theme', (_e, isLight) => {
  nativeTheme.themeSource = isLight ? 'light' : 'dark';
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setBackgroundColor(isLight ? '#F3F6FB' : '#05070D');
  }
});

// Fullscreen toggle & exit
ipcMain.on('cp-toggle-fullscreen', () => {
  if (!mainWindow) return;
  mainWindow.setFullScreen(!mainWindow.isFullScreen());
});

ipcMain.on('cp-exit-fullscreen', () => {
  if (!mainWindow) return;
  if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
});

ipcMain.handle('cp-get-downloads', () => {
  loadDownloadsStore();
  return downloadsStore.map((d) => ({
    id: d.id,
    title: d.title,
    filename: d.filename,
    status: d.status === 'completed' && d.savePath && !fs.existsSync(d.savePath) ? 'failed' : d.status,
    downloadedBytes: d.downloadedBytes || 0,
    totalBytes: d.totalBytes || 0,
    localPath: d.localPath || '',
  }));
});

ipcMain.on('cp-delete-download', (_e, id) => {
  loadDownloadsStore();
  const idx = downloadsStore.findIndex((d) => String(d.id) === String(id));
  if (idx >= 0) {
    const [removed] = downloadsStore.splice(idx, 1);
    if (removed?.savePath && fs.existsSync(removed.savePath)) {
      try { fs.unlinkSync(removed.savePath); } catch (_) {}
    }
    saveDownloadsStore();
  }
});

// Download request from web UI
ipcMain.on('cp-download', (_e, { url, filename }) => {
  if (!mainWindow || !url) return;
  if (filename) pendingDownloadNames.set(url, filename);
  mainWindow.webContents.downloadURL(url);
});

// Keep display awake while watching
ipcMain.on('cp-keep-awake', (_e, enabled) => {
  if (enabled && keepAwakeId === null) {
    keepAwakeId = powerSaveBlocker.start('prevent-display-sleep');
  } else if (!enabled) {
    releaseKeepAwake();
  }
});

// Clipboard
ipcMain.on('cp-copy', (_e, text) => {
  clipboard.writeText(text || '');
});

// External player detection (VLC -> PotPlayer -> MPC-HC -> mpv -> default OS handler)
function findExternalPlayer() {
  const players = [
    {
      name: 'vlc',
      paths: [
        'C:\\Program Files\\VideoLAN\\VLC\\vlc.exe',
        'C:\\Program Files (x86)\\VideoLAN\\VLC\\vlc.exe',
      ],
      buildArgs: (url, title, sub) => {
        const args = [url];
        if (title) args.push(`--meta-title=${title}`);
        if (sub) args.push(`--sub-file=${sub}`);
        return args;
      },
    },
    {
      name: 'potplayer',
      paths: [
        'C:\\Program Files\\DAUM\\PotPlayer\\PotPlayerMini64.exe',
        'C:\\Program Files (x86)\\DAUM\\PotPlayer\\PotPlayerMini.exe',
      ],
      buildArgs: (url, _title, sub) => (sub ? [url, `/sub=${sub}`] : [url]),
    },
    {
      name: 'mpc-hc',
      paths: [
        'C:\\Program Files\\MPC-HC\\mpc-hc64.exe',
        'C:\\Program Files (x86)\\K-Lite Codec Pack\\MPC-HC64\\mpc-hc64.exe',
      ],
      buildArgs: (url, _title, sub) => (sub ? [url, '/sub', sub] : [url]),
    },
    {
      name: 'mpv',
      paths: ['C:\\Program Files\\mpv\\mpv.exe'],
      buildArgs: (url, _title, sub) => (sub ? [url, `--sub-file=${sub}`] : [url]),
    },
  ];

  for (const player of players) {
    for (const p of player.paths) {
      if (fs.existsSync(p)) return { exe: p, buildArgs: player.buildArgs, name: player.name };
    }
  }
  return null;
}

ipcMain.on('cp-play-external', (_e, { url, title, subtitleUrl }) => {
  if (!url) return;
  const found = findExternalPlayer();
  if (found) {
    try {
      const args = found.buildArgs(url, title || '', subtitleUrl || '');
      const child = spawn(found.exe, args, { detached: true, stdio: 'ignore' });
      child.unref();
      sendToast(`در حال پخش در ${found.name.toUpperCase()}`, title || '', 'info');
      return;
    } catch (_) {}
  }
  shell.openExternal(url);
});

app.whenReady().then(() => {
  setupNetworkInterceptors();
  ensureRemuxServer();
  createWindow();
});

app.on('before-quit', () => {
  stopActiveRemux();
  try { remuxServer?.close(); } catch (_) {}
});

app.on('window-all-closed', () => {
  releaseKeepAwake();
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
