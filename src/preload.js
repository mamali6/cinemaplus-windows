// Preload: provides window.AndroidBridge on Windows desktop so www/app.js
// runs identically to Android while routing network calls through Node's
// native http/https module (fixing Chromium's forbidden Host/User-Agent headers).
const { contextBridge, ipcRenderer, clipboard } = require('electron');

function nativeFetchAsync(url, headersJson) {
  return ipcRenderer
    .invoke('cp-net-request-async', {
      method: 'GET',
      url,
      headersJson: headersJson || '',
      body: '',
      requireOk: true,
    })
    .catch(() => '');
}

function nativeRequestAsync(method, url, headersJson, bodyStr) {
  return ipcRenderer
    .invoke('cp-net-request-async', {
      method: method || 'GET',
      url,
      headersJson: headersJson || '',
      body: bodyStr || '',
      requireOk: false,
    })
    .catch(() => '');
}

function nativeFetch(url, headersJson) {
  try {
    return (
      ipcRenderer.sendSync('cp-net-request', {
        method: 'GET',
        url,
        headersJson: headersJson || '',
        body: '',
        requireOk: true,
      }) || ''
    );
  } catch (_) {
    return '';
  }
}

function nativeRequest(method, url, headersJson, bodyStr) {
  try {
    return (
      ipcRenderer.sendSync('cp-net-request', {
        method: method || 'GET',
        url,
        headersJson: headersJson || '',
        body: bodyStr || '',
        requireOk: false,
      }) || ''
    );
  } catch (_) {
    return '';
  }
}

function showToast(title, sub = '', kind = 'info') {
  try {
    window.dispatchEvent(
      new CustomEvent('cp-desktop-toast', {
        detail: { title: String(title || ''), sub: String(sub || ''), kind },
      })
    );
  } catch (_) {}
}

ipcRenderer.on('cp-toast', (_e, payload) => {
  if (payload && typeof payload === 'object') {
    showToast(payload.title || '', payload.sub || '', payload.kind || 'info');
  } else if (payload) {
    showToast(String(payload), '', 'info');
  }
});

contextBridge.exposeInMainWorld('AndroidBridge', {
  nativeFetch,
  nativeRequest,
  nativeFetchAsync,
  nativeRequestAsync,
  // playNative is intentionally omitted so playVideo() uses the built-in HTML5 player on desktop.
  playExternal: (url, title, subtitleUrl) =>
    ipcRenderer.send('cp-play-external', {
      url,
      title: title || '',
      subtitleUrl: subtitleUrl || '',
    }),
  downloadMovie: (url, filename, title) =>
    ipcRenderer.send('cp-download', {
      url,
      filename: filename || '',
      title: title || '',
    }),
  getDownloadsList: () => ipcRenderer.invoke('cp-get-downloads').catch(() => []),
  deleteLocalDownload: (id) => ipcRenderer.send('cp-delete-download', String(id || '')),
  shareMovie: (title, text) => {
    try {
      clipboard.writeText(`${title}\n${text}`);
    } catch (_) {
      ipcRenderer.send('cp-copy', `${title}\n${text}`);
    }
    showToast('متن اشتراک کپی شد', title || '', 'success');
  },
  toast: (message) => showToast(message, '', 'info'),
  toggleFullscreen: () => ipcRenderer.send('cp-toggle-fullscreen'),
  setOrientation: (orientation) => {
    if (orientation === 'portrait') {
      ipcRenderer.send('cp-exit-fullscreen');
    }
  },
  copyToClipboard: (text) => {
    try {
      clipboard.writeText(text || '');
    } catch (_) {
      ipcRenderer.send('cp-copy', text || '');
    }
  },
  setKeepScreenOn: (enabled) => ipcRenderer.send('cp-keep-awake', !!enabled),
  setThemeMode: (isLight) => ipcRenderer.send('cp-set-theme', !!isLight),
  getAudioRemuxUrl: (url, seekSec = 0, audioIdx = 0) => {
    try {
      return ipcRenderer.sendSync('cp-get-remux-url', { url, seekSec, audioIdx }) || '';
    } catch (_) {
      return '';
    }
  },
  probeAudioTracks: (url) => ipcRenderer.invoke('cp-probe-audio-tracks', url).catch(() => []),
  stopAudioRemux: () => ipcRenderer.send('cp-stop-remux'),
  vibrate: () => {},
});
