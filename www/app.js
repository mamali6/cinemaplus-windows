// ====================================================
// CINEMA PLUS PRO v2.1 - DIRECT ORIGINAL APIS + SUBTITLES
// ====================================================

const ALMAS_HEADERS = {
  'Accept': 'application/json',
  'Content-Type': 'application/json',
  'X-Almas-App-Version-Code': '51',
  'X-Almas-App-Version-Name': '3.0.0',
  'X-Almas-Client': 'android',
  'X-Almas-Platform': 'android_mobile',
  'X-Almas-Device-Id': 'a1b2c3d4e5f67890',
  'X-Almas-Device-Model': 'SM-G998B',
  'X-Almas-OS-Version': '33',
  'User-Agent': 'okhttp/4.12.0'
};

const MJ_HEADERS = {
  'API-KEY': '1661e8b60126d9f9',
  'Host': 'mjappservers.com',
  'User-Agent': 'okhttp/4.9.0'
};

// ElmasTV — same API family as MovieJavan (shared API-KEY 1661e8b60126d9f9).
// Base verified live 2026-11-06: https://elmasappapi.cyou/elmas/api
// Common query (the app itself builds URLs with && separators):
//   api_secret_key=1661e8b60126d9f9&&version=55&&country=IR
const ELMAS_HEADERS = {
  'API-KEY': '1661e8b60126d9f9',
  'User-Agent': 'okhttp/4.9.0'
};
const ELMAS_Q = 'api_secret_key=1661e8b60126d9f9&&version=55&&country=IR';

// ----------------------------------------------------
// MovieBox (Transsion OneRoom BFF) — sixth hub, v2.13.0
// Base verified live 2026-11-06 from aeza (Finland IP): https://api6.aoneroom.com
// Auth: Bearer JWT read from the admin panel (cfg.movieboxToken); the token
// is NEVER baked into the app. Every BFF call also passes ?host=<base> and
// is signed with the Transsion gateway v2 scheme (HmacMD5, key version 2).
// Region note: US/UK IPs get 403 even with a valid token; Finland passes;
// Iran is untested — only the owner's phone can confirm.
// Play-info note (verified live 2026-11-06): the BFF answers 200/code 0 with
// real streams, but from this token/region every stream is the same 23-second
// preview clip (macdn …80da52722ee7de7a4303290af6783424.mp4, 824720 bytes) —
// full-length playback is region/account dependent and must be confirmed on
// the owner's phone. Search is NOT supported (no endpoint found) — the
// moviebox search branches return [] without calling the API.
// MD5/HMAC/signature code below is the exact code verified against
// ~/workspace/moviebox/mbsign.py (fixed-ts signatures match byte-for-byte).
// ----------------------------------------------------
const MB_BASE = 'https://api6.aoneroom.com';
let MOVIEBOX_TOKEN = '';
const MOVIEBOX_SUBJECTS = {};
const MB_SECRET_B64 = '76iRl07s0xSN9jqmEWAt79EBJZulIQIsV64FZr2O';

// MD5 (pure JS; RFC 1321) — WebCrypto has no MD5.
const MD5_K = [
  0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
  0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
  0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
  0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
  0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
  0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
  0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
  0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391
];
const MD5_S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
               5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
               4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
               6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
function md5Raw(msgBytes) {
  const msg = msgBytes;
  const bitLen = msg.length * 8;
  const paddedLen = (((msg.length + 8) >> 6) + 1) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(msg);
  buf[msg.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, bitLen & 0xffffffff, true);
  dv.setUint32(paddedLen - 4, Math.floor(bitLen / 0x100000000), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const rotl = (x, c) => (x << c) | (x >>> (32 - c));
  for (let off = 0; off < paddedLen; off += 64) {
    const M = new Array(16);
    for (let i = 0; i < 16; i++) M[i] = dv.getUint32(off + i * 4, true);
    let a = a0, b = b0, c = c0, d = d0;
    for (let i = 0; i < 64; i++) {
      let f, g;
      if (i < 16) { f = (b & c) | (~b & d); g = i; }
      else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      const tmp = d;
      d = c;
      c = b;
      b = (b + rotl((a + f + MD5_K[i] + M[g]) | 0, MD5_S[i])) | 0;
      a = tmp;
    }
    a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
  }
  const out = new Uint8Array(16);
  const od = new DataView(out.buffer);
  od.setUint32(0, a0, true); od.setUint32(4, b0, true);
  od.setUint32(8, c0, true); od.setUint32(12, d0, true);
  return out;
}
function md5Bytes(input) {
  return md5Raw(typeof input === 'string' ? new TextEncoder().encode(input) : input);
}
function md5Hex(s) {
  return [...md5Bytes(s)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function b64Bytes(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function b64DecodeBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function hmacMd5Bytes(keyBytes, msgStr) {
  let key = keyBytes;
  if (key.length > 64) key = md5Raw(key);
  const block = new Uint8Array(64);
  block.set(key.subarray(0, 64));
  const ipad = new Uint8Array(64), opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) { ipad[i] = block[i] ^ 0x36; opad[i] = block[i] ^ 0x5c; }
  const msgBytes = new TextEncoder().encode(msgStr);
  const inner = new Uint8Array(64 + msgBytes.length);
  inner.set(ipad); inner.set(msgBytes, 64);
  const innerHash = md5Raw(inner);
  const outer = new Uint8Array(64 + 16);
  outer.set(opad); outer.set(innerHash, 64);
  return md5Raw(outer);
}

// Transsion gateway v2 signature (mirrors ~/workspace/moviebox/mbsign.py).
// canonical = METHOD\naccept\ncontentType\nbodyLen\nts\nmd5hex(body)\npath?query-sorted-by-key
// accept is always '' (no Accept header is sent), contentType is
// 'application/json' for POSTs with a JSON body, '' for GETs.
function mbCanonical(method, url, bodyStr, accept, contentType, ts) {
  const u = new URL(url);
  let path = u.pathname;
  if (u.search) {
    const pairs = u.search.slice(1).split('&').map(p => {
      const ix = p.indexOf('=');
      const k = decodeURIComponent((ix >= 0 ? p.slice(0, ix) : p).replace(/\+/g, ' '));
      const v = decodeURIComponent((ix >= 0 ? p.slice(ix + 1) : '').replace(/\+/g, ' '));
      return [k, v];
    }).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
    path += '?' + pairs.map(p => p[0] + '=' + p[1]).join('&');
  }
  const bodyLen = !bodyStr ? '' : String(new TextEncoder().encode(bodyStr).length);
  const bodyMd5 = !bodyStr ? '' : md5Hex(bodyStr.slice(0, 102400));
  return [method.toUpperCase(), accept || '', contentType || '', bodyLen, String(ts), bodyMd5, path].join('\n');
}
function mbSign(method, url, bodyStr, accept, contentType, ts) {
  ts = ts || Date.now();
  const canon = mbCanonical(method, url, bodyStr || '', accept || '', contentType || '', ts);
  const key = b64DecodeBytes(MB_SECRET_B64);
  const sig = b64Bytes(hmacMd5Bytes(key, canon));
  return ts + '|2|' + sig;
}

// X-Client-Info (shape from the decompiled app, yg/b.java c();
// fabricated values are accepted). Device id is generated once per install.
let MB_DEVICE_ID = null;
function mbDeviceId() {
  if (MB_DEVICE_ID) return MB_DEVICE_ID;
  try { MB_DEVICE_ID = localStorage.getItem('cp_mb_device_id') || ''; } catch (e) {}
  if (!MB_DEVICE_ID) {
    MB_DEVICE_ID = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.floor(Math.random() * 16);
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
    try { localStorage.setItem('cp_mb_device_id', MB_DEVICE_ID); } catch (e) {}
  }
  return MB_DEVICE_ID;
}
function mbClientInfo() {
  return JSON.stringify({
    package_name: 'com.community.oneroom',
    version_name: '4.0.03.0930.03',
    version_code: 50020132,
    os: 'android',
    os_version: '13',
    device_id: mbDeviceId(),
    install_store: 'gp',
    brand: 'samsung',
    model: 'SM-A546B',
    system_language: 'en',
    net: 'wifi',
    region: 'IR',
    timezone: 'Asia/Tehran',
    sp_code: ''
  });
}

// Toast once per session when MovieBox answers 401/403/407 (expired token
// or region block); the hub then just shows empty instead of crashing.
let MB_AUTH_WARNED = false;
function mbAuthFail() {
  if (MB_AUTH_WARNED) return;
  MB_AUTH_WARNED = true;
  if (window.AndroidBridge?.toast) window.AndroidBridge.toast('مووی‌باکس در دسترس نیست — توکن یا منطقه');
}

// Signed MovieBox call. Primary path is the native bridge (OkHttp, no CORS,
// Content-Length set automatically for POST bodies — the gateway requires
// it). Falls back to the GET-only bridge for GETs, then to web fetch.
async function mbFetch(method, url, bodyObj) {
  if (!MOVIEBOX_TOKEN) return null;
  const bodyStr = bodyObj ? JSON.stringify(bodyObj) : '';
  const headers = {
    'Authorization': 'Bearer ' + MOVIEBOX_TOKEN,
    'X-Client-Info': mbClientInfo(),
    'X-Client-Status': '1',
    'x-tr-signature': mbSign(method, url, bodyStr, '', bodyObj ? 'application/json' : '')
  };
  if (bodyObj) headers['Content-Type'] = 'application/json';
  const checkAuth = (parsed) => {
    if (parsed && (parsed.code === 401 || parsed.code === 403 || parsed.code === 407)) { mbAuthFail(); return true; }
    return false;
  };
  if (window.AndroidBridge?.nativeRequestAsync || window.AndroidBridge?.nativeRequest || window.AndroidBridge?.nativeFetch) {
    try {
      const out = await callNativeHttp(method, url, headers, bodyStr);
      if (out && out.length > 5) {
        const parsed = JSON.parse(out);
        if (checkAuth(parsed)) return null;
        return parsed;
      }
    } catch (e) {}
  }
  if (method === 'POST') {
    // The feed is POST-only; without nativeRequest there is no way to send it.
    if (window.AndroidBridge?.toast) window.AndroidBridge.toast('مووی‌باکس در این نسخه پشتیبانی نمی‌شود');
    return null;
  }
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(url, { method, headers: { ...headers, 'Accept': '' }, signal: ctrl.signal });
    clearTimeout(tid);
    if (!res.ok) { if (res.status === 401 || res.status === 403 || res.status === 407) mbAuthFail(); return null; }
    const parsed = await res.json();
    if (checkAuth(parsed)) return null;
    return parsed;
  } catch (e) {}
  return null;
}

function mbHostQ(path) {
  return `${MB_BASE}${path}${path.includes('?') ? '&' : '?'}host=${encodeURIComponent(MB_BASE)}`;
}
async function mbPlayInfo(subjectId, se, ep) {
  const res = await mbFetch('GET', mbHostQ(`/wefeed-mobile-bff/subject-api/play-info?subjectId=${subjectId}&se=${se}&ep=${ep}`));
  return res?.data || null;
}
// Subtitle files (OpenSubtitles-backed, separate SRT/VTT files — not hardsub).
// Prefer Persian, then English.
async function mbSubtitleUrl(subjectId, season, episode) {
  const res = await mbFetch('GET', mbHostQ(`/wefeed-mobile-bff/subject-api/subtitle-search?subjectId=${subjectId}&season=${season}&episode=${episode}`));
  const items = res?.data?.items || [];
  if (!items.length) return '';
  const fa = items.find(s => s.lan === 'fa');
  const en = items.find(s => s.lan === 'en');
  return (fa || en || items[0]).url || '';
}
function mbFmtSize(bytesStr) {
  const n = Number(bytesStr) || 0;
  if (!n) return '';
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  return Math.round(n / 1024) + ' KB';
}
function mbBestResolution(resolutions) {
  const list = String(resolutions || '').split(',').map(r => parseInt(r, 10) || 0);
  return Math.max.apply(null, list.concat([0]));
}
function mbStreamQuality(s) {
  const best = mbBestResolution(s.resolutions);
  return (best ? best + 'p' : 'HD') + (s.codecName ? ' ' + String(s.codecName).toUpperCase() : '');
}

// Feed items carry the full subject (title/poster/description/genre/
// releaseDate/imdbRate) but openDetails only receives id/source/type, so the
// raw subjects are cached here (and in localStorage, so opening an item from
// history after a restart still shows its title/poster).
const MB_SUBJECTS_KEY = 'cp_mb_subjects_v1';
try {
  const savedMb = JSON.parse(localStorage.getItem(MB_SUBJECTS_KEY) || 'null');
  if (savedMb) Object.assign(MOVIEBOX_SUBJECTS, savedMb);
} catch (e) {}
let mbCacheTimer = null;
function mbCacheSubjectsSoon() {
  if (mbCacheTimer) return;
  mbCacheTimer = setTimeout(() => {
    mbCacheTimer = null;
    try {
      const keys = Object.keys(MOVIEBOX_SUBJECTS).slice(-120);
      const slim = {};
      keys.forEach(k => { slim[k] = MOVIEBOX_SUBJECTS[k]; });
      localStorage.setItem(MB_SUBJECTS_KEY, JSON.stringify(slim));
    } catch (e) {}
  }, 500);
}

// MovieBox feed item: {type, subject: {subjectId, subjectType (1=movie,
// 2=series), title, description, releaseDate, genre, cover:{url},
// imdbRatingValue, ...}} — see ~/workspace/moviebox/api/trending-v2-trending-p1.json
function mapMovieboxItem(it) {
  const s = it.subject || it;
  const sid = String(s.subjectId || s.id || '');
  if (sid) {
    MOVIEBOX_SUBJECTS[sid] = s;
    mbCacheSubjectsSoon();
  }
  const isSeries = s.subjectType === 2;
  return {
    id: sid,
    title: (s.title || '').trim(),
    type: isSeries ? 'series' : 'movie',
    year: String(s.releaseDate || '').substring(0, 4),
    imdb_rating: s.imdbRatingValue || 'HD',
    poster_url: fixImageUrl((s.cover && s.cover.url) || '', 'moviebox'),
    source: 'moviebox',
    sourceName: 'MovieBox'
  };
}

// Home tabs confirmed live 2026-11-06 via GET bottom-tab (see
// ~/workspace/moviebox/api/bottom-tab.json). The Trending tab is type
// TrenTab; the rest are OperateTab and all work with POST trending/v2.
// (Midnight 🔞 is deliberately excluded; TVChannel is live TV, not VOD.)
const MB_TABS = {
  all: ['Trending', '1'],
  movie: ['Movie', '2'],
  series: ['TVshow', '5'],
  Animation: ['Animation', '8'],
  Kids: ['Kids', '23'],
  Education: ['Education', '3'],
  Music: ['Music', '4'],
  Game: ['Game', '11'],
  Football: ['Football', '33'],
  Wrestling: ['Wrestling', '37'],
  ShortTV_Discover: ['ShortTV_Discover', '13']
};

const API_CONFIG = {
  almas: {
    direct: 'https://almasandroid.com/api/almas/v1',
    edge: 'https://cinema.netvds.ir/api',
    fallback: 'https://c.q6v.ir/almas/api'
  },
  moviejavan: {
    direct: 'http://31.214.173.222/playstore/rest-api/v100',
    edge: 'https://cinemaplus-proxy.global.ssl.fastly.net/mj',
    fallback: 'https://cinemaplus-proxy.global.ssl.fastly.net/mj-direct'
  },
  animeon: {
    direct: 'http://31.214.173.222/playstore/rest-api/v100',
    edge: 'https://cinemaplus-proxy.global.ssl.fastly.net/ao',
    fallback: 'https://cinemaplus-proxy.global.ssl.fastly.net/mj-direct'
  },
  bolboljan: {
    direct: 'https://seo2024.ir/wp-json/mapi/v1',
    edge: 'https://heztner.top/wp-json/mapi/v1',
    fallback: 'https://heztner.top/wp-json/mapi/v1'
  },
  elmas: {
    direct: 'https://elmasappapi.cyou/elmas/api',
    edge: null,
    fallback: null
  },
  fjios: {
    // Panel proxy (credentials stay in the panel; see FJ wrappers below).
    direct: 'https://fj-ios.com',
    edge: 'https://panel.netvds.ir/api/fjios',
    fallback: null
  },
  moviebox: {
    direct: 'https://api6.aoneroom.com',
    edge: null,
    fallback: null
  }
};

// Bolboljan (بلبل‌جان) — WordPress mapi/v1 client helpers
function asArray(x) {
  if (Array.isArray(x)) return x;
  if (x && typeof x === 'object') return Object.values(x);
  return [];
}

async function bbFetch(path) {
  return smartFetch(`${API_CONFIG.bolboljan.direct}${path}`, {}, `${API_CONFIG.bolboljan.edge}${path}`);
}

function mapBolboljanItem(it) {
  const isSeries = it.type === 'serie' || it.type === 'series' || it.type === 'tvseries';
  return {
    id: String(it.id),
    title: (it.title || it.fa_title || '').trim(),
    type: isSeries ? 'series' : 'movie',
    year: String(it.release || '').substring(0, 4),
    imdb_rating: it.imdb_rate || 'HD',
    poster_url: it.thumbnail || it.image || '',
    source: 'bolboljan',
    sourceName: 'بلبل‌جان'
  };
}

// ElmasTV — same response family as MovieJavan (videos_id / is_tvseries /
// poster_url). List items carry is_tvseries as '1'/'0' (string) or 1/0 (int).
function mapElmasItem(it) {
  const isSeries = it.is_tvseries === '1' || it.is_tvseries === 1;
  return {
    id: String(it.videos_id || it.id),
    title: (it.title || '').trim(),
    type: isSeries ? 'series' : 'movie',
    year: String(it.release || '').substring(0, 4),
    imdb_rating: it.imdb_rating || 'HD',
    poster_url: fixImageUrl(it.poster_url || it.thumbnail_url || '', 'elmas'),
    source: 'elmas',
    sourceName: 'ElmasTV'
  };
}

// Filmju (فیلم‌جو) — panel proxy returns ElmasTV-shaped JSON. List items
// carry type as 'movie'/'tvseries' (string), not is_tvseries.
function mapFjiosItem(it) {
  const isSeries = it.type === 'tvseries' || it.type === 'series';
  return {
    id: String(it.videos_id || it.id),
    title: (it.title || '').trim(),
    type: isSeries ? 'series' : 'movie',
    year: String(it.release || '').substring(0, 4),
    imdb_rating: it.imdb_rating || 'HD',
    poster_url: fixImageUrl(it.poster_url || it.thumbnail_url || '', 'fjios'),
    source: 'fjios',
    sourceName: 'فیلم‌جو'
  };
}

// ---------------------------------------------------------------------------
// Filmju via the admin panel proxy (owner's design, 2026-12-11; tab visible
// in-app since 2026-12-25): the Filmju credentials live ONLY in the panel
// (admin UI -> cfg KV) and never reach the app or its users. The panel logs
// in to fj-ios.com server-side and returns ElmasTV-shaped JSON from
// /api/fjios/*. No in-app credential entry, nothing stored on the phone.
// ---------------------------------------------------------------------------
const FJ_PANEL_BASE = 'https://panel.netvds.ir/api/fjios';

async function fjHome() {
  return smartFetch(`${FJ_PANEL_BASE}/home`);
}

async function fjGenre(type, page) {
  return smartFetch(`${FJ_PANEL_BASE}/genre?type=${type}&page=${page}`);
}

async function fjSearch(query) {
  return smartFetch(`${FJ_PANEL_BASE}/search?q=${encodeURIComponent(query || '')}`);
}

async function fjDetails(id) {
  return smartFetch(`${FJ_PANEL_BASE}/details?id=${encodeURIComponent(id)}`);
}

const GENRES_CONFIG = {
  almas: [
    { id: 'all', name: 'همه آثار', icon: 'spark' },
    { id: 'movie', name: 'فیلم‌ها', icon: 'film' },
    { id: 'series', name: 'سریال‌ها', icon: 'tv' },
    { id: 'dubbed', name: 'دوبله اختصاصی', icon: 'mic' },
    { id: '4k', name: 'کیفیت 4K', icon: 'gem' },
    { id: 'اکشن', name: 'اکشن' },
    { id: 'درام', name: 'درام' },
    { id: 'کمدی', name: 'کمدی' },
    { id: 'ترسناک', name: 'ترسناک' },
    { id: 'علمی تخیلی', name: 'علمی تخیلی' }
  ],
  moviejavan: [
    { id: 'all', name: 'همه آثار', icon: 'spark' },
    { id: 'movie', name: 'فیلم‌های سینمایی', icon: 'film' },
    { id: 'tvseries', name: 'سریال‌ها', icon: 'tv' },
    { id: '49', name: 'اکشن' },
    { id: '48', name: 'کمدی' },
    { id: '50', name: 'فانتزی' },
    { id: '58', name: 'درام' },
    { id: '62', name: 'ماجراجویی' },
    { id: '74', name: 'انیمیشن بزرگسال' },
    { id: '80', name: 'ژاپن و انیمه' }
  ],
  bolboljan: [
    { id: 'all', name: 'همه آثار', icon: 'spark' },
    { id: 'movie', name: 'فیلم‌ها', icon: 'film' },
    { id: 'series', name: 'سریال‌ها', icon: 'tv' },
    { id: 'cartoons', name: 'انیمیشن و کارتون' }
  ],
  animeon: [
    { id: 'all', name: 'همه انیمه‌ها', icon: 'spark' },
    { id: 'series', name: 'سریال‌های انیمه', icon: 'tv' },
    { id: 'movies', name: 'سینمایی انیمه', icon: 'film' },
    { id: '80', name: 'برترین‌های ژاپن' },
    { id: '74', name: 'کارتون و انیمیشن' },
    { id: '49', name: 'اکشن انیمه‌ای' },
    { id: '50', name: 'فانتزی و جادویی' },
    { id: '56', name: 'نوستالژی' }
  ],
  elmas: [
    { id: 'all', name: 'همه آثار', icon: 'spark' },
    { id: 'movie', name: 'فیلم‌ها', icon: 'film' },
    { id: 'series', name: 'سریال‌ها', icon: 'tv' },
    { id: '351', name: 'ترکیه' },
    { id: '349', name: 'کره‌ای' },
    { id: '350', name: 'هندی' },
    { id: '84', name: 'سریال‌های بروز ترکیه‌ای' },
    { id: '77', name: 'سریال‌های بروز کره‌ای' },
    { id: '46', name: 'دوبله', icon: 'mic' },
    { id: '48', name: 'درام' },
    { id: '49', name: 'اکشن' },
    { id: '50', name: 'کمدی' },
    { id: '51', name: 'عاشقانه' }
  ],
  fjios: [
    { id: 'all', name: 'همه آثار', icon: 'spark' },
    { id: 'movie', name: 'فیلم‌ها', icon: 'film' },
    { id: 'series', name: 'سریال‌ها', icon: 'tv' }
  ],
  moviebox: [
    { id: 'all', name: 'همه آثار', icon: 'spark' },
    { id: 'movie', name: 'فیلم‌ها', icon: 'film' },
    { id: 'series', name: 'سریال‌ها', icon: 'tv' },
    { id: 'Animation', name: 'انیمه' },
    { id: 'Kids', name: 'کودک' },
    { id: 'Education', name: 'آموزشی' },
    { id: 'Music', name: 'موسیقی' },
    { id: 'Game', name: 'بازی' },
    { id: 'Football', name: 'فوتبال' },
    { id: 'Wrestling', name: 'کشتی' },
    { id: 'ShortTV_Discover', name: 'کوتاه' }
  ]
};

const GENRE_ICONS = {
  spark: '<svg class="icon-svg" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  film: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="2.5"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>',
  tv: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="15" rx="2"/><polyline points="17 2 12 7 7 2"/></svg>',
  mic: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>',
  gem: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M2 9h20"/></svg>'
};

// Global State
let currentHub = 'almas';
let currentGenre = 'all';
let hubPage = 1;
let currentItems = [];
let isLoadingFeed = false;
let hubFeedSeq = 0;
let currentDetailItem = null;
let currentEpisodesData = [];
let currentSeasonIndex = 0;
let currentEpisodeIndex = 0;
let selectedEpisode = null;
let currentFeedSort = 'default';
let currentDailyPickItem = null;
let currentSpeedIndex = 1;
const SPEEDS = [0.75, 1.0, 1.25, 1.5, 2.0];

// Subtitle Engine State
let parsedSubtitles = [];
let subOffset = 0.0;
let controlsTimeout = null;
let lastTapRight = 0;
let lastTapLeft = 0;

// Universal Search State
let universalSearchResults = [];
let currentSearchFilter = 'all';
let searchDebounceTimer = null;
let hubSearchDebounceTimer = null;

// ----------------------------------------------------
// ASYNC NON-BLOCKING NATIVE HTTP + IN-MEMORY CACHE (v2.16.4)
// ----------------------------------------------------
const _nativePending = new Map();
let _nativeReqSeq = 0;
window.__cpNativeResolve = (id, res) => {
  const entry = _nativePending.get(id);
  if (!entry) return;
  clearTimeout(entry.timer);
  _nativePending.delete(id);
  entry.resolve(res || '');
};

function callNativeHttp(method, url, headersObj = {}, bodyStr = '') {
  const bridge = window.AndroidBridge;
  if (!bridge) return Promise.resolve('');
  const headersJson = headersObj && Object.keys(headersObj).length ? JSON.stringify(headersObj) : '';

  // 1. Windows Electron Promise-based async bridge
  if (typeof bridge.nativeFetchAsync === 'function') {
    if (method === 'GET' && !bodyStr) {
      return bridge.nativeFetchAsync(url, headersJson).catch(() => '');
    }
    if (typeof bridge.nativeRequestAsync === 'function') {
      return bridge.nativeRequestAsync(method, url, headersJson, bodyStr || '').catch(() => '');
    }
  }

  // 2. Android non-blocking thread-pool callback bridge
  if (typeof bridge.nativeRequestAsync === 'function') {
    return new Promise((resolve) => {
      const id = 'r' + (++_nativeReqSeq);
      const timer = setTimeout(() => {
        if (_nativePending.delete(id)) resolve('');
      }, 9000);
      _nativePending.set(id, { resolve, timer });
      try {
        bridge.nativeRequestAsync(id, method, url, headersJson, bodyStr || '');
      } catch (e) {
        clearTimeout(timer);
        _nativePending.delete(id);
        resolve('');
      }
    });
  }

  // 3. Legacy sync fallback (older APKs)
  try {
    if (method !== 'GET' && bridge.nativeRequest) {
      return Promise.resolve(bridge.nativeRequest(method, url, headersJson, bodyStr || '') || '');
    }
    if (bridge.nativeFetch) {
      return Promise.resolve(bridge.nativeFetch(url, headersJson) || '');
    }
  } catch (e) {}
  return Promise.resolve('');
}

const API_MEM_CACHE = new Map();
const API_INFLIGHT = new Map();
const API_CACHE_MAX = 120;

function cacheGet(key) {
  const hit = API_MEM_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() > hit.exp) {
    API_MEM_CACHE.delete(key);
    return null;
  }
  return hit.data;
}

function cacheSet(key, data, ttlMs = 180000) {
  if (!data) return;
  if (API_MEM_CACHE.size >= API_CACHE_MAX) {
    const firstKey = API_MEM_CACHE.keys().next().value;
    if (firstKey) API_MEM_CACHE.delete(firstKey);
  }
  API_MEM_CACHE.set(key, { data, exp: Date.now() + ttlMs });
}

async function smartFetch(url, headers = {}, fallbackUrl = null) {
  const cacheKey = `${url}|${fallbackUrl || ''}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;
  if (API_INFLIGHT.has(cacheKey)) return API_INFLIGHT.get(cacheKey);

  const ttlMs = /search|[?&]q=/i.test(url) ? 60000 : 180000;
  const run = (async () => {
    const hasNative = !!(window.AndroidBridge?.nativeRequestAsync || window.AndroidBridge?.nativeFetchAsync || window.AndroidBridge?.nativeFetch);
    const hasCustomHeaders = headers && Object.keys(headers).length > 0;
    const isBlockedMixedHttp = !hasNative && location.protocol === 'https:' && /^http:\/\//i.test(url);

    // 0. In HTTPS browser / PWA, skip plain http:// direct URLs immediately (Mixed Content)
    //    and hit the same-origin HTTPS proxy fallback in 0ms.
    if (isBlockedMixedHttp && fallbackUrl) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 8000);
        const fRes = await fetch(fallbackUrl, { signal: ctrl.signal });
        clearTimeout(tid);
        if (fRes.ok) {
          const parsed = await fRes.json();
          if (parsed) { cacheSet(cacheKey, parsed, ttlMs); return parsed; }
        }
      } catch (e) {}
    }

    // 1. For CORS-friendly public URLs or same-origin /app/proxy/* routes without native bridge,
    //    browser fetch() uses HTTP/2 + keep-alive + Chromium disk cache.
    if (!isBlockedMixedHttp && (!hasCustomHeaders || url.startsWith('/'))) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 7500);
        const res = await fetch(url, { signal: ctrl.signal });
        clearTimeout(tid);
        if (res.ok) {
          const parsed = await res.json();
          if (parsed) { cacheSet(cacheKey, parsed, ttlMs); return parsed; }
        }
      } catch (err) {}
    }

    // 2. Non-blocking Native Bridge (bypasses CORS & supports Host / custom headers)
    if (hasNative) {
      try {
        const jsonStr = await callNativeHttp('GET', url, headers, '');
        if (jsonStr && jsonStr.length > 5) {
          const parsed = JSON.parse(jsonStr);
          if (parsed) { cacheSet(cacheKey, parsed, ttlMs); return parsed; }
        }
      } catch (e) {}
    }

    // 3. Standard Web Fetch (when custom headers weren't tried yet)
    if (hasCustomHeaders) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 6000);
        const res = await fetch(url, { headers, signal: ctrl.signal });
        clearTimeout(tid);
        if (res.ok) {
          const parsed = await res.json();
          if (parsed) { cacheSet(cacheKey, parsed, ttlMs); return parsed; }
        }
      } catch (err) {}
    }

    // 4. Fallback URL
    if (fallbackUrl) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 6000);
        const fRes = await fetch(fallbackUrl, { signal: ctrl.signal });
        clearTimeout(tid);
        if (fRes.ok) {
          const parsed = await fRes.json();
          if (parsed) { cacheSet(cacheKey, parsed, ttlMs); return parsed; }
        }
      } catch (e) {}
      if (hasNative) {
        try {
          const jsonStr = await callNativeHttp('GET', fallbackUrl, {}, '');
          if (jsonStr && jsonStr.length > 5) {
            const parsed = JSON.parse(jsonStr);
            if (parsed) { cacheSet(cacheKey, parsed, ttlMs); return parsed; }
          }
        } catch (e) {}
      }
    }

    return null;
  })();

  API_INFLIGHT.set(cacheKey, run);
  try {
    return await run;
  } finally {
    API_INFLIGHT.delete(cacheKey);
  }
}

// Normalize Image URL (Fix dead .cf domain and normalize Almas domain)
function fixImageUrl(url, source = 'moviejavan') {
  if (!url) return '';
  let u = String(url).trim();

  // Normalize ANY playstore or kids2 uploads path (from 31.214.173.76, 31.214.173.222, mjappservers, tvappapi, etc.)
  if (u.includes('/playstore/') || u.includes('/kids2/')) {
    const p = u.includes('/playstore/') ? u.slice(u.indexOf('/playstore/')) : u.slice(u.indexOf('/kids2/'));
    const cleanP = p.split('?')[0];
    return `https://cinemaplus-proxy.global.ssl.fastly.net/img${cleanP}`;
  }

  // Almas Movie images
  if (u.includes('almasmovie.org')) {
    return u.replace('almasmovie.org', 'almasandroid.com');
  }

  // ElmasTV images (served over http; https verified 200)
  if (u.startsWith('http://elmasappapi.cyou/') || u.startsWith('http://elmasappios.cyou/')) {
    return u.replace('http://', 'https://');
  }

  return u;
}

function handleImageFallback(img, source) {
  if (!img.dataset.step) {
    img.dataset.step = '1';
    const subP = extractUploadPath(img.src);
    if (subP) {
      if (img.src.includes('fastly.net')) {
        img.src = (location.protocol === 'https:' && !window.AndroidBridge)
          ? `/app/img?p=${encodeURIComponent(subP)}`
          : ('http://31.214.173.76' + subP);
        return;
      } else {
        img.src = `https://cinemaplus-proxy.global.ssl.fastly.net/img${subP}`;
        return;
      }
    }
  }
  img.onerror = null;
  img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150"><rect fill="%23111827" width="100" height="150"/><text x="50" y="75" fill="%238B5CF6" text-anchor="middle" font-size="12" font-weight="bold">سینما پلاس</text></svg>';
}

function handleDetailsImageFallback(img) {
  if (!img.dataset.step) {
    img.dataset.step = '1';
    const subP = extractUploadPath(img.src);
    if (subP) {
      if (img.src.includes('fastly.net')) {
        img.src = (location.protocol === 'https:' && !window.AndroidBridge)
          ? `/app/img?p=${encodeURIComponent(subP)}`
          : ('http://31.214.173.76' + subP);
        return;
      } else {
        img.src = `https://cinemaplus-proxy.global.ssl.fastly.net/img${subP}`;
        return;
      }
    }
  }
  img.onerror = null;
  img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150"><rect fill="%23111827" width="100" height="150"/><text x="50" y="75" fill="%238B5CF6" text-anchor="middle" font-size="12" font-weight="bold">سینما پلاس</text></svg>';
}

function extractUploadPath(str) {
  if (!str) return '';
  if (str.includes('/playstore/')) return str.slice(str.indexOf('/playstore/')).split('?')[0];
  if (str.includes('/kids2/')) return str.slice(str.indexOf('/kids2/')).split('?')[0];
  if (str.includes('api/img?p=')) {
    const raw = str.slice(str.indexOf('api/img?p=') + 10).split('&')[0];
    try { return decodeURIComponent(raw); } catch(e) { return raw; }
  }
  return '';
}

// ----------------------------------------------------
// NAVIGATION SYSTEM
// ----------------------------------------------------
function switchNav(navId) {
  document.querySelectorAll('.tab-view').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  const viewMap = {
    home: 'viewHome',
    search: 'viewSearch',
    history: 'viewHistory',
    watchlist: 'viewWatchlist',
    settings: 'viewSettings'
  };

  const targetView = document.getElementById(viewMap[navId]);
  const targetNav = document.querySelector(`.nav-item[data-nav="${navId}"]`);
  if (targetView) targetView.classList.add('active');
  if (targetNav) targetNav.classList.add('active');

  if (window.Farsify) {
    Farsify.updateBottomDock(false);
    requestAnimationFrame(() => Farsify.initRubberSegments());
  }

  if (navId === 'watchlist') renderWatchlist();
  if (navId === 'history') renderHistoryTab();
  if (navId === 'home') renderContinueShelf();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ----------------------------------------------------
// 6 DEDICATED SOURCE HUBS SYSTEM (الماس | مووی‌جوان | انیمه | بلبل‌جان | ElmasTV | MovieBox)
// ----------------------------------------------------
function switchHub(hubId) {
  if (currentHub === hubId && hubPage === 1 && currentGenre === 'all') return;
  currentHub = hubId;
  currentGenre = 'all';
  currentFeedSort = 'default';
  hubPage = 1;
  currentItems = [];
  document.querySelectorAll('#feedSortBar .sort-pill').forEach(b => b.classList.toggle('active', b.dataset.sort === 'default'));

  document.querySelectorAll('.hub-pill').forEach(btn => {
    btn.classList.remove('active');
    btn.setAttribute('aria-selected', 'false');
  });
  const activeBtn = document.getElementById(`hub${hubId.charAt(0).toUpperCase() + hubId.slice(1)}`);
  if (activeBtn) {
    activeBtn.classList.add('active');
    activeBtn.setAttribute('aria-selected', 'true');
    activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  if (window.Farsify) Farsify.setActiveHubTheme(hubId);

  const hubSearchInput = document.getElementById('hubSearchInput');
  if (hubSearchInput) {
    hubSearchInput.value = '';
    document.getElementById('clearHubSearchBtn').style.display = 'none';
    const names = { almas: 'الماس مووی', moviejavan: 'مووی‌جوان', animeon: 'انیمه‌آن', bolboljan: 'بلبل‌جان', elmas: 'ElmasTV', fjios: 'فیلم‌جو', moviebox: 'MovieBox' };
    hubSearchInput.placeholder = `جستجو فقط در آرشیو ${names[hubId]}...`;
  }

  renderGenreChips();
  updateHubHeaderInfo();
  loadHubFeed(true);
}

function updateHubHeaderInfo() {
  const titleEl = document.getElementById('hubSectionTitle');
  const badgeEl = document.getElementById('hubBadgeText');
  const headerSub = document.getElementById('headerHubStatus');
  if (currentHub === 'almas') {
    titleEl.textContent = 'آرشیو ویژه الماس مووی';
    badgeEl.textContent = '4K و دوبله اختصاصی';
    if (headerSub) headerSub.textContent = 'الماس مووی • آرشیو ویژه';
  } else if (currentHub === 'moviejavan') {
    titleEl.textContent = 'فیلم و سریال‌های مووی‌جوان';
    badgeEl.textContent = 'آرشیو جامع هالیوود';
    if (headerSub) headerSub.textContent = 'مووی‌جوان • آرشیو جامع';
  } else if (currentHub === 'animeon') {
    titleEl.textContent = 'دنیای انیمه و کارتون';
    badgeEl.textContent = 'انیمه ژاپن و زیرنویس';
    if (headerSub) headerSub.textContent = 'انیمه‌آن • دنیای انیمه';
  } else if (currentHub === 'bolboljan') {
    titleEl.textContent = 'فیلم و سریال‌های بلبل‌جان';
    badgeEl.textContent = 'زیرنویس چسبیده و دوبله';
    if (headerSub) headerSub.textContent = 'بلبل‌جان • زیرنویس چسبیده';
  } else if (currentHub === 'elmas') {
    titleEl.textContent = 'فیلم و سریال‌های آسیایی';
    badgeEl.textContent = 'ترکی و کره‌ای • ElmasTV';
    if (headerSub) headerSub.textContent = 'ElmasTV • ترکی و کره‌ای';
  } else if (currentHub === 'fjios') {
    titleEl.textContent = 'فیلم و سریال‌های فیلم‌جو';
    badgeEl.textContent = 'فیلم و سریال • فیلم‌جو';
    if (headerSub) headerSub.textContent = 'فیلم‌جو • فیلم و سریال';
  } else if (currentHub === 'moviebox') {
    titleEl.textContent = 'فیلم و سریال‌های جهانی';
    badgeEl.textContent = 'هالیوود • MovieBox';
    if (headerSub) headerSub.textContent = 'MovieBox • آرشیو جهانی';
  }
}

function renderGenreChips() {
  const container = document.getElementById('genreContainer');
  const list = GENRES_CONFIG[currentHub] || [];
  container.innerHTML = list.map(g => `
    <button class="genre-chip ${g.id === currentGenre ? 'active' : ''}" onclick="selectGenre('${g.id}')">
      ${g.icon && GENRE_ICONS[g.icon] ? GENRE_ICONS[g.icon] : ''}
      <span>${g.name}</span>
    </button>
  `).join('');
}

function selectGenre(genreId) {
  if (currentGenre === genreId) return;
  currentGenre = genreId;
  hubPage = 1;
  currentItems = [];
  renderGenreChips();
  loadHubFeed(true);
}

// ----------------------------------------------------
// LOAD HUB FEED (DIRECT API FIRST)
// ----------------------------------------------------
// Home-feed cache (v2.11.0): last successful first page per hub+genre is kept
// locally so reopening paints instantly; fresh data replaces it in background.
const FEED_CACHE_KEY = 'cp_feed_cache_v1';
function feedCacheGet(hub, genre) {
  try {
    const c = JSON.parse(localStorage.getItem(FEED_CACHE_KEY) || 'null');
    if (c && c.hub === hub && c.genre === genre && Array.isArray(c.items) && c.items.length) return c.items;
  } catch (e) {}
  return null;
}
function feedCacheSet(hub, genre, items) {
  try {
    localStorage.setItem(FEED_CACHE_KEY, JSON.stringify({ hub, genre, ts: Date.now(), items: items.slice(0, 120) }));
  } catch (e) {}
}

async function loadHubFeed(reset = false) {
  if (!reset && isLoadingFeed) return;
  const mySeq = reset ? ++hubFeedSeq : hubFeedSeq;
  const myHub = currentHub;
  const myGenre = currentGenre;
  isLoadingFeed = true;
  const grid = document.getElementById('movieGrid');
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  let servedFromCache = false;
  if (reset) {
    const cached = feedCacheGet(myHub, myGenre);
    if (cached) {
      currentItems = cached;
      renderCurrentHubGrid();
      renderDailyPick(currentItems, false);
      servedFromCache = true;
    } else if (window.Farsify) {
      Farsify.renderGridSkeleton(grid, 'در حال اتصال به سرور اصلی...', 9);
    } else {
      grid.innerHTML = '<div style="grid-column: span 3; text-align:center; padding: 40px; color:var(--text-muted);">در حال اتصال به سرور اصلی...</div>';
    }
  }
  loadMoreBtn.innerHTML = '<span class="btn-specular__label">در حال بارگذاری...</span>';

  try {
    let newItems = [];

    // --- 1. ALMAS MOVIE (Direct https://almasandroid.com/api/almas/v1) ---
    if (currentHub === 'almas') {
      let directUrl = `${API_CONFIG.almas.direct}/posts?page=${hubPage}`;
      let fallbackUrl = `${API_CONFIG.almas.edge}/posts?page=${hubPage}`;

      if (currentGenre === 'movie' || currentGenre === 'series') {
        directUrl += `&type=${currentGenre === 'series' ? 'tvshow' : 'movie'}`;
        fallbackUrl += `&type=${currentGenre}`;
      } else if (currentGenre === 'dubbed') {
        directUrl += `&dubbed=1`;
        fallbackUrl += `&dubbed=1`;
      } else if (currentGenre !== 'all') {
        directUrl = `${API_CONFIG.almas.direct}/search?q=${encodeURIComponent(currentGenre)}`;
        fallbackUrl = `${API_CONFIG.almas.edge}/posts?page=1&search=${encodeURIComponent(currentGenre)}`;
      }

      const res = await smartFetch(directUrl, ALMAS_HEADERS, fallbackUrl);
      const rawList = res?.data?.items || res?.items || [];
      newItems = rawList.map(it => {
        let poster = it.poster?.thumb220330 || it.poster?.thumbnail || it.poster?.full || it.poster_url || it.poster || '';
        let fTitle = it.title?.farsi || it.farsi_title || '';
        let eTitle = it.title?.english || it.title?.display || it.title || '';
        let title = fTitle && eTitle && fTitle !== eTitle ? `${fTitle} (${eTitle})` : (fTitle || eTitle);
        let isTv = it.type === 'tvshow' || it.type === 'series' || it.type === 'tvseries';

        return {
          id: String(it.id),
          title: title,
          type: isTv ? 'series' : 'movie',
          year: String(it.year || '').substring(0, 4),
          imdb_rating: it.imdb?.rating || it.imdb_rating || 'HD',
          poster_url: fixImageUrl(poster),
          source: 'almas',
          sourceName: 'الماس'
        };
      });

    // --- 2. MOVIEJAVAN (Direct 31.214.173.222 / Fallback) ---
    } else if (currentHub === 'moviejavan') {
      if (currentGenre === 'all') {
        const directUrl = `${API_CONFIG.moviejavan.direct}/home_content_for_android?version=55&country=IR`;
        const res = await smartFetch(directUrl, MJ_HEADERS, `${API_CONFIG.moviejavan.edge}/home`);
        if (res) {
          const raw = [...(res.latest_tvseries || []), ...(res.latest_movies || [])];
          newItems = raw.map(it => ({
            id: it.videos_id || it.id,
            title: it.title,
            type: it.is_tvseries === '1' ? 'tvseries' : 'movie',
            year: String(it.release || '').substring(0, 4),
            imdb_rating: it.imdb_rating || 'HD',
            poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
            source: 'moviejavan',
            sourceName: 'مووی‌جوان'
          }));
        }
      } else if (currentGenre === 'movie' || currentGenre === 'tvseries') {
        const directUrl = `${API_CONFIG.moviejavan.direct}/home_content_for_android?version=55&country=IR`;
        const res = await smartFetch(directUrl, MJ_HEADERS, `${API_CONFIG.moviejavan.edge}/home`);
        if (res) {
          const raw = currentGenre === 'movie' ? (res.latest_movies || []) : (res.latest_tvseries || []);
          newItems = raw.map(it => ({
            id: it.videos_id || it.id,
            title: it.title,
            type: it.is_tvseries === '1' ? 'tvseries' : 'movie',
            year: String(it.release || '').substring(0, 4),
            imdb_rating: it.imdb_rating || 'HD',
            poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
            source: 'moviejavan',
            sourceName: 'مووی‌جوان'
          }));
        }
      } else {
        const directUrl = `${API_CONFIG.moviejavan.direct}/search?genre_id=${currentGenre}&type=movie`;
        const res = await smartFetch(directUrl, MJ_HEADERS, `${API_CONFIG.moviejavan.edge}/genre?genre_id=${currentGenre}`);
        if (res) {
          const raw = [...(res.movie || []), ...(res.tvseries || [])];
          newItems = raw.map(it => ({
            id: it.videos_id || it.id,
            title: it.title,
            type: it.is_tvseries === '1' ? 'tvseries' : 'movie',
            year: String(it.release || '').substring(0, 4),
            imdb_rating: it.imdb_rating || 'HD',
            poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
            source: 'moviejavan',
            sourceName: 'مووی‌جوان'
          }));
        }
      }

    // --- 3. ANIMEON (Real Anime Array) ---
    } else if (currentHub === 'animeon') {
      if (currentGenre === 'all') {
        const directUrl = `${API_CONFIG.animeon.direct}/search?genre_id=80&type=movie`;
        const [mRes, sRes] = await Promise.all([
          smartFetch(`${API_CONFIG.animeon.direct}/search?genre_id=80&type=movie`, MJ_HEADERS, `${API_CONFIG.animeon.edge}/home`),
          smartFetch(`${API_CONFIG.animeon.direct}/search?genre_id=80&type=tvseries`, MJ_HEADERS, `${API_CONFIG.animeon.edge}/home-series`)
        ]);
        const raw = [...(mRes?.movie || mRes?.anime_movies || []), ...(sRes?.tvseries || mRes?.anime_series || [])];
        newItems = raw.map(it => ({
          id: it.videos_id || it.id,
          title: it.title,
          type: it.is_tvseries === '1' ? 'tvseries' : 'movie',
          year: String(it.release || '').substring(0, 4),
          imdb_rating: it.imdb_rating || 'HD',
          poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
          source: 'animeon',
          sourceName: 'انیمه‌آن'
        }));
      } else if (currentGenre === 'movies') {
        const res = await smartFetch(`${API_CONFIG.animeon.direct}/search?genre_id=80&type=movie`, MJ_HEADERS, `${API_CONFIG.animeon.edge}/home`);
        const raw = res?.movie || res?.anime_movies || [];
        newItems = raw.map(it => ({
          id: it.videos_id || it.id,
          title: it.title,
          type: 'movie',
          year: String(it.release || '').substring(0, 4),
          imdb_rating: it.imdb_rating || 'HD',
          poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
          source: 'animeon',
          sourceName: 'انیمه‌آن'
        }));
      } else if (currentGenre === 'series') {
        const res = await smartFetch(`${API_CONFIG.animeon.direct}/search?genre_id=80&type=tvseries`, MJ_HEADERS, `${API_CONFIG.animeon.edge}/home-series`);
        const raw = res?.tvseries || res?.anime_series || [];
        newItems = raw.map(it => ({
          id: it.videos_id || it.id,
          title: it.title,
          type: 'tvseries',
          year: String(it.release || '').substring(0, 4),
          imdb_rating: it.imdb_rating || 'HD',
          poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
          source: 'animeon',
          sourceName: 'انیمه‌آن'
        }));
      } else {
        const res = await smartFetch(`${API_CONFIG.animeon.direct}/search?genre_id=${currentGenre}&type=movie`, MJ_HEADERS, `${API_CONFIG.animeon.edge}/genre?genre_id=${currentGenre}`);
        const raw = [...(res?.movie || []), ...(res?.tvseries || [])];
        newItems = raw.map(it => ({
          id: it.videos_id || it.id,
          title: it.title,
          type: it.is_tvseries === '1' ? 'tvseries' : 'movie',
          year: String(it.release || '').substring(0, 4),
          imdb_rating: it.imdb_rating || 'HD',
          poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
          source: 'animeon',
          sourceName: 'انیمه‌آن'
        }));
      }
    } else if (currentHub === 'bolboljan') { // --- 4. BOLBOLJAN (WordPress mapi/v1) ---
      if (currentGenre === 'all') {
        const [mRes, sRes] = await Promise.all([
          bbFetch(`/post/movies?page=${hubPage}`),
          bbFetch(`/post/series?page=${hubPage}`)
        ]);
        const raw = [...(mRes?.data || []), ...(sRes?.data || [])];
        newItems = raw.map(mapBolboljanItem);
      } else {
        const epMap = { movie: 'movies', series: 'series', cartoons: 'cartoons' };
        const res = await bbFetch(`/post/${epMap[currentGenre] || 'movies'}?page=${hubPage}`);
        newItems = (res?.data || []).map(mapBolboljanItem);
      }
    } else if (currentHub === 'elmas') { // --- 5. ELMASTV (elmasappapi.cyou/elmas/api) ---
      const base = API_CONFIG.elmas.direct;
      if (currentGenre === 'all' && hubPage === 1) {
        const [mRes, sRes] = await Promise.all([
          smartFetch(`${base}/get_latest_movies?${ELMAS_Q}`, ELMAS_HEADERS),
          smartFetch(`${base}/get_latest_tvseries?${ELMAS_Q}`, ELMAS_HEADERS)
        ]);
        const raw = [...(Array.isArray(mRes) ? mRes : []), ...(Array.isArray(sRes) ? sRes : [])];
        newItems = raw.map(mapElmasItem);
      } else if (currentGenre === 'all') {
        const [mRes, sRes] = await Promise.all([
          smartFetch(`${base}/get_movies?${ELMAS_Q}&&page=${hubPage}`, ELMAS_HEADERS),
          smartFetch(`${base}/get_tvseries?${ELMAS_Q}&&page=${hubPage}`, ELMAS_HEADERS)
        ]);
        const raw = [...(Array.isArray(mRes) ? mRes : []), ...(Array.isArray(sRes) ? sRes : [])];
        newItems = raw.map(mapElmasItem);
      } else if (currentGenre === 'movie') {
        const res = await smartFetch(`${base}/get_movies?${ELMAS_Q}&&page=${hubPage}`, ELMAS_HEADERS);
        newItems = (Array.isArray(res) ? res : []).map(mapElmasItem);
      } else if (currentGenre === 'series') {
        const res = await smartFetch(`${base}/get_tvseries?${ELMAS_Q}&&page=${hubPage}`, ELMAS_HEADERS);
        newItems = (Array.isArray(res) ? res : []).map(mapElmasItem);
      } else {
        // Genre chips carry the numeric genre_id (e.g. 351 = ترکیه).
        const res = await smartFetch(`${base}/get_movie_by_genre_id?${ELMAS_Q}&&id=${currentGenre}&&page=${hubPage}`, ELMAS_HEADERS);
        newItems = (Array.isArray(res) ? res : []).map(mapElmasItem);
      }
    } else if (currentHub === 'fjios') { // --- 7. FILMJU (panel proxy; credentials never reach the app) ---
      if (currentGenre === 'all' && hubPage === 1) {
        const res = await fjHome();
        const raw = [...(res?.movie || []), ...(res?.tvseries || [])];
        newItems = raw.map(mapFjiosItem);
      } else if (currentGenre === 'all') {
        const [mRes, sRes] = await Promise.all([
          fjGenre('movie', hubPage),
          fjGenre('tvseries', hubPage)
        ]);
        const raw = [...(Array.isArray(mRes) ? mRes : []), ...(Array.isArray(sRes) ? sRes : [])];
        newItems = raw.map(mapFjiosItem);
      } else if (currentGenre === 'movie' || currentGenre === 'series') {
        const t = currentGenre === 'series' ? 'tvseries' : 'movie';
        const res = await fjGenre(t, hubPage);
        newItems = (Array.isArray(res) ? res : []).map(mapFjiosItem);
      }
    } else if (currentHub === 'moviebox') { // --- 6. MOVIEBOX (api6.aoneroom.com) ---
      // Feed = POST trending/v2 with the home-tab (tabCode, tabId) of the
      // selected chip. Pagination verified live: page 2 returns different items.
      if (MOVIEBOX_TOKEN) {
        const tab = MB_TABS[currentGenre] || MB_TABS.all;
        const res = await mbFetch('POST', mbHostQ('/wefeed-mobile-bff/subject-api/trending/v2'), { tabCode: tab[0], tabId: tab[1], page: String(hubPage), perPage: 12, disablePlaylist: true });
        newItems = (res?.data?.items || []).map(mapMovieboxItem);
      }
    }

    if (mySeq !== hubFeedSeq) return; // A newer hub/genre switch superseded this request

    if (reset) {
      currentItems = newItems;
      feedCacheSet(myHub, myGenre, currentItems);
    } else {
      currentItems = [...currentItems, ...newItems];
    }

    renderCurrentHubGrid();
    if (reset) renderDailyPick(currentItems, false);

  } catch (e) {
    if (mySeq !== hubFeedSeq) return;
    if (reset && !servedFromCache) {
      grid.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-state-icon"><svg class="icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg></div>
          <div class="empty-state-title">خطا در دریافت لیست عناوین</div>
          <div class="empty-state-sub">اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.</div>
          <button class="empty-state-cta" onclick="loadHubFeed(true)">تلاش مجدد</button>
        </div>
      `;
    }
  } finally {
    if (mySeq === hubFeedSeq) {
      isLoadingFeed = false;
      loadMoreBtn.innerHTML = '<span class="btn-specular__label">بارگذاری عناوین بیشتر</span>';
    }
  }
}

function loadMoreHub() {
  hubPage++;
  loadHubFeed(false);
}

// ----------------------------------------------------
// IN-SECTION SCOPED SEARCH (جستجوی جزئی فقط در همین بخش)
// ----------------------------------------------------
function handleHubSearch() {
  const query = document.getElementById('hubSearchInput').value.trim();
  const clearBtn = document.getElementById('clearHubSearchBtn');
  clearBtn.style.display = query.length > 0 ? 'block' : 'none';

  clearTimeout(hubSearchDebounceTimer);
  if (query.length < 2) {
    if (query.length === 0) loadHubFeed(true);
    return;
  }

  hubSearchDebounceTimer = setTimeout(async () => {
    const grid = document.getElementById('movieGrid');
    if (window.Farsify) {
      Farsify.renderGridSkeleton(grid, 'در حال جستجو در این آرشیو...', 6);
    } else {
      grid.innerHTML = '<div style="grid-column: span 3; text-align:center; padding: 30px; color:var(--text-muted);">در حال جستجو در این آرشیو...</div>';
    }

    let searchItems = [];
    if (currentHub === 'almas') {
      const res = await smartFetch(`${API_CONFIG.almas.direct}/search?q=${encodeURIComponent(query)}`, ALMAS_HEADERS, `${API_CONFIG.almas.edge}/search?q=${encodeURIComponent(query)}`);
      const raw = res?.data?.items || res?.items || [];
      searchItems = raw.map(it => ({
        id: String(it.id),
        title: it.title?.farsi || it.title?.english || it.title,
        type: it.type === 'tvshow' ? 'series' : 'movie',
        year: String(it.year || '').substring(0, 4),
        imdb_rating: it.imdb?.rating || it.imdb_rating || 'HD',
        poster_url: fixImageUrl(it.poster?.thumb220330 || it.poster?.thumbnail || it.poster_url || it.poster),
        source: 'almas',
        sourceName: 'الماس'
      }));
    } else if (currentHub === 'bolboljan') {
      const res = await bbFetch(`/post/search?search=${encodeURIComponent(query)}`);
      searchItems = (res?.data || []).map(mapBolboljanItem);
    } else if (currentHub === 'elmas') {
      const res = await smartFetch(`${API_CONFIG.elmas.direct}/search?${ELMAS_Q}&&q=${encodeURIComponent(query)}`, ELMAS_HEADERS);
      if (res) {
        const raw = [...(res.movie || []), ...(res.tvseries || [])];
        searchItems = raw.map(mapElmasItem);
      }
    } else if (currentHub === 'fjios') {
      const res = await fjSearch(query);
      if (res) {
        const raw = [...(res.movie || []), ...(res.tvseries || [])];
        searchItems = raw.map(mapFjiosItem);
      }
    } else if (currentHub === 'moviebox') {
      // MovieBox has no usable search endpoint (never found in the decompiled
      // app) — return empty immediately without calling the API.
      searchItems = [];
    } else {
      const res = await smartFetch(`${API_CONFIG.moviejavan.direct}/mobile_search?q=${encodeURIComponent(query)}`, MJ_HEADERS, `${API_CONFIG.moviejavan.edge}/search?q=${encodeURIComponent(query)}`);
      if (res) {
        const raw = [...(res.movie || []), ...(res.tvseries || [])];
        searchItems = raw.map(it => ({
          id: it.videos_id || it.id,
          title: it.title,
          type: it.is_tvseries === '1' ? 'tvseries' : 'movie',
          year: String(it.release || '').substring(0, 4),
          imdb_rating: it.imdb_rating || 'HD',
          poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
          source: currentHub,
          sourceName: currentHub === 'animeon' ? 'انیمه‌آن' : 'مووی‌جوان'
        }));
      }
    }

    renderMovieGrid(searchItems, grid);
    document.getElementById('hubCountBadge').textContent = `${window.Farsify ? Farsify.toFaDigits(searchItems.length) : searchItems.length} نتیجه`;
  }, 400);
}

function clearHubSearch() {
  document.getElementById('hubSearchInput').value = '';
  document.getElementById('clearHubSearchBtn').style.display = 'none';
  loadHubFeed(true);
}

// ----------------------------------------------------
// UNIVERSAL SEARCH (جستجوی سراسری همزمان در هر ۵ منبع)
// ----------------------------------------------------
function handleUniversalSearch() {
  const query = document.getElementById('universalSearchInput').value.trim();
  const clearBtn = document.getElementById('clearUniversalSearchBtn');
  clearBtn.style.display = query.length > 0 ? 'block' : 'none';

  clearTimeout(searchDebounceTimer);
  if (query.length < 2) {
    document.getElementById('trendingWrap').style.display = 'block';
    document.getElementById('universalResultsGrid').innerHTML = '';
    document.getElementById('searchSummary').style.display = 'none';
    return;
  }

  document.getElementById('trendingWrap').style.display = 'none';
  searchDebounceTimer = setTimeout(() => executeUniversalSearch(query), 450);
}

// Progressive universal search (v2.11.0): each source renders as soon as IT
// answers instead of waiting for all four; a sequence token drops stale runs.
let universalSearchSeq = 0;
function executeUniversalSearch(query) {
  const grid = document.getElementById('universalResultsGrid');
  const summary = document.getElementById('searchSummary');
  const seq = ++universalSearchSeq;
  if (window.Farsify) {
    Farsify.renderGridSkeleton(grid, 'در حال جستجوی همزمان در ۶ دیتابیس...', 9);
  } else {
    grid.innerHTML = '<div style="grid-column: span 3; text-align:center; padding: 40px; color:var(--text-muted);">در حال جستجوی همزمان در هر ۶ دیتابیس...</div>';
  }
  summary.style.display = 'none';
  universalSearchResults = [];
  panelPing('search', query);

  let pending = 6;
  const onSourceDone = () => {
    if (seq !== universalSearchSeq) return; // a newer search took over
    pending--;
    if (universalSearchResults.length === 0 && pending > 0) return; // keep the loading state
    filterSearchResults(currentSearchFilter);
    if (pending > 0 && universalSearchResults.length > 0) {
      summary.textContent += ' — در حال جستجو در منابع دیگر…';
    }
  };
  const wrap = (promise, mapper) => {
    Promise.resolve(promise).then(value => {
      if (seq !== universalSearchSeq || !value) return;
      try { mapper(value).forEach(it => universalSearchResults.push(it)); } catch (e) {}
    }).catch(() => {}).then(onSourceDone);
  };

  wrap(
    smartFetch(`${API_CONFIG.almas.direct}/search?q=${encodeURIComponent(query)}`, ALMAS_HEADERS, `${API_CONFIG.almas.edge}/search?q=${encodeURIComponent(query)}`),
    v => (v?.data?.items || v?.items || []).map(it => ({
      id: String(it.id),
      title: it.title?.farsi || it.title?.english || it.title,
      type: it.type === 'tvshow' ? 'series' : 'movie',
      year: String(it.year || '').substring(0, 4),
      imdb_rating: it.imdb?.rating || it.imdb_rating || 'HD',
      poster_url: fixImageUrl(it.poster?.thumb220330 || it.poster?.thumbnail || it.poster_url || it.poster),
      source: 'almas',
      sourceName: 'الماس'
    }))
  );

  wrap(
    smartFetch(`${API_CONFIG.moviejavan.direct}/mobile_search?q=${encodeURIComponent(query)}`, MJ_HEADERS, `${API_CONFIG.moviejavan.edge}/search?q=${encodeURIComponent(query)}`),
    v => [...(v.movie || []), ...(v.tvseries || [])].map(it => ({
      id: it.videos_id || it.id,
      title: it.title,
      type: it.is_tvseries === '1' ? 'tvseries' : 'movie',
      year: String(it.release || '').substring(0, 4),
      imdb_rating: it.imdb_rating || 'HD',
      poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
      source: 'moviejavan',
      sourceName: 'مووی‌جوان'
    }))
  );

  wrap(
    smartFetch(`${API_CONFIG.animeon.direct}/mobile_search?q=${encodeURIComponent(query)}`, MJ_HEADERS, `${API_CONFIG.animeon.edge}/search?q=${encodeURIComponent(query)}`),
    v => [...(v.movie || []), ...(v.tvseries || [])].map(it => ({
      id: it.videos_id || it.id,
      title: it.title,
      type: it.is_tvseries === '1' ? 'tvseries' : 'movie',
      year: String(it.release || '').substring(0, 4),
      imdb_rating: it.imdb_rating || 'HD',
      poster_url: fixImageUrl(it.poster_url || it.thumbnail_url),
      source: 'animeon',
      sourceName: 'انیمه‌آن'
    }))
  );

  wrap(
    bbFetch(`/post/search?search=${encodeURIComponent(query)}`),
    v => (v?.data || []).map(mapBolboljanItem)
  );

  wrap(
    smartFetch(`${API_CONFIG.elmas.direct}/search?${ELMAS_Q}&&q=${encodeURIComponent(query)}`, ELMAS_HEADERS),
    v => [...(v.movie || []), ...(v.tvseries || [])].map(mapElmasItem)
  );

  wrap(
    fjSearch(query),
    v => [...(v.movie || []), ...(v.tvseries || [])].map(mapFjiosItem)
  );
}

function filterSearchResults(sourceKey) {
  currentSearchFilter = sourceKey;
  document.querySelectorAll('.s-filter-chip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.sfilter === sourceKey);
  });
  if (window.Farsify) {
    Farsify.updateRubberSegment(document.getElementById('searchFilterBar'), false);
  }

  const filtered = sourceKey === 'all'
    ? universalSearchResults
    : universalSearchResults.filter(it => it.source === sourceKey);

  const grid = document.getElementById('universalResultsGrid');
  const summary = document.getElementById('searchSummary');

  summary.style.display = 'block';
  summary.textContent = `تعداد ${window.Farsify ? Farsify.toFaDigits(filtered.length) : filtered.length} عنوان یافت شد`;

  renderMovieGrid(filtered, grid);
}

function clearUniversalSearch() {
  document.getElementById('universalSearchInput').value = '';
  document.getElementById('clearUniversalSearchBtn').style.display = 'none';
  document.getElementById('trendingWrap').style.display = 'block';
  document.getElementById('universalResultsGrid').innerHTML = '';
  document.getElementById('searchSummary').style.display = 'none';
}

function searchTrend(keyword) {
  document.getElementById('universalSearchInput').value = keyword;
  handleUniversalSearch();
}

// ----------------------------------------------------
// MOVIE GRID RENDERER
// ----------------------------------------------------
const CARD_STAR_SVG = '<svg class="icon-svg" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const CARD_TV_SVG = '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="15" rx="2"/><polyline points="17 2 12 7 7 2"/></svg>';
const CARD_FILM_SVG = '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="2.5"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>';

function movieCardHTML(item, idx = 0) {
  const isSeries = item.type === 'tvseries' || item.type === 'series';
  return `
    <div class="movie-card" onclick="openDetails('${item.id}', '${item.source}', '${item.type}')">
      <div class="card-poster-wrap">
        <img class="card-poster" src="${item.poster_url}" alt="${item.title}" loading="lazy" decoding="async" onerror="handleImageFallback(this, '${item.source}')" />
        <span class="card-rating-badge">${CARD_STAR_SVG}<span>${item.imdb_rating}</span></span>
        <span class="card-source-tag ${item.source}">${item.sourceName || item.source}</span>
      </div>
      <div class="card-info">
        <div class="card-title">${item.title}</div>
        <div class="card-meta-row">
          <span class="card-type-pill">${isSeries ? CARD_TV_SVG + '<span>سریال</span>' : CARD_FILM_SVG + '<span>سینمایی</span>'}</span>
          <span class="card-year">${item.year ? item.year.substring(0, 4) : ''}</span>
        </div>
      </div>
    </div>
  `;
}

// Chunked rendering (v2.11.0): first chunk paints immediately, the rest is
// appended in small batches so a big feed no longer freezes the UI thread.
const GRID_CHUNK = 24;
function renderMovieGrid(items, targetEl) {
  const seq = (targetEl.__renderSeq || 0) + 1;
  targetEl.__renderSeq = seq;

  if (!items || items.length === 0) {
    targetEl.innerHTML = `
      <div class="empty-state-card">
        <div class="empty-state-icon"><svg class="icon-svg" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="3"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg></div>
        <div class="empty-state-title">اثری یافت نشد</div>
        <div class="empty-state-sub">فیلتر یا عبارت جستجو را تغییر دهید یا از آرشیو موتور دیگری دیدن کنید.</div>
      </div>
    `;
    return;
  }

  let idx = Math.min(GRID_CHUNK, items.length);
  targetEl.innerHTML = items.slice(0, idx).map((it, i) => movieCardHTML(it, i)).join('');

  const pump = () => {
    if (targetEl.__renderSeq !== seq) return; // a newer render took over
    if (idx >= items.length) return;
    const next = Math.min(idx + GRID_CHUNK, items.length);
    targetEl.insertAdjacentHTML('beforeend', items.slice(idx, next).map((it, i) => movieCardHTML(it, idx + i)).join(''));
    idx = next;
    if (idx < items.length) setTimeout(pump, 30);
  };
  if (idx < items.length) setTimeout(pump, 30);
}

// ----------------------------------------------------
// DETAILS SHEET & EXTRACT LINKS & SUBTITLES
// ----------------------------------------------------
let detailsSeq = 0;
async function openDetails(id, source, type) {
  const mySeq = ++detailsSeq;
  const sheet = document.getElementById('detailsSheet');
  const overlay = document.getElementById('modalOverlay');
  overlay.classList.add('active');
  sheet.classList.add('active');
  document.body.classList.add('sheet-open');

  // Pre-populate poster/title instantly from loaded cards to avoid loading flicker
  const cachedWl = JSON.parse(localStorage.getItem('cp_watchlist') || '[]');
  const preview = [...currentItems, ...universalSearchResults, ...cachedWl]
    .find(it => String(it.id) === String(id) && it.source === source);

  const detPosterEl = document.getElementById('detPoster');
  const detHeroEl = document.getElementById('detHeroImg');
  delete detPosterEl.dataset.step;
  delete detHeroEl.dataset.step;

  document.getElementById('detTitle').textContent = preview?.title || 'در حال بارگذاری...';
  document.getElementById('detEnTitle').textContent = '';
  document.getElementById('detBadgesBox').innerHTML = '';
  document.getElementById('detDesc').textContent = 'در حال دریافت کیفیت‌ها و لینک‌های زیرنویس...';
  document.getElementById('qualitiesList').innerHTML = '';
  document.getElementById('episodesGrid').innerHTML = '';
  document.getElementById('episodeActionBox').style.display = 'none';
  if (preview?.poster_url) {
    detPosterEl.src = preview.poster_url;
    detHeroEl.src = preview.poster_url;
    detHeroEl.classList.add('is-poster-backdrop');
  } else {
    detPosterEl.removeAttribute('src');
    detHeroEl.removeAttribute('src');
    detHeroEl.classList.remove('is-poster-backdrop');
  }

  const isSeries = (type === 'series' || type === 'tvseries');
  document.getElementById('movieActionRow').style.display = isSeries ? 'none' : 'grid';
  const seriesUtil = document.getElementById('seriesUtilityRow');
  if (seriesUtil) seriesUtil.style.display = isSeries ? 'grid' : 'none';
  document.getElementById('seriesSection').style.display = isSeries ? 'block' : 'none';
  document.getElementById('qualitiesSecTitle').style.display = isSeries ? 'none' : 'block';
  if (window.Farsify) {
    const loader = `<div style="display:flex;justify-content:center;padding:18px 0;">${Farsify.latticeLoaderHTML('در حال دریافت لینک‌های پخش...', 'sm')}</div>`;
    if (isSeries) document.getElementById('episodesGrid').innerHTML = `<div style="grid-column:1/-1">${loader}</div>`;
    else document.getElementById('qualitiesList').innerHTML = loader;
  }

  try {
    let detail = null;

    if (source === 'almas') {
      const directPostUrl = `${API_CONFIG.almas.direct}/posts/${id}`;
      const directDlUrl = `${API_CONFIG.almas.direct}/posts/${id}/downloads`;
      const fallbackUrl = `${API_CONFIG.almas.edge}/details?id=${id}&type=${isSeries ? 'series' : 'movie'}`;

      const [postRes, dlRes] = await Promise.all([
        smartFetch(directPostUrl, ALMAS_HEADERS, fallbackUrl),
        smartFetch(directDlUrl, ALMAS_HEADERS)
      ]);

      if (postRes?.data) {
        const post = postRes.data;
        const dlData = dlRes?.data?.downloads || {};
        const links = [];
        const seasons = [];

        if (!isTvSeries(post.type)) {
          // Movie downloads
          (dlData.items || []).forEach(it => {
            const subUrl = it.subtitle?.url || '';
            const videoUrl = extractBase64(subUrl, 'v');
            const srtUrl = extractBase64(subUrl, 'u');
            if (videoUrl) {
              links.push({
                quality: `${it.resolution || ''} ${it.quality_source || ''} ${it.encoder || ''}`.trim() || it.label || '1080p WEB-DL',
                url: videoUrl,
                subtitle_url: srtUrl,
                size: it.size || ''
              });
            }
          });
        } else {
          // Series seasons & episodes
          (dlData.seasons || []).forEach(s => {
            const sNum = s.season_order || 1;
            const epList = [];
            (s.qualities || []).forEach(q => {
              (q.episodes || []).forEach(ep => {
                const subUrl = ep.subtitle?.url || '';
                const videoUrl = extractBase64(subUrl, 'v');
                const srtUrl = extractBase64(subUrl, 'u');
                if (videoUrl && !epList.some(e => e.number === ep.episode_order)) {
                  epList.push({
                    number: ep.episode_order || 1,
                    quality: q.name || q.resolution || '720p',
                    url: videoUrl,
                    subtitle_url: srtUrl,
                    size: ep.size || ''
                  });
                }
              });
            });
            seasons.push({ season_number: sNum, episodes: epList });
          });
        }

        let poster = fixImageUrl(post.poster?.full || post.poster?.thumb220330 || post.poster?.thumbnail || '');
        detail = {
          id: String(post.id),
          title: post.title?.farsi || post.title?.english || '',
          en_title: post.title?.english || '',
          poster: poster,
          description: post.summaries?.farsi || post.summaries?.display || post.summaries?.english || '',
          year: post.identity?.publish_year || '',
          imdb: post.imdb?.rating || '8.0',
          qualities: links,
          seasons: seasons,
          source: 'almas'
        };
      } else if (postRes?.ok) {
        // Fallback Almas
        detail = {
          ...postRes,
          qualities: (postRes.download_links || []).map(d => ({
            quality: d.label,
            url: d.download_url,
            subtitle_url: d.subtitle_url || '',
            size: d.size
          })),
          source: 'almas'
        };
      }

    } else if (source === 'custom') {
      const res = await panelJson(`/api/custom/${id}`);
      const post = res?.data;
      if (post) {
        const rows = (post.links || []).filter(l => l.url);
        let links = [];
        let seasons = [];
        if (!isSeries) {
          links = rows.map(l => ({
            quality: l.label || 'HD',
            url: l.url,
            subtitle_url: l.subtitle || '',
            size: ''
          }));
        } else {
          const byS = {};
          rows.forEach(l => {
            const sNum = String(l.season || 1);
            if (!byS[sNum]) byS[sNum] = [];
            byS[sNum].push({
              number: l.episode || byS[sNum].length + 1,
              quality: l.label || 'HD',
              url: l.url,
              subtitle_url: l.subtitle || '',
              size: ''
            });
          });
          seasons = Object.keys(byS).sort((a, b) => Number(a) - Number(b)).map(k => ({
            season_number: k,
            episodes: byS[k].sort((a, b) => a.number - b.number)
          }));
        }
        detail = {
          id: String(post.id),
          title: post.title || '',
          en_title: post.en_title || '',
          poster: post.poster || '',
          banner: post.banner || post.poster || '',
          description: post.description || '',
          year: post.year || '',
          imdb: post.imdb || 'HD',
          qualities: links,
          seasons: seasons,
          source: 'custom'
        };
      }

    } else if (source === 'bolboljan') {
      const res = await bbFetch(`/post/${id}`);
      const post = res?.data || res;
      if (post && post.id) {
        let links = [];
        let seasons = [];
        if (!isSeries) {
          const pl = asArray(post.player_links);
          if (pl.length) {
            links = pl.filter(p => p.play_link).map(p => ({
              quality: `${p.quality_link ? p.quality_link + 'p' : 'HD'} ${p.type_link === 'dub' ? '• دوبله فارسی' : '• زیرنویس فارسی'}`.trim(),
              url: p.play_link,
              subtitle_url: p.fasub_link || p.ensub_link || '',
              size: ''
            }));
          } else {
            links = asArray(post.download_links).filter(d => d.dl_link).map(d => ({
              quality: d.quality_link || 'HD',
              url: d.dl_link,
              subtitle_url: d.dl_sub || '',
              size: (d.dl_capacity || '').trim()
            }));
          }
        } else {
          const bySeason = {};
          asArray(post.player_links).forEach(g => {
            const m = String(g.season_name || 'Season 1').match(/(\d+)/);
            const sNum = m ? m[1] : '1';
            if (!bySeason[sNum]) bySeason[sNum] = [];
            asArray(g.items).forEach((ep, idx) => {
              if (!ep.play_link) return;
              const em = String(ep.play_link).match(/E(\d+)/i);
              const eNum = em ? parseInt(em[1]) : idx + 1;
              if (!bySeason[sNum].some(e => e.number === eNum)) {
                bySeason[sNum].push({
                  number: eNum,
                  quality: g.quality_link ? g.quality_link + 'p' : 'HD',
                  url: ep.play_link,
                  subtitle_url: ep.fasub_link || ep.ensub_link || '',
                  size: ''
                });
              }
            });
          });
          if (!Object.keys(bySeason).length) {
            asArray(post.download_links).forEach(g => {
              const m = String(g.name || 'Season 1').match(/(\d+)/);
              const sNum = m ? m[1] : '1';
              bySeason[sNum] = asArray(g.items).filter(ep => ep.link).map((ep, idx) => {
                const em = String(ep.title || '').match(/(\d+)/);
                return {
                  number: em ? parseInt(em[1]) : idx + 1,
                  quality: g.quality || 'HD',
                  url: ep.link,
                  subtitle_url: ep.subtitle || '',
                  size: ''
                };
              });
            });
          }
          seasons = Object.keys(bySeason).sort((a, b) => Number(a) - Number(b)).map(k => ({
            season_number: k,
            episodes: bySeason[k].sort((a, b) => a.number - b.number)
          }));
        }

        detail = {
          id: String(post.id),
          title: post.fa_title || post.title || '',
          en_title: post.title || '',
          poster: post.image || '',
          banner: post.background_image || post.image || '',
          description: post.fa_plot || post.en_plot || '',
          year: post.release || '',
          imdb: post.imdb_rate || 'HD',
          qualities: links,
          seasons: seasons,
          source: 'bolboljan'
        };
      }

    } else if (source === 'elmas') {
      // ElmasTV details: movies carry videos[]; series carry season[]
      // (each "season" is really a season x quality group, e.g. "1 720p زیرنویس").
      const res = await smartFetch(`${API_CONFIG.elmas.direct}/get_single_details?${ELMAS_Q}&&type=${isSeries ? 'tvseries' : 'movie'}&id=${id}`, ELMAS_HEADERS);
      if (res && res.videos_id) {
        let links = [];
        let seasons = [];
        if (!isSeries) {
          links = (res.videos || []).filter(v => v.file_url).map(v => ({
            quality: v.label || 'HD',
            url: v.file_url,
            subtitle_url: (v.subtitle && v.subtitle[0] && v.subtitle[0].url) ? v.subtitle[0].url : '',
            size: v.file_size ? `${Math.round(Number(v.file_size))} MB` : ''
          }));
        } else {
          const bySeason = {};
          (res.season || []).forEach(g => {
            const m = String(g.seasons_name || '1').match(/^\s*(\d+)/);
            const sNum = m ? m[1] : '1';
            const seasonQName = String(g.seasons_name || '').replace(/^\s*\d+\s*/, '').trim();
            if (!bySeason[sNum]) bySeason[sNum] = {};
            (g.episodes || []).forEach(ep => {
              if (!ep.file_url) return;
              const nameStr = String(ep.name || '');
              const epMatch = nameStr.match(/قسمت\s*(\d+)/) || String(ep.file_url).match(/E(\d{1,3})/i);
              const eNum = epMatch ? parseInt(epMatch[1], 10) : (parseInt(ep.order, 10) || 0);
              if (!eNum) return;
              const qMatch = nameStr.match(/(\d{3,4})p?/) || String(ep.file_url).match(/(\d{3,4})p/i) || seasonQName.match(/(\d{3,4})/);
              const qNum = qMatch ? parseInt(qMatch[1], 10) : 0;
              const qLabel = qNum ? `${qNum}p ${seasonQName || ''}`.trim() : (seasonQName || 'HD');
              const cur = bySeason[sNum][eNum];
              if (!cur || qNum > cur._q) {
                bySeason[sNum][eNum] = {
                  number: eNum,
                  quality: qLabel,
                  url: ep.file_url,
                  subtitle_url: '',
                  size: ep.file_size ? `${Math.round(Number(ep.file_size))} MB` : '',
                  _q: qNum
                };
              }
            });
          });
          seasons = Object.keys(bySeason).sort((a, b) => Number(a) - Number(b)).map(k => ({
            season_number: k,
            episodes: Object.values(bySeason[k]).sort((a, b) => a.number - b.number).map(({ _q, ...ep }) => ep)
          }));
        }
        detail = {
          id: String(res.videos_id),
          title: res.title || '',
          en_title: res.slug || '',
          poster: fixImageUrl(res.poster_url || res.thumbnail_url || '', 'elmas'),
          banner: fixImageUrl(res.poster_url || res.thumbnail_url || '', 'elmas'),
          description: res.description || '',
          year: res.release ? String(res.release).substring(0, 4) : '',
          imdb: res.imdb_rating || 'HD',
          qualities: links,
          seasons: seasons,
          source: 'elmas'
        };
      }
    } else if (source === 'fjios') {
      // Filmju details (panel proxy): movies carry videos[]; series carry season[]
      // (each "season" is really a season x quality group). If the site
      // paywalls the links (subscription_required) videos may be empty —
      // the empty-qualities state is acceptable for v1.
      const res = await fjDetails(id);
      if (res && res.videos_id) {
        let links = [];
        let seasons = [];
        if (!isSeries) {
          links = (res.videos || []).filter(v => v.file_url).map(v => ({
            quality: v.label || 'HD',
            url: v.file_url,
            subtitle_url: (v.subtitle && v.subtitle[0] && v.subtitle[0].url) ? v.subtitle[0].url : '',
            size: v.file_size ? `${Math.round(Number(v.file_size))} MB` : ''
          }));
        } else {
          const bySeason = {};
          (res.season || []).forEach(g => {
            const m = String(g.seasons_name || '1').match(/^\s*(\d+)/);
            const sNum = m ? m[1] : '1';
            const seasonQName = String(g.seasons_name || '').replace(/^\s*\d+\s*/, '').trim();
            if (!bySeason[sNum]) bySeason[sNum] = {};
            (g.episodes || []).forEach(ep => {
              if (!ep.file_url) return;
              const nameStr = String(ep.name || '');
              const epMatch = nameStr.match(/قسمت\s*(\d+)/) || String(ep.file_url).match(/E(\d{1,3})/i);
              const eNum = epMatch ? parseInt(epMatch[1], 10) : (parseInt(ep.order, 10) || 0);
              if (!eNum) return;
              const qMatch = nameStr.match(/(\d{3,4})p?/) || String(ep.file_url).match(/(\d{3,4})p/i) || seasonQName.match(/(\d{3,4})/);
              const qNum = qMatch ? parseInt(qMatch[1], 10) : 0;
              const qLabel = qNum ? `${qNum}p ${seasonQName || ''}`.trim() : (seasonQName || 'HD');
              const cur = bySeason[sNum][eNum];
              if (!cur || qNum > cur._q) {
                bySeason[sNum][eNum] = {
                  number: eNum,
                  quality: qLabel,
                  url: ep.file_url,
                  subtitle_url: '',
                  size: ep.file_size ? `${Math.round(Number(ep.file_size))} MB` : '',
                  _q: qNum
                };
              }
            });
          });
          seasons = Object.keys(bySeason).sort((a, b) => Number(a) - Number(b)).map(k => ({
            season_number: k,
            episodes: Object.values(bySeason[k]).sort((a, b) => a.number - b.number).map(({ _q, ...ep }) => ep)
          }));
        }
        detail = {
          id: String(res.videos_id),
          title: res.title || '',
          en_title: res.slug || '',
          poster: fixImageUrl(res.poster_url || res.thumbnail_url || '', 'fjios'),
          banner: fixImageUrl(res.poster_url || res.thumbnail_url || '', 'fjios'),
          description: res.description || '',
          year: res.release ? String(res.release).substring(0, 4) : '',
          imdb: res.imdb_rating || 'HD',
          qualities: links,
          seasons: seasons,
          source: 'fjios'
        };
      }
    } else if (source === 'moviebox') {
      // MovieBox details: the feed item already carries the full subject
      // (title/poster/description/genre/releaseDate/imdbRate) — it is cached
      // by mapMovieboxItem. Seasons come from season-info; play links from
      // play-info. Movies have a single virtual season (se=0, ep=0 first,
      // then se=1/ep=1 as fallback); series episodes are 1..maxEp per season
      // and their play links are fetched lazily when the episode is selected
      // (see mbResolveEpisode) so opening a series costs one call, not N.
      const subj = MOVIEBOX_SUBJECTS[id] || {};
      const mapped = (currentItems.find(i => String(i.id) === String(id) && i.source === 'moviebox'))
        || (universalSearchResults.find(i => String(i.id) === String(id) && i.source === 'moviebox'));
      const poster = fixImageUrl((subj.cover && subj.cover.url) || (mapped && mapped.poster_url) || '', 'moviebox');
      const seasonRes = await mbFetch('GET', mbHostQ(`/wefeed-mobile-bff/subject-api/season-info?subjectId=${id}`));
      const seasonsRaw = seasonRes?.data?.seasons || [];
      let links = [];
      let seasons = [];
      if (!isSeries) {
        let playRes = await mbPlayInfo(id, 0, 0);
        if (!playRes || !(playRes.streams || []).length) playRes = await mbPlayInfo(id, 1, 1);
        const subUrl = await mbSubtitleUrl(id, 0, 0);
        links = (playRes?.streams || []).filter(s => s.url).map(s => ({
          quality: mbStreamQuality(s),
          url: s.url,
          subtitle_url: subUrl,
          size: mbFmtSize(s.size)
        }));
      } else {
        seasons = seasonsRaw.map(s => ({
          season_number: String(s.se),
          episodes: Array.from({ length: s.maxEp || 0 }, (_, i) => ({
            number: i + 1,
            quality: 'HD',
            url: '',
            subtitle_url: '',
            size: '',
            _mb: { se: s.se, ep: i + 1 }
          }))
        })).filter(s => s.episodes.length > 0);
      }
      detail = {
        id: String(id),
        title: subj.title || (mapped && mapped.title) || '',
        en_title: '',
        poster: poster,
        banner: poster,
        description: subj.description || '',
        year: (subj.releaseDate ? String(subj.releaseDate).substring(0, 4) : '') || (mapped && mapped.year) || '',
        imdb: subj.imdbRatingValue || (mapped && mapped.imdb_rating) || 'HD',
        qualities: links,
        seasons: seasons,
        source: 'moviebox'
      };
    } else {
      // MovieJavan / AnimeON
      const directUrl = `${API_CONFIG.moviejavan.direct}/single_details?type=${isSeries ? 'tvseries' : 'movie'}&id=${id}`;
      const fallbackUrl = `${API_CONFIG.moviejavan.edge}/details?id=${id}&type=${isSeries ? 'tvseries' : 'movie'}`;

      const res = await smartFetch(directUrl, MJ_HEADERS, fallbackUrl);
      if (res) {
        const links = (res.videos || []).map(v => ({
          quality: v.label || '1080p SoftSub',
          url: v.file_url,
          subtitle_url: (v.subtitle && v.subtitle[0]?.url) ? v.subtitle[0].url : '',
          size: v.file_size ? `${Math.round(v.file_size)} MB` : ''
        }));

        const seasons = (res.season || []).map(s => ({
          season_number: s.seasons_name || '1',
          episodes: (s.episodes || []).map(ep => ({
            number: ep.order || ep.episodes_name,
            quality: 'HD',
            url: ep.file_url,
            subtitle_url: (ep.subtitle && ep.subtitle[0]?.url) ? ep.subtitle[0].url : '',
            size: ep.file_size ? `${Math.round(ep.file_size)} MB` : ''
          }))
        }));

        const detPoster = fixImageUrl(res.poster_url || res.thumbnail_url, source);
        const detBanner = fixImageUrl(res.banner_url || res.poster_url || res.thumbnail_url, source);

        detail = {
          id: res.videos_id,
          title: res.title,
          en_title: res.slug || '',
          poster: detPoster,
          banner: detBanner,
          description: res.description || '',
          year: res.release ? res.release.substring(0, 4) : '',
          imdb: res.imdb_rating || 'HD',
          qualities: links,
          seasons: seasons,
          source: source
        };
      }
    }

    if (mySeq !== detailsSeq) return;
    if (!detail) throw new Error('خطا در دریافت مشخصات');
    currentDetailItem = detail;
    panelPing('open', detail.title || '');

    // Fill UI
    document.getElementById('detTitle').textContent = detail.title || 'عنوان اثر';
    document.getElementById('detEnTitle').textContent = detail.en_title || '';
    const finalPoster = detail.poster || '';
    const finalBanner = detail.banner || detail.poster || '';
    const detPosterNode = document.getElementById('detPoster');
    const detHeroNode = document.getElementById('detHeroImg');
    if (finalPoster) detPosterNode.src = finalPoster;
    if (finalBanner) {
      detHeroNode.src = finalBanner;
      detHeroNode.classList.toggle('is-poster-backdrop', !detail.banner || detail.banner === detail.poster);
    }
    document.getElementById('detDesc').textContent = detail.description || 'خلاصه داستانی ثبت نشده است.';

    const sourceLabel = source === 'almas' ? 'الماس مووی'
      : (source === 'animeon' ? 'انیمه‌آن'
      : (source === 'bolboljan' ? 'بلبل‌جان'
      : (source === 'elmas' ? 'ElmasTV'
      : (source === 'fjios' ? 'فیلم‌جو'
      : (source === 'moviebox' ? 'MovieBox'
      : (source === 'custom' ? 'اختصاصی' : 'مووی‌جوان'))))));

    document.getElementById('detBadgesBox').innerHTML = `
      <span class="badge badge-gold">${CARD_STAR_SVG}<span>${detail.imdb || 'HD'}</span></span>
      <span class="badge">${detail.year || '2025'}</span>
      <span class="badge badge-primary">${sourceLabel}</span>
    `;

    // Rich metadata chips (genres / runtime / country if available) + Similar movies shelf
    const metaBox = document.getElementById('detMetaChips');
    if (metaBox) {
      const chips = [];
      if (detail.runtime) chips.push(`⏱ ${detail.runtime}`);
      if (detail.country) chips.push(`🌍 ${detail.country}`);
      if (Array.isArray(detail.genres) && detail.genres.length) {
        detail.genres.slice(0, 4).forEach(g => chips.push(String(g)));
      }
      if (chips.length) {
        metaBox.innerHTML = chips.map(c => `<span class="meta-chip">${escapeHtmlAttr(c)}</span>`).join('');
        metaBox.style.display = 'flex';
      } else {
        metaBox.style.display = 'none';
      }
    }
    renderSimilarItems(detail);

    syncWatchlistButtons(detail.id);

    if (isSeries) {
      renderSeriesEpisodes(detail);
    } else {
      renderMovieQualities(detail);
    }

  } catch (e) {
    if (mySeq !== detailsSeq) return;
    document.getElementById('detDesc').textContent = 'خطا در بارگذاری اطلاعات اثر. لطفاً دوباره تلاش کنید.';
  }
}

function isTvSeries(type) {
  return type === 'tvshow' || type === 'series' || type === 'tvseries';
}

function extractBase64(str, param) {
  if (!str) return '';
  const match = str.match(new RegExp(`[?&]${param}=([a-zA-Z0-9+/=]+)`));
  if (match && match[1]) {
    try {
      return atob(match[1]);
    } catch (e) {}
  }
  return '';
}

function formatQualityLabel(qName, url) {
  const full = `${qName || ''} ${url || ''}`.toUpperCase();
  const is6CH = full.includes('6CH') || full.includes('5.1') || full.includes('DD5.1') || full.includes('DDP5.1');
  const is2CH = full.includes('2CH') || full.includes('STEREO') || full.includes('AAC2.0');

  if (is6CH) {
    return {
      badge: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg><span>صدای ۶ کاناله (۵.۱)</span>',
      badgeClass: 'badge-purple',
      is6CH: true,
      note: 'مخصوص سینمای خانگی یا پخش با VLC'
    };
  } else if (is2CH) {
    return {
      badge: '<svg class="icon-svg" viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg><span>صدای استریو (2CH)</span>',
      badgeClass: 'badge-green',
      is6CH: false,
      note: 'صدای شفاف و مکالمه کامل روی گوشی'
    };
  } else {
    return {
      badge: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="2.5"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/></svg><span>کیفیت استاندارد</span>',
      badgeClass: 'badge-blue',
      is6CH: false,
      note: ''
    };
  }
}

function renderMovieQualities(detail) {
  const container = document.getElementById('qualitiesList');
  const qualities = detail.qualities || [];

  if (qualities.length === 0) {
    container.innerHTML = '<div style="padding:18px; text-align:center; color:var(--text-muted); background:rgba(255,255,255,0.03); border-radius:14px; border:1px solid rgba(255,255,255,0.06);">لینک‌های پخش مستقیم به زودی قرار می‌گیرند.</div>';
    return;
  }

  container.innerHTML = qualities.map((q, idx) => {
    const qInfo = formatQualityLabel(q.quality, q.url);
    const subParts = [q.size, q.subtitle_url ? 'دارای زیرنویس فارسی' : '', qInfo.note].filter(Boolean);
    const useIosAnchor = isIosDevice() && !window.AndroidBridge;
    const iosVlcHref = useIosAnchor ? escapeHtmlAttr(buildIosVlcUrl(q.url, q.subtitle_url || '')) : '#';
    const iosTarget = useIosAnchor && isIosStandalonePwa() ? ' target="_blank" rel="noopener"' : '';
    const vlcBtnHtml = useIosAnchor
      ? `<a class="q-btn vlc" href="${iosVlcHref}"${iosTarget} onclick="return onIosQualityVlcTap(${idx})" title="پخش در VLC با صدای فراگیر">VLC</a>`
      : `<button class="q-btn vlc" onclick="playQualityVlc(${idx})" title="پخش در VLC با صدای فراگیر">VLC</button>`;
    return `
      <div class="quality-card ${qInfo.is6CH ? 'is-6ch' : ''}">
        <div class="q-left">
          <div class="q-title">
            <span>${escapeHtmlAttr(q.quality)}</span>
            <span class="q-audio-badge ${qInfo.badgeClass}">${qInfo.badge}</span>
          </div>
          ${subParts.length ? `<div class="q-sub">${subParts.map(escapeHtmlAttr).join(' • ')}</div>` : ''}
        </div>
        <div class="q-btns">
          <button class="q-btn primary" onclick="playQualityItem(${idx})"><svg class="icon-svg" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/></svg><span>پخش</span></button>
          ${vlcBtnHtml}
          <button class="q-btn" onclick="downloadQualityItem(${idx})" aria-label="دانلود"><svg class="icon-svg" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button>
        </div>
      </div>
    `;
  }).join('');

  // Prioritize MP4/HLS on iOS (Safari does not support MKV), and stereo 2CH elsewhere
  const preferred = isIosDevice()
    ? (qualities.find(q => /\.(mp4|m4v|m3u8)(\?|$)/i.test(q.url || '') && !q.quality.toUpperCase().includes('6CH'))
      || qualities.find(q => /\.(mp4|m4v|m3u8)(\?|$)/i.test(q.url || ''))
      || qualities.find(q => !q.quality.toUpperCase().includes('6CH') && !q.url.toUpperCase().includes('6CH'))
      || qualities[0])
    : (qualities.find(q => !q.quality.toUpperCase().includes('6CH') && !q.url.toUpperCase().includes('6CH')) || qualities[0]);
  const heroPlayBtn = document.getElementById('btnPlayHero');
  if (preferred) {
    const pInfo = formatQualityLabel(preferred.quality, preferred.url);
    heroPlayBtn.onclick = () => playVideo(preferred.url, detail.title, 0, preferred.quality, preferred.subtitle_url || '', pInfo.is6CH);
  }
}

function isIosDevice() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isIosStandalonePwa() {
  return isIosDevice() && (window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)')?.matches === true);
}

function resolveAbsoluteUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    return new URL(String(rawUrl), window.location.href).href;
  } catch (e) {
    return String(rawUrl);
  }
}

function buildIosVlcUrl(url, subtitleUrl = '') {
  const absUrl = resolveAbsoluteUrl(url);
  if (!absUrl) return '#';
  let u = `vlc-x-callback://x-callback-url/stream?url=${encodeURIComponent(absUrl)}`;
  const absSub = subtitleUrl ? resolveAbsoluteUrl(subtitleUrl) : '';
  if (absSub && /^https?:\/\//i.test(absSub)) {
    u += `&sub=${encodeURIComponent(absSub)}`;
  }
  return u;
}

function buildIosVlcSimpleUrl(url) {
  const absUrl = resolveAbsoluteUrl(url);
  return absUrl ? `vlc://${absUrl}` : '#';
}

function buildIosInfuseUrl(url) {
  const absUrl = resolveAbsoluteUrl(url);
  return absUrl ? `infuse://x-callback-url/play?url=${encodeURIComponent(absUrl)}` : '#';
}

function copyTextSilently(text) {
  if (!text) return;
  try {
    if (window.AndroidBridge?.copyToClipboard) {
      window.AndroidBridge.copyToClipboard(text);
      return;
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none;';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  } catch (e) {}
}

function scheduleIosVlcFallbackNotice(absUrl, appName = 'VLC') {
  copyTextSilently(absUrl);
  clearTimeout(window._cpIosDeepLinkTimer);
  const onLeave = () => {
    clearTimeout(window._cpIosDeepLinkTimer);
    document.removeEventListener('visibilitychange', onLeave);
    window.removeEventListener('pagehide', onLeave);
  };
  document.addEventListener('visibilitychange', onLeave);
  window.addEventListener('pagehide', onLeave);
  window._cpIosDeepLinkTimer = setTimeout(() => {
    document.removeEventListener('visibilitychange', onLeave);
    window.removeEventListener('pagehide', onLeave);
    if (document.visibilityState === 'visible' && window.Farsify) {
      Farsify.toast(
        `اگر ${appName} باز نشد، مطمئن شوید روی آیفون نصب است`,
        'لینک مستقیم ویدیو هم کپی شد تا در صورت نیاز دستی جای‌گذاری کنید',
        'warning',
        4200
      );
    }
  }, 1600);
}

function triggerIosDeepLink(deepUrl, absUrl, appName = 'VLC') {
  if (!deepUrl || deepUrl === '#') return;
  scheduleIosVlcFallbackNotice(absUrl, appName);
  const a = document.createElement('a');
  a.href = deepUrl;
  if (isIosStandalonePwa()) {
    a.target = '_blank';
    a.rel = 'noopener';
  }
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 300);
}

function getActivePlaybackInfo() {
  const video = document.getElementById('mainVideoPlayer');
  const rawUrl = remuxState?.origUrl || lastPlayedArgs?.url || activePlaybackMeta?.url || video?.getAttribute('src') || video?.src || '';
  const url = resolveAbsoluteUrl(rawUrl);
  const title = lastPlayedArgs?.title || activePlaybackMeta?.title || document.getElementById('playerTitle')?.textContent || currentDetailItem?.title || 'سینما پلاس';
  const subRaw = lastPlayedArgs?.subtitleUrl || activePlaybackMeta?.subtitleUrl || currentDetailItem?.qualities?.[0]?.subtitle_url || '';
  const sub = subRaw ? resolveAbsoluteUrl(subRaw) : '';
  return { url, title, sub };
}

function syncPlayerVlcLinks(rawUrl, rawSub = '') {
  const absUrl = resolveAbsoluteUrl(rawUrl);
  const absSub = rawSub ? resolveAbsoluteUrl(rawSub) : '';
  const iosWeb = isIosDevice() && !window.AndroidBridge;
  const standalone = isIosStandalonePwa();
  const vlcHref = iosWeb && absUrl ? buildIosVlcUrl(absUrl, absSub) : '#';
  const vlcAltHref = iosWeb && absUrl ? buildIosVlcSimpleUrl(absUrl) : '#';
  const infuseHref = iosWeb && absUrl ? buildIosInfuseUrl(absUrl) : '#';

  const applyAnchor = (id, href) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.setAttribute('href', href);
    if (iosWeb && standalone && href !== '#') {
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    } else {
      el.removeAttribute('target');
      el.removeAttribute('rel');
    }
  };

  applyAnchor('playerErrVlcBtn', vlcHref);
  applyAnchor('btnPlayerTopVlc', vlcHref);
  applyAnchor('playerSlowVlcBtn', vlcHref);
  applyAnchor('btnNoticeVlc', vlcHref);
  applyAnchor('playerErrInfuseBtn', infuseHref);
  applyAnchor('playerErrVlcAltBtn', vlcAltHref);
}

function handleVlcAnchorClick(event) {
  const { url, sub } = getActivePlaybackInfo();
  if (!url) {
    event?.preventDefault?.();
    if (window.Farsify) Farsify.toast('لینک ویدیو آماده نیست', '', 'warning', 2000);
    return false;
  }
  if (isIosDevice() && !window.AndroidBridge) {
    syncPlayerVlcLinks(url, sub);
    scheduleIosVlcFallbackNotice(url, 'VLC');
    return true;
  }
  event?.preventDefault?.();
  playCurrentInVlc();
  return false;
}

function handleVlcAltAnchorClick(event) {
  const { url, sub } = getActivePlaybackInfo();
  if (!url) {
    event?.preventDefault?.();
    return false;
  }
  if (isIosDevice() && !window.AndroidBridge) {
    syncPlayerVlcLinks(url, sub);
    scheduleIosVlcFallbackNotice(url, 'VLC');
    return true;
  }
  event?.preventDefault?.();
  playCurrentInVlc();
  return false;
}

function handleInfuseAnchorClick(event) {
  const { url, sub } = getActivePlaybackInfo();
  if (!url) {
    event?.preventDefault?.();
    return false;
  }
  if (isIosDevice() && !window.AndroidBridge) {
    syncPlayerVlcLinks(url, sub);
    scheduleIosVlcFallbackNotice(url, 'Infuse');
    return true;
  }
  event?.preventDefault?.();
  playCurrentInInfuse();
  return false;
}

function playQualityItem(idx) {
  const q = currentDetailItem?.qualities?.[idx];
  if (!q || !q.url) return;
  const qInfo = formatQualityLabel(q.quality, q.url);
  playVideo(q.url, currentDetailItem.title, 0, q.quality, q.subtitle_url || '', qInfo.is6CH);
}

function playQualityVlc(idx) {
  const q = currentDetailItem?.qualities?.[idx];
  if (!q || !q.url) return;
  playExternalWithUrl(q.url, currentDetailItem.title, q.subtitle_url || '');
}

function onIosQualityVlcTap(idx) {
  const q = currentDetailItem?.qualities?.[idx];
  if (!q || !q.url) return false;
  const absUrl = resolveAbsoluteUrl(q.url);
  if (absUrl && Date.now() - lastProgressSaveTs > 1500) {
    saveProgress(0, 0, {
      id: currentDetailItem?.id || absUrl,
      title: currentDetailItem?.title || 'سینما پلاس',
      source: currentDetailItem?.source || '',
      type: currentDetailItem?.type || 'movie',
      poster: currentDetailItem?.poster || '',
      url: absUrl,
      subtitleUrl: q.subtitle_url || ''
    });
    lastProgressSaveTs = Date.now();
  }
  scheduleIosVlcFallbackNotice(absUrl, 'VLC');
  return true;
}

function downloadQualityItem(idx) {
  const q = currentDetailItem?.qualities?.[idx];
  if (!q || !q.url) return;
  startDownload(q.url, currentDetailItem.title);
}

function playCurrentInInfuse() {
  const { url } = getActivePlaybackInfo();
  if (!url) return;
  triggerIosDeepLink(buildIosInfuseUrl(url), url, 'Infuse');
}

function copyCurrentVideoLink() {
  const { url } = getActivePlaybackInfo();
  if (!url) return;
  copyTextSilently(url);
  if (window.Farsify) Farsify.toast('لینک مستقیم ویدیو کپی شد', 'می‌توانید در VLC یا Infuse جای‌گذاری کنید', 'success', 2400);
}

function playExternalWithUrl(url, title, subtitleUrl = '') {
  const absUrl = resolveAbsoluteUrl(url);
  const absSub = subtitleUrl ? resolveAbsoluteUrl(subtitleUrl) : '';
  if (!absUrl) return;
  if (Date.now() - lastProgressSaveTs > 1500) {
    saveProgress(0, 0, {
      id: currentDetailItem?.id || absUrl,
      title: title || currentDetailItem?.title || 'سینما پلاس',
      source: currentDetailItem?.source || '',
      type: currentDetailItem?.type || 'movie',
      poster: currentDetailItem?.poster || '',
      url: absUrl,
      subtitleUrl: absSub
    });
    lastProgressSaveTs = Date.now();
  }
  if (window.AndroidBridge?.playExternal) {
    window.AndroidBridge.playExternal(absUrl, title, absSub);
  } else if (isIosDevice()) {
    triggerIosDeepLink(buildIosVlcUrl(absUrl, absSub), absUrl, 'VLC');
  } else {
    copyTextSilently(absUrl);
    if (window.Farsify) {
      Farsify.toast('لینک مستقیم در حافظه کپی شد', 'در VLC گزینه Open Network Stream (Ctrl+N) را بزنید و پیست کنید', 'info', 3600);
    }
  }
}

function renderSeriesEpisodes(detail) {
  const seasonTabs = document.getElementById('seasonTabs');
  const epGrid = document.getElementById('episodesGrid');
  const seasons = detail.seasons || [];

  if (seasons.length === 0) {
    epGrid.innerHTML = '<div style="grid-column:span 4; padding:16px; text-align:center; color:var(--text-muted);">قسمتی برای این سریال ثبت نشده است.</div>';
    return;
  }

  seasonTabs.innerHTML = seasons.map((s, i) => `
    <button class="season-tab ${i === 0 ? 'active' : ''}" onclick="switchSeason(${i})">فصل ${s.season_number}</button>
  `).join('');

  switchSeason(0);
}

function switchSeason(seasonIndex) {
  currentSeasonIndex = seasonIndex;
  document.querySelectorAll('.season-tab').forEach((el, idx) => {
    el.classList.toggle('active', idx === seasonIndex);
  });

  const seasons = currentDetailItem.seasons || [];
  const s = seasons[seasonIndex];
  const episodes = s?.episodes || [];
  currentEpisodesData = episodes;

  const epGrid = document.getElementById('episodesGrid');
  epGrid.innerHTML = episodes.map((ep, idx) => `
    <button class="ep-btn ${idx === 0 ? 'active' : ''}" onclick="selectEpisode(${idx})">
      قسمت ${window.Farsify ? Farsify.toFaDigits(ep.number) : ep.number}
    </button>
  `).join('');

  if (episodes.length > 0) selectEpisode(0);
}

function getNextEpisodeInfo() {
  if (!currentDetailItem || !Array.isArray(currentDetailItem.seasons) || !currentDetailItem.seasons.length) return null;
  const seasons = currentDetailItem.seasons;
  const curSeason = seasons[currentSeasonIndex];
  if (curSeason && Array.isArray(curSeason.episodes) && currentEpisodeIndex + 1 < curSeason.episodes.length) {
    const nextEp = curSeason.episodes[currentEpisodeIndex + 1];
    return { seasonIdx: currentSeasonIndex, epIdx: currentEpisodeIndex + 1, ep: nextEp, label: `قسمت ${window.Farsify ? Farsify.toFaDigits(nextEp.number) : nextEp.number}` };
  }
  if (currentSeasonIndex + 1 < seasons.length && seasons[currentSeasonIndex + 1]?.episodes?.length) {
    const nextSeason = seasons[currentSeasonIndex + 1];
    const nextEp = nextSeason.episodes[0];
    return { seasonIdx: currentSeasonIndex + 1, epIdx: 0, ep: nextEp, label: `فصل ${nextSeason.season_number} قسمت ${nextEp.number}` };
  }
  return null;
}

function selectEpisode(idx) {
  currentEpisodeIndex = idx;
  document.querySelectorAll('.ep-btn').forEach((btn, i) => btn.classList.toggle('active', i === idx));
  const ep = currentEpisodesData[idx];
  selectedEpisode = ep;

  const box = document.getElementById('episodeActionBox');
  box.style.display = 'block';
  document.getElementById('epActionTitle').textContent = `قسمت ${window.Farsify ? Farsify.toFaDigits(ep.number) : ep.number}`;
  document.getElementById('epActionSub').textContent = `${ep.quality} ${ep.size ? '• ' + ep.size : ''} ${ep.subtitle_url ? '• دارای زیرنویس فارسی' : ''}`;

  const nextBtn = document.getElementById('btnDetailsNextEp');
  const nextLbl = document.getElementById('btnDetailsNextEpLabel');
  const nextInfo = getNextEpisodeInfo();
  if (nextBtn) {
    nextBtn.style.display = nextInfo ? 'inline-flex' : 'none';
    if (nextInfo && nextLbl) nextLbl.textContent = `قسمت بعدی (${nextInfo.label})`;
  }

  // MovieBox: play links are fetched lazily per episode
  if (ep._mb && !ep.url && !ep._mbResolving) mbResolveEpisode(ep);
}

function playNextEpisodeFromDetails() {
  const nextInfo = getNextEpisodeInfo();
  if (!nextInfo) return;
  if (nextInfo.seasonIdx !== currentSeasonIndex) {
    switchSeason(nextInfo.seasonIdx);
  }
  selectEpisode(nextInfo.epIdx);
  if (selectedEpisode && selectedEpisode.url) {
    playSelectedEpisode();
  }
}

async function playNextEpisode() {
  const nextInfo = getNextEpisodeInfo();
  if (!nextInfo) {
    if (window.Farsify) Farsify.toast('قسمت بعدی موجود نیست', '', 'info', 1800);
    return;
  }
  if (nextInfo.seasonIdx !== currentSeasonIndex) {
    switchSeason(nextInfo.seasonIdx);
  }
  selectEpisode(nextInfo.epIdx);
  if (selectedEpisode && selectedEpisode._mb && !selectedEpisode.url) {
    await mbResolveEpisode(selectedEpisode);
  }
  if (selectedEpisode && selectedEpisode.url) {
    if (window.Farsify) Farsify.toast(`در حال پخش ${nextInfo.label}`, currentDetailItem?.title || '', 'info', 2000);
    playSelectedEpisode();
  } else if (window.Farsify) {
    Farsify.toast('لینک قسمت بعدی در دسترس نیست', '', 'warning', 2000);
  }
}
window.__cpPlayNextEpisode = playNextEpisode;

// MovieBox episode lazy play-link resolution (called from selectEpisode).
// Fills ep.url/quality/subtitle_url/size in place; the play buttons below
// guard on ep.url so a tap before the fetch finishes just re-triggers this.
async function mbResolveEpisode(ep) {
  ep._mbResolving = true;
  const sub = document.getElementById('epActionSub');
  if (selectedEpisode === ep && sub) sub.textContent = 'در حال دریافت لینک پخش…';
  try {
    const playRes = await mbPlayInfo(currentDetailItem.id, ep._mb.se, ep._mb.ep);
    const streams = ((playRes && playRes.streams) || []).filter(s => s.url);
    streams.sort((a, b) => mbBestResolution(b.resolutions) - mbBestResolution(a.resolutions));
    const best = streams[0];
    if (best) {
      ep.url = best.url;
      ep.quality = mbStreamQuality(best);
      ep.size = mbFmtSize(best.size);
      ep.subtitle_url = await mbSubtitleUrl(currentDetailItem.id, ep._mb.se, ep._mb.ep);
    }
  } catch (e) {}
  ep._mbResolving = false;
  if (selectedEpisode === ep && sub) {
    sub.textContent = ep.url
      ? `${ep.quality} ${ep.size ? '• ' + ep.size : ''} ${ep.subtitle_url ? '• دارای زیرنویس فارسی' : ''}`
      : 'لینک پخشی برای این قسمت یافت نشد';
  }
}

function playSelectedEpisode() {
  if (!selectedEpisode) return;
  if (selectedEpisode._mb && !selectedEpisode.url) {
    if (window.AndroidBridge?.toast) window.AndroidBridge.toast('در حال دریافت لینک پخش…');
    if (!selectedEpisode._mbResolving) mbResolveEpisode(selectedEpisode);
    return;
  }
  const url = selectedEpisode.url;
  const title = `${currentDetailItem.title} - قسمت ${selectedEpisode.number}`;
  playVideo(url, title, 0, selectedEpisode.quality, selectedEpisode.subtitle_url || '');
}

function playSelectedExternal() {
  if (!selectedEpisode) return;
  if (selectedEpisode._mb && !selectedEpisode.url) {
    if (window.AndroidBridge?.toast) window.AndroidBridge.toast('در حال دریافت لینک پخش…');
    if (!selectedEpisode._mbResolving) mbResolveEpisode(selectedEpisode);
    return;
  }
  const url = selectedEpisode.url;
  const title = `${currentDetailItem.title} - قسمت ${selectedEpisode.number}`;
  const sub = selectedEpisode.subtitle_url || '';
  playExternalWithUrl(url, title, sub);
}

function downloadSelectedEpisode() {
  if (!selectedEpisode) return;
  if (selectedEpisode._mb && !selectedEpisode.url) {
    if (window.AndroidBridge?.toast) window.AndroidBridge.toast('در حال دریافت لینک پخش…');
    if (!selectedEpisode._mbResolving) mbResolveEpisode(selectedEpisode);
    return;
  }
  const url = selectedEpisode.url;
  const title = `${currentDetailItem.title} - قسمت ${selectedEpisode.number}`;
  startDownload(url, title);
}

function copyEpisodeLink() {
  if (!selectedEpisode) return;
  if (selectedEpisode._mb && !selectedEpisode.url) {
    if (window.Farsify) Farsify.toast('در حال دریافت لینک پخش...', '', 'info');
    if (!selectedEpisode._mbResolving) mbResolveEpisode(selectedEpisode);
    return;
  }
  if (!selectedEpisode.url) {
    if (window.Farsify) Farsify.toast('لینک دانلود موجود نیست', '', 'warning');
    return;
  }
  if (window.AndroidBridge?.copyToClipboard) {
    window.AndroidBridge.copyToClipboard(selectedEpisode.url);
  } else if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(selectedEpisode.url).catch(() => {});
  }
  if (window.Farsify) Farsify.toast('لینک دانلود کپی شد', `قسمت ${Farsify.toFaDigits(selectedEpisode.number)}`, 'success');
}

function closeDetails() {
  document.getElementById('detailsSheet').classList.remove('active');
  document.getElementById('modalOverlay').classList.remove('active');
  document.body.classList.remove('sheet-open');
}

function getPrefPlayer() {
  return localStorage.getItem('cp_pref_player') || 'internal';
}

function savePrefPlayer(mode) {
  const val = mode === 'external' ? 'external' : 'internal';
  localStorage.setItem('cp_pref_player', val);
  const sel = document.getElementById('prefPlayerMode');
  if (sel) sel.value = val;
  const seg = document.getElementById('playerModeSegment');
  if (seg) {
    seg.querySelectorAll('.rs-item').forEach(btn => {
      const isMatch = btn.dataset.mode === val;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-checked', String(isMatch));
    });
    if (window.Farsify) Farsify.updateRubberSegment(seg, false);
  }
  if (window.Farsify) {
    Farsify.toast(
      val === 'external' ? 'پلیر پیش‌فرض: پلیر جانبی' : 'پلیر پیش‌فرض: پلیر داخلی',
      val === 'external' ? 'لینک‌ها در VLC یا MX Player باز می‌شوند' : 'پخش مستقیم در ExoPlayer داخلی',
      'success',
      2200
    );
  }
}

// ----------------------------------------------------
// ADVANCED FULLSCREEN PLAYER & AUTOMATIC SUBTITLES
// ----------------------------------------------------
let playerSlowTimer = null;
let lastPlayedArgs = null;
let activePlaybackMeta = null;
let lastProgressSaveTs = 0;

function retryCurrentVideo() {
  if (!lastPlayedArgs) return;
  const { url, title, resumeSeconds, subTitle, subtitleUrl, is6CH, meta } = lastPlayedArgs;
  playVideo(url, title, resumeSeconds, subTitle, subtitleUrl, is6CH, meta);
}

function playVideo(url, title = 'سینما پلاس', resumeSeconds = 0, subTitle = '', subtitleUrl = '', is6CH = false, explicitMeta = null) {
  if (!url) {
    if (window.Farsify) Farsify.toast('لینک پخش موجود نیست', '', 'error');
    else alert('لینک پخش موجود نیست');
    return;
  }

  // Panel-controlled Pre-Roll Ad (skippable, max once per 10 minutes, skipped during Watch Party)
  if (!activeWatchParty && shouldShowPreRollAd()) {
    const args = [url, title, resumeSeconds, subTitle, subtitleUrl, is6CH, explicitMeta];
    showPreRollAdThen(() => playVideo(...args));
    return;
  }

  const existingHist = getWatchHistory().find(h => h.url === url || (currentDetailItem && h.id && String(h.id) === String(currentDetailItem.id) && h.source === currentDetailItem.source && h.url === url));
  const effectiveResume = resumeSeconds > 0 ? resumeSeconds : (existingHist && existingHist.currentTime > 5 && (!existingHist.duration || existingHist.currentTime < existingHist.duration - 20) ? existingHist.currentTime : 0);

  activePlaybackMeta = {
    id: explicitMeta?.id || currentDetailItem?.id || existingHist?.id || url,
    title: title || explicitMeta?.title || currentDetailItem?.title || existingHist?.title || 'سینما پلاس',
    source: explicitMeta?.source || currentDetailItem?.source || existingHist?.source || '',
    type: explicitMeta?.type || currentDetailItem?.type || existingHist?.type || 'movie',
    poster: explicitMeta?.poster || currentDetailItem?.poster || existingHist?.poster || '',
    url,
    subTitle: subTitle || explicitMeta?.subTitle || existingHist?.subTitle || '',
    subtitleUrl: subtitleUrl || explicitMeta?.subtitleUrl || existingHist?.subtitleUrl || '',
    is6CH: !!is6CH
  };

  lastPlayedArgs = {
    url,
    title: activePlaybackMeta.title,
    resumeSeconds: effectiveResume,
    subTitle: activePlaybackMeta.subTitle,
    subtitleUrl: activePlaybackMeta.subtitleUrl,
    is6CH,
    meta: activePlaybackMeta
  };

  // Immediately record in watch history so Android ExoPlayer & external VLC also appear in Continue Watching
  saveProgress(effectiveResume, existingHist?.duration || 0, activePlaybackMeta);
  lastProgressSaveTs = Date.now();

  // Respect user's preferred player mode (Settings -> RubberSegment)
  if (getPrefPlayer() === 'external') {
    playExternalWithUrl(url, activePlaybackMeta.title, activePlaybackMeta.subtitleUrl || '');
    return;
  }

  // 🚀 Open Native ExoPlayer (unless in Watch Party mode, which uses the synced HTML5 room overlay)
  if (!activeWatchParty && window.AndroidBridge && (typeof window.AndroidBridge.playNativeWithResume === 'function' || typeof window.AndroidBridge.playNative === 'function')) {
    const fullTitle = activePlaybackMeta.subTitle ? `${activePlaybackMeta.title} (${activePlaybackMeta.subTitle})` : activePlaybackMeta.title;
    const hasNext = !!(selectedEpisode && selectedEpisode.url === url && getNextEpisodeInfo());
    if (typeof window.AndroidBridge.playNativeWithOptions === 'function') {
      const subSize = localStorage.getItem('cp_sub_size') || 'md';
      const subColor = localStorage.getItem('cp_sub_color') || '#FFFFFF';
      window.AndroidBridge.playNativeWithOptions(url, fullTitle, activePlaybackMeta.subtitleUrl || '', Number(effectiveResume) || 0, subSize, subColor, hasNext);
    } else if (typeof window.AndroidBridge.playNativeWithResume === 'function') {
      window.AndroidBridge.playNativeWithResume(url, fullTitle, activePlaybackMeta.subtitleUrl || '', Number(effectiveResume) || 0);
    } else {
      window.AndroidBridge.playNative(url, fullTitle, activePlaybackMeta.subtitleUrl || '');
    }
    return;
  }
  const modal = document.getElementById('playerModal');
  const video = document.getElementById('mainVideoPlayer');
  const errOverlay = document.getElementById('playerErrorOverlay');
  const iosErrRow = document.getElementById('playerErrIosRow');
  const iosErrHelper = document.getElementById('playerErrIosHelper');
  const errVlcLbl = document.getElementById('playerErrVlcLabel');
  const isIosWeb = isIosDevice() && !window.AndroidBridge;
  if (iosErrRow) iosErrRow.style.display = isIosWeb ? 'grid' : 'none';
  if (iosErrHelper) iosErrHelper.style.display = isIosWeb ? 'flex' : 'none';
  if (errVlcLbl) errVlcLbl.textContent = isIosWeb ? 'پخش در VLC آیفون' : 'پخش در VLC';
  syncPlayerVlcLinks(url, activePlaybackMeta.subtitleUrl || '');
  const slowBtn = document.getElementById('playerSlowVlcBtn');
  const nextEpBtn = document.getElementById('btnPlayerNextEp');
  if (errOverlay) errOverlay.style.display = 'none';
  if (slowBtn) slowBtn.style.display = 'none';
  if (nextEpBtn) {
    const hasNext = !!(selectedEpisode && selectedEpisode.url === url && getNextEpisodeInfo());
    nextEpBtn.style.display = hasNext ? 'inline-flex' : 'none';
  }
  applySubtitlePrefs();
  clearTimeout(playerSlowTimer);

  document.getElementById('playerTitle').textContent = activePlaybackMeta.title;
  document.getElementById('playerSubtitle').textContent = activePlaybackMeta.subTitle || 'کیفیت مستقیم • پخش اختصاصی';
  video.preload = 'auto';
  video.src = url;
  modal.classList.add('active');
  document.body.classList.add('player-active');
  autoEnterMobileLandscape();

  const upperMeta = `${url} ${activePlaybackMeta.subTitle}`.toUpperCase();
  const isMkvFile = /\.MKV(\?|$)/i.test(url) || upperMeta.includes('.MKV');
  const isLikelyUnsupportedCodec = upperMeta.includes('X265') || upperMeta.includes('HEVC') || upperMeta.includes('H265') || upperMeta.includes('H.265') || upperMeta.includes('DTS') || upperMeta.includes('AC3') || upperMeta.includes('EAC3');

  // iOS Safari cannot play .mkv natively: immediately show 1-tap VLC / Infuse / Copy Link card
  if (isIosDevice() && !window.AndroidBridge && isMkvFile) {
    const titleEl = document.getElementById('playerErrorTitle');
    const descEl = document.getElementById('playerErrorDesc');
    if (titleEl) titleEl.textContent = 'آیفون فایل‌های MKV را داخل مرورگر پخش نمی‌کند';
    if (descEl) descEl.textContent = 'سافاری آیفون فقط فرمت MP4/HLS را مستقیم پخش می‌کند. برای پخش فوری این فایل (با زیرنویس و صدا)، روی «پخش در VLC آیفون» یا «Infuse» بزنید، یا کیفیت MP4 انتخاب کنید.';
    if (errOverlay) errOverlay.style.display = 'flex';
    showPlayerControls();
    return;
  }

  // Reset any previous Windows FFmpeg audio remux state
  remuxState = null;
  if (window.AndroidBridge?.stopAudioRemux) {
    try { window.AndroidBridge.stopAudioRemux(); } catch (e) {}
  }

  // Check 6CH Audio Notice & Silent Unsupported Audio Detection (AC3/EAC3/DTS in Chromium/Electron)
  const has6CH = is6CH || upperMeta.includes('6CH') || upperMeta.includes('5.1');
  const noticeEl = document.getElementById('player6ChNotice');
  const noticeMsg = document.getElementById('playerAudioNoticeMsg');
  if (noticeMsg) {
    noticeMsg.innerHTML = '<strong>صدای ۶ کاناله (۵.۱):</strong> در صورت کم بودن صدای دیالوگ، از پخش در VLC استفاده کنید.';
  }
  if (noticeEl) {
    noticeEl.style.display = has6CH ? 'flex' : 'none';
  }
  clearTimeout(window._playerAudioCheckTimer);
  let audioChecked = false;
  const scheduleAudioCheck = () => {
    if (audioChecked || remuxState) return;
    clearTimeout(window._playerAudioCheckTimer);
    window._playerAudioCheckTimer = setTimeout(() => {
      if (remuxState || !modal.classList.contains('active') || video.paused || video.muted || video.volume === 0) return;
      if (video.readyState < 2 || video.currentTime < 1.2) {
        scheduleAudioCheck();
        return;
      }
      audioChecked = true;
      const decodedBytes = typeof video.webkitAudioDecodedByteCount === 'number' ? video.webkitAudioDecodedByteCount : -1;
      const noTracks = video.audioTracks && video.audioTracks.length === 0;
      if (decodedBytes === 0 || noTracks) {
        const curSec = Math.floor(video.currentTime || 0);
        const origDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
        if (switchToAudioRemux(url, curSec, origDur)) {
          if (noticeEl) noticeEl.style.display = 'none';
          if (window.Farsify) {
            Farsify.toast('کدک صدای AC3/DTS تشخیص داده شد', 'تبدیل زنده صدا به استریو فعال شد', 'success', 2800);
          }
          return;
        }
        if (noticeMsg) {
          noticeMsg.innerHTML = '<strong>این فیلم در پلیر داخلی صدا ندارد (کدک AC3 / DTS):</strong> با یک کلیک در VLC یا PotPlayer با صدای کامل پخش کنید.';
        }
        if (noticeEl) noticeEl.style.display = 'flex';
        showPlayerControls();
      }
    }, 2200);
  };

  // Load Subtitle Automatically if available
  parsedSubtitles = [];
  document.getElementById('playerSubtitleBox').style.display = 'none';
  if (activePlaybackMeta.subtitleUrl) {
    loadSubFromUrl(activePlaybackMeta.subtitleUrl);
  }

  const setBuffering = (on) => {
    const buf = document.getElementById('playerBufferOverlay');
    if (buf) buf.style.display = on ? 'flex' : 'none';
    modal.classList.toggle('is-buffering', on);
  };

  video.onloadedmetadata = () => {
    clearTimeout(playerSlowTimer);
    if (slowBtn) slowBtn.style.display = 'none';
    if (!remuxState && effectiveResume > 5 && video.duration > 30 && effectiveResume < video.duration - 15) {
      video.currentTime = effectiveResume;
      if (window.Farsify) Farsify.toast(`ادامه از ${formatTime(effectiveResume)}`, '', 'info', 1800);
    }
    const effDur = getEffectiveDuration();
    if (effDur > 0) {
      saveProgress(getEffectiveCurrentTime() || effectiveResume, effDur, activePlaybackMeta);
    }
    video.play().catch(() => {});
  };

  video.onwaiting = () => setBuffering(true);
  video.oncanplay = () => {
    clearTimeout(playerSlowTimer);
    if (slowBtn) slowBtn.style.display = 'none';
    setBuffering(false);
  };
  video.onplay = () => {
    clearTimeout(playerSlowTimer);
    if (slowBtn) slowBtn.style.display = 'none';
    if (errOverlay) errOverlay.style.display = 'none';
    setBuffering(false);
    const btn = document.getElementById('playerCenterPlayBtn');
    if (btn) btn.innerHTML = ICON_PAUSE_SVG;
    if (window.AndroidBridge?.setKeepScreenOn) window.AndroidBridge.setKeepScreenOn(true);
    scheduleAudioCheck();
    if (activeWatchParty && !wpApplyingRemote) pushWatchPartyState(true, getEffectiveCurrentTime());
  };
  video.onpause = () => {
    const btn = document.getElementById('playerCenterPlayBtn');
    if (btn) btn.innerHTML = ICON_PLAY_SVG;
    if (window.AndroidBridge?.setKeepScreenOn) window.AndroidBridge.setKeepScreenOn(false);
    const curPos = getEffectiveCurrentTime();
    const curDur = getEffectiveDuration();
    if (curPos > 3 && curDur > 0) {
      saveProgress(curPos, curDur, activePlaybackMeta);
    }
    if (activeWatchParty && !wpApplyingRemote) pushWatchPartyState(false, curPos);
  };
  video.onended = () => {
    setBuffering(false);
    if (window.AndroidBridge?.setKeepScreenOn) window.AndroidBridge.setKeepScreenOn(false);
    const effDur = getEffectiveDuration();
    if (effDur > 0) {
      saveProgress(effDur, effDur, activePlaybackMeta);
    }
    if (sleepTimerMode === 'end') {
      clearSleepTimer();
      if (window.Farsify) Farsify.toast('تایمر خواب فعال شد', 'پخش در پایان ویدیو متوقف شد', 'info', 2800);
      return;
    }
    if (selectedEpisode && selectedEpisode.url === url && getNextEpisodeInfo()) {
      startAutoNextCountdown();
    }
  };
  video.onerror = () => {
    clearTimeout(playerSlowTimer);
    setBuffering(false);
    const code = video.error ? video.error.code : 0;
    const titleEl = document.getElementById('playerErrorTitle');
    const descEl = document.getElementById('playerErrorDesc');
    const isCodec = code === 3 || code === 4 || isLikelyUnsupportedCodec || upperMeta.includes('.MKV') || upperMeta.includes('.M3U8');
    if (isIosDevice() && !window.AndroidBridge) {
      if (titleEl) titleEl.textContent = 'این فایل در مرورگر آیفون (Safari) پشتیبانی نمی‌شود';
      if (descEl) descEl.textContent = 'آیفون فایل‌های MKV یا کدک‌های خاص را مستقیم در سافاری پخش نمی‌کند. با دکمه‌های زیر می‌توانید با یک لمس در اپلیکیشن VLC یا Infuse آیفون پخش کنید (یا لینک را کپی کنید).';
    } else {
      if (titleEl) {
        titleEl.textContent = isCodec ? 'کدک این ویدیو در پلیر داخلی پشتیبانی نمی‌شود' : 'خطا در اتصال به سرور ویدیو';
      }
      if (descEl) {
        descEl.textContent = isCodec
          ? 'پلیر داخلی مرورگر کدک‌های H.265/x265، صدای AC3/DTS یا برخی فایل‌های MKV را پخش نمی‌کند؛ روی دکمه VLC بزنید تا فوری پخش شود.'
          : 'سرور پاسخ نداد یا لینک پخش دچار خطا شد. می‌توانید دوباره تلاش کنید یا با VLC باز کنید.';
      }
    }
    if (errOverlay) errOverlay.style.display = 'flex';
    showPlayerControls();
  };
  video.onprogress = () => {
    const bar = document.getElementById('playerBufferedBar');
    if (!bar || !video.duration || !video.buffered.length) return;
    const end = video.buffered.end(video.buffered.length - 1);
    bar.style.width = `${Math.min(100, (end / video.duration) * 100)}%`;
  };

  isPlayerLocked = false;
  const unlockBtn = document.getElementById('playerUnlockBtn');
  if (unlockBtn) unlockBtn.style.display = 'none';
  setBuffering(true);

  // If startup takes > 7s (slow server or moov-at-end MP4), offer instant 1-click VLC
  playerSlowTimer = setTimeout(() => {
    if (modal.classList.contains('active') && video.readyState < 2 && (!errOverlay || errOverlay.style.display === 'none')) {
      if (slowBtn) slowBtn.style.display = 'inline-flex';
    }
  }, 7000);

  showPlayerControls();
  resetControlsTimeout();
}

// Web Audio Dialogue Booster (+12dB Center Band Boost for Speech)
let audioCtx = null;
let audioSourceNode = null;
let biquadFilter = null;
let gainNode = null;
let isDialogueBoostActive = false;

function toggleDialogueBoost() {
  const video = document.getElementById('mainVideoPlayer');
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (!audioSourceNode) {
      audioSourceNode = audioCtx.createMediaElementSource(video);
      biquadFilter = audioCtx.createBiquadFilter();
      biquadFilter.type = 'peaking';
      biquadFilter.frequency.value = 1800; // Human dialogue band
      biquadFilter.Q.value = 1.0;
      biquadFilter.gain.value = 12.0;

      gainNode = audioCtx.createGain();
      gainNode.gain.value = 1.5;

      audioSourceNode.connect(biquadFilter);
      biquadFilter.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      isDialogueBoostActive = true;
    } else {
      isDialogueBoostActive = !isDialogueBoostActive;
      if (biquadFilter) {
        biquadFilter.gain.value = isDialogueBoostActive ? 12.0 : 0.0;
      }
    }

    const btn = document.getElementById('btnDialogueBoost');
    const lbl = document.getElementById('btnDialogueBoostLabel');
    if (btn) btn.classList.toggle('active', isDialogueBoostActive);
    if (lbl) lbl.textContent = isDialogueBoostActive ? 'تقویت صدا: روشن' : 'تقویت صدا';
    if (window.Farsify) {
      Farsify.toast(isDialogueBoostActive ? 'تقویت فرکانس دیالوگ فعال شد' : 'تقویت صدا غیرفعال شد', '', isDialogueBoostActive ? 'success' : 'info', 2000);
    } else if (window.AndroidBridge?.toast) {
      window.AndroidBridge.toast(isDialogueBoostActive ? 'تقویت فرکانس صدای بازیگران فعال شد' : 'تقویت صدا غیرفعال شد');
    }
  } catch (e) {
    if (window.Farsify) {
      Farsify.toast('برای صدای ۶ کاناله از دکمه VLC استفاده کنید', '', 'warning', 2400);
    } else if (window.AndroidBridge?.toast) {
      window.AndroidBridge.toast('برای پخش صدای ۶ کاناله، دکمه VLC را بزنید');
    }
  }
}

const ICON_PAUSE_SVG = '<svg class="p-play-svg" viewBox="0 0 24 24"><rect x="5.5" y="4.5" width="4.5" height="15" rx="1.6"/><rect x="14" y="4.5" width="4.5" height="15" rx="1.6"/></svg>';
const ICON_PLAY_SVG = '<svg class="p-play-svg" viewBox="0 0 24 24"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.88l10.5-6.86a1.03 1.03 0 0 0 0-1.76L9.56 4.26A1.03 1.03 0 0 0 8 5.14z"/></svg>';
const ICON_VOL_HIGH = '<svg class="icon-svg" viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
const ICON_VOL_MUTE = '<svg class="icon-svg" viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
const VIDEO_FIT_MODES = ['contain', 'cover', 'fill'];
const VIDEO_FIT_LABELS = ['نسبت استاندارد (Fit)', 'بزرگ‌نمایی (Zoom)', 'پرکردن صفحه (Fill)'];
let currentFitIndex = 0;
let isPlayerLocked = false;

const VIDEO_FIT_ICONS = [
  '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 9h2v2M17 15h-2v-2"/></svg>',
  '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
  '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/><rect x="8.5" y="8.5" width="7" height="7" rx="1" fill="currentColor" stroke="none"/></svg>'
];

function toggleVideoFit() {
  const v = document.getElementById('mainVideoPlayer');
  const btn = document.getElementById('btnPlayerFit');
  currentFitIndex = (currentFitIndex + 1) % VIDEO_FIT_MODES.length;
  v.classList.remove('fit-cover', 'fit-fill');
  if (VIDEO_FIT_MODES[currentFitIndex] === 'cover') v.classList.add('fit-cover');
  if (VIDEO_FIT_MODES[currentFitIndex] === 'fill') v.classList.add('fit-fill');
  if (btn) {
    btn.innerHTML = VIDEO_FIT_ICONS[currentFitIndex];
    btn.classList.toggle('p-btn--active-gold', currentFitIndex !== 0);
  }
  if (window.Farsify) Farsify.toast(VIDEO_FIT_LABELS[currentFitIndex], '', 'info', 1600);
  resetControlsTimeout();
}

async function togglePictureInPicture() {
  const v = document.getElementById('mainVideoPlayer');
  try {
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    } else if (v.requestPictureInPicture) {
      await v.requestPictureInPicture();
    }
  } catch (e) {
    if (window.Farsify) Farsify.toast('تصویر در تصویر در دسترس نیست', '', 'warning', 1800);
  }
}

function togglePlayerLock() {
  isPlayerLocked = !isPlayerLocked;
  const unlockBtn = document.getElementById('playerUnlockBtn');
  if (isPlayerLocked) {
    hidePlayerControls();
    if (unlockBtn) unlockBtn.style.display = 'inline-flex';
  } else {
    if (unlockBtn) unlockBtn.style.display = 'none';
    showPlayerControls();
    resetControlsTimeout();
  }
}

function togglePlayerMute() {
  const v = document.getElementById('mainVideoPlayer');
  const btn = document.getElementById('btnPlayerMute');
  const sl = document.getElementById('playerVolSlider');
  v.muted = !v.muted;
  if (btn) btn.innerHTML = v.muted || v.volume === 0 ? ICON_VOL_MUTE : ICON_VOL_HIGH;
  if (sl) {
    const val = v.muted ? 0 : v.volume;
    sl.value = val;
    sl.style.setProperty('--vol', `${Math.round(val * 100)}%`);
  }
  resetControlsTimeout();
}

function handleVolumeInput(val) {
  const v = document.getElementById('mainVideoPlayer');
  const btn = document.getElementById('btnPlayerMute');
  const sl = document.getElementById('playerVolSlider');
  const num = parseFloat(val);
  v.volume = num;
  v.muted = num === 0;
  if (btn) btn.innerHTML = v.muted ? ICON_VOL_MUTE : ICON_VOL_HIGH;
  if (sl) sl.style.setProperty('--vol', `${Math.round(num * 100)}%`);
  resetControlsTimeout();
}

function togglePlayPause() {
  const video = document.getElementById('mainVideoPlayer');
  const btn = document.getElementById('playerCenterPlayBtn');
  if (video.paused) {
    video.play();
    btn.innerHTML = ICON_PAUSE_SVG;
  } else {
    video.pause();
    btn.innerHTML = ICON_PLAY_SVG;
  }
  resetControlsTimeout();
}

let remuxState = null;
let autoNextInterval = null;
let sleepTimerHandle = null;
let sleepTimerMode = 0; // 0 | 15 | 30 | 45 | 60 | 'end'
const SLEEP_MODES = [0, 15, 30, 45, 60, 'end'];

function getEffectiveCurrentTime() {
  const v = document.getElementById('mainVideoPlayer');
  const raw = v ? (v.currentTime || 0) : 0;
  return remuxState ? remuxState.offsetSec + raw : raw;
}

function getEffectiveDuration() {
  const v = document.getElementById('mainVideoPlayer');
  if (remuxState && remuxState.origDuration > 0) return remuxState.origDuration;
  return v && Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
}

function switchToAudioRemux(origUrl, startSec = 0, origDuration = 0, audioTrackIdx = 0) {
  if (!window.AndroidBridge?.getAudioRemuxUrl) return false;
  const safeStart = Math.max(0, Math.floor(Number(startSec) || 0));
  const safeAudio = Math.max(0, Math.floor(Number(audioTrackIdx) || 0));
  const remuxUrl = window.AndroidBridge.getAudioRemuxUrl(origUrl, safeStart, safeAudio);
  if (!remuxUrl) return false;
  const v = document.getElementById('mainVideoPlayer');
  remuxState = { origUrl, offsetSec: safeStart, origDuration: origDuration || 0, audioIdx: safeAudio };
  const subEl = document.getElementById('playerSubtitle');
  if (subEl) {
    const baseSub = activePlaybackMeta?.subTitle || 'کیفیت مستقیم';
    subEl.textContent = `${baseSub} • صدای استریو زنده (AAC #${safeAudio + 1})`;
  }
  v.src = remuxUrl;
  v.load();
  v.play().catch(() => {});
  return true;
}

function startAutoNextCountdown() {
  cancelAutoNextCountdown();
  const nextInfo = getNextEpisodeInfo();
  if (!nextInfo) return;
  const overlay = document.getElementById('autoNextOverlay');
  const titleEl = document.getElementById('autoNextTitle');
  const countEl = document.getElementById('autoNextCountdown');
  if (!overlay) return;
  if (titleEl) titleEl.textContent = `${currentDetailItem?.title || ''} — ${nextInfo.label}`;
  let sec = 5;
  if (countEl) countEl.textContent = window.Farsify ? Farsify.toFaDigits(sec) : String(sec);
  overlay.style.display = 'flex';
  showPlayerControls();
  autoNextInterval = setInterval(() => {
    sec -= 1;
    if (sec <= 0) {
      cancelAutoNextCountdown();
      playNextEpisode();
      return;
    }
    if (countEl) countEl.textContent = window.Farsify ? Farsify.toFaDigits(sec) : String(sec);
  }, 1000);
}

function cancelAutoNextCountdown() {
  if (autoNextInterval) {
    clearInterval(autoNextInterval);
    autoNextInterval = null;
  }
  const overlay = document.getElementById('autoNextOverlay');
  if (overlay) overlay.style.display = 'none';
}

function playNextEpisodeNow() {
  cancelAutoNextCountdown();
  playNextEpisode();
}

function clearSleepTimer() {
  if (sleepTimerHandle) {
    clearTimeout(sleepTimerHandle);
    sleepTimerHandle = null;
  }
  sleepTimerMode = 0;
  const btn = document.getElementById('btnPlayerSleep');
  const lbl = document.getElementById('btnSleepLabel');
  if (btn) btn.classList.remove('active');
  if (lbl) lbl.textContent = 'تایمر';
}

function cycleSleepTimer() {
  const idx = SLEEP_MODES.indexOf(sleepTimerMode);
  const next = SLEEP_MODES[(idx + 1) % SLEEP_MODES.length];
  clearSleepTimer();
  sleepTimerMode = next;
  const btn = document.getElementById('btnPlayerSleep');
  const lbl = document.getElementById('btnSleepLabel');
  if (next === 0) {
    if (window.Farsify) Farsify.toast('تایمر خواب خاموش شد', '', 'info', 1600);
    return;
  }
  if (btn) btn.classList.add('active');
  if (next === 'end') {
    if (lbl) lbl.textContent = 'پایان فیلم';
    if (window.Farsify) Farsify.toast('تایمر خواب: پایان ویدیو فعلی', '', 'info', 1800);
  } else {
    const faMin = window.Farsify ? Farsify.toFaDigits(next) : String(next);
    if (lbl) lbl.textContent = `${faMin} د`;
    sleepTimerHandle = setTimeout(() => {
      const v = document.getElementById('mainVideoPlayer');
      if (v && !v.paused) v.pause();
      clearSleepTimer();
      showPlayerControls();
      if (window.Farsify) Farsify.toast('تایمر خواب به پایان رسید', 'پخش متوقف شد', 'info', 3000);
    }, next * 60 * 1000);
    if (window.Farsify) Farsify.toast(`تایمر خواب روی ${faMin} دقیقه تنظیم شد`, '', 'info', 1800);
  }
  resetControlsTimeout();
}

function seekRelative(seconds) {
  const video = document.getElementById('mainVideoPlayer');
  const dur = getEffectiveDuration();
  const target = Math.max(0, Math.min(dur > 0 ? dur : Infinity, getEffectiveCurrentTime() + seconds));
  if (remuxState) {
    switchToAudioRemux(remuxState.origUrl, target, remuxState.origDuration, remuxState.audioIdx || 0);
  } else {
    video.currentTime = target;
  }
  resetControlsTimeout();
}

function handleTouchZone(zone, event) {
  if (isPlayerLocked) return;
  const now = Date.now();
  if (zone === 'right') {
    if (now - lastTapRight < 350) {
      seekRelative(10);
      showSeekRipple('right');
      lastTapRight = 0;
      return;
    }
    lastTapRight = now;
  } else if (zone === 'left') {
    if (now - lastTapLeft < 350) {
      seekRelative(-10);
      showSeekRipple('left');
      lastTapLeft = 0;
      return;
    }
    lastTapLeft = now;
  } else if (zone === 'center') {
    toggleControlsVisibility();
  }
}

function showSeekRipple(side) {
  const el = document.getElementById(side === 'right' ? 'seekRippleRight' : 'seekRippleLeft');
  el.style.display = 'flex';
  setTimeout(() => el.style.display = 'none', 700);
}

function hidePlayerControls() {
  const modal = document.getElementById('playerModal');
  const top = document.getElementById('playerTopBar');
  const center = document.getElementById('playerCenterControls');
  const btm = document.getElementById('playerBottomBar');
  if (modal) modal.classList.add('controls-hidden');
  top.style.opacity = '0';
  center.style.opacity = '0';
  btm.style.opacity = '0';
  top.style.pointerEvents = 'none';
  center.style.pointerEvents = 'none';
  btm.style.pointerEvents = 'none';
}

function toggleControlsVisibility() {
  if (isPlayerLocked) return;
  const top = document.getElementById('playerTopBar');
  const isVis = top.style.opacity !== '0';

  if (isVis) {
    hidePlayerControls();
  } else {
    showPlayerControls();
    resetControlsTimeout();
  }
}

function showPlayerControls() {
  if (isPlayerLocked) return;
  const modal = document.getElementById('playerModal');
  const top = document.getElementById('playerTopBar');
  const center = document.getElementById('playerCenterControls');
  const btm = document.getElementById('playerBottomBar');
  if (modal) modal.classList.remove('controls-hidden');
  top.style.opacity = '1';
  center.style.opacity = '1';
  btm.style.opacity = '1';
  top.style.pointerEvents = 'auto';
  center.style.pointerEvents = 'auto';
  btm.style.pointerEvents = 'auto';
}

function resetControlsTimeout() {
  clearTimeout(controlsTimeout);
  controlsTimeout = setTimeout(() => {
    const video = document.getElementById('mainVideoPlayer');
    if (!video.paused) {
      hidePlayerControls();
    }
  }, 3600);
}

// Show controls smoothly on desktop mouse move & hover scrub tooltip
(function bindDesktopPlayerPointer() {
  const modal = document.getElementById('playerModal');
  if (modal) {
    modal.addEventListener('mousemove', () => {
      if (!modal.classList.contains('active') || isPlayerLocked) return;
      showPlayerControls();
      resetControlsTimeout();
    }, { passive: true });
  }
  const wrap = document.getElementById('playerSliderWrap');
  const tip = document.getElementById('playerSeekTooltip');
  const v = document.getElementById('mainVideoPlayer');
  if (wrap && tip && v) {
    wrap.addEventListener('mousemove', (e) => {
      const rect = wrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const dur = v.duration || 0;
      tip.textContent = formatTime(ratio * dur);
      tip.style.left = `${ratio * 100}%`;
      wrap.classList.add('is-hovering');
    });
    wrap.addEventListener('mouseleave', () => wrap.classList.remove('is-hovering'));
  }
})();

function syncCssLandscapeViewport() {
  const modal = document.getElementById('playerModal');
  if (!modal) return;
  const vv = window.visualViewport;
  const w = Math.round(vv ? vv.width : window.innerWidth);
  const h = Math.round(vv ? vv.height : window.innerHeight);
  modal.style.setProperty('--cp-vw', w + 'px');
  modal.style.setProperty('--cp-vh', h + 'px');
}

window.addEventListener('resize', syncCssLandscapeViewport, { passive: true });
window.addEventListener('orientationchange', () => setTimeout(syncCssLandscapeViewport, 150), { passive: true });
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncCssLandscapeViewport, { passive: true });
}

function autoEnterMobileLandscape() {
  syncCssLandscapeViewport();
  const modal = document.getElementById('playerModal');
  if (!modal || window.AndroidBridge) return;
  // On iOS Safari, NEVER force CSS 90deg rotation automatically on open — use native
  // Safari fullscreen (video.webkitEnterFullscreen) or let user tap Rotate/Fullscreen cleanly!
  if (isIosDevice()) return;
  const isTouchMobile = window.innerWidth <= 920 && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  if (!isTouchMobile) return;
  try {
    const reqFs = modal.requestFullscreen || modal.webkitRequestFullscreen;
    if (typeof reqFs === 'function') {
      Promise.resolve(reqFs.call(modal)).then(() => {
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(() => {});
        }
      }).catch(() => {});
    }
  } catch (e) {}
}

function togglePlayerRotate() {
  syncCssLandscapeViewport();
  const modal = document.getElementById('playerModal');
  const btn = document.getElementById('btnPlayerRotate');
  if (!modal) return;
  if (window.AndroidBridge?.toggleFullscreen) {
    window.AndroidBridge.toggleFullscreen();
    return;
  }
  const willRotate = !modal.classList.contains('is-css-landscape');
  if (willRotate) {
    modal.classList.add('is-css-landscape');
    if (btn) btn.classList.add('is-rotated');
  } else {
    modal.classList.remove('is-css-landscape');
    if (btn) btn.classList.remove('is-rotated');
    try { screen.orientation?.unlock?.(); } catch (e) {}
  }
  resetControlsTimeout();
}

function toggleFullscreenMode() {
  syncCssLandscapeViewport();
  if (window.AndroidBridge?.toggleFullscreen) {
    window.AndroidBridge.toggleFullscreen();
    return;
  }
  const modal = document.getElementById('playerModal');
  const v = document.getElementById('mainVideoPlayer');

  // iOS Safari: native Apple AVPlayer fullscreen (true fullscreen + smooth auto-rotation + AirPlay)
  if (isIosDevice() && v && typeof v.webkitEnterFullscreen === 'function') {
    modal?.classList.remove('is-css-landscape');
    document.getElementById('btnPlayerRotate')?.classList.remove('is-rotated');
    try {
      if (v.webkitDisplayingFullscreen && typeof v.webkitExitFullscreen === 'function') {
        v.webkitExitFullscreen();
      } else {
        v.webkitEnterFullscreen();
      }
      return;
    } catch (e) {
      // If metadata isn't ready yet, rotate cleanly using pixel-exact visualViewport CSS
      togglePlayerRotate();
      return;
    }
  }

  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  if (fsEl) {
    try { screen.orientation?.unlock?.(); } catch (e) {}
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    modal?.classList.remove('is-css-landscape');
    document.getElementById('btnPlayerRotate')?.classList.remove('is-rotated');
    return;
  }
  const reqFs = modal?.requestFullscreen || modal?.webkitRequestFullscreen;
  if (typeof reqFs === 'function') {
    Promise.resolve(reqFs.call(modal)).then(() => {
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        screen.orientation.lock('landscape').catch(() => {});
      }
      modal.classList.remove('is-css-landscape');
    }).catch(() => {
      togglePlayerRotate();
    });
  } else {
    togglePlayerRotate();
  }
}

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    try { screen.orientation?.unlock?.(); } catch (e) {}
  }
});

function closePlayer() {
  clearTimeout(playerSlowTimer);
  clearTimeout(window._playerAudioCheckTimer);
  cancelAutoNextCountdown();
  clearSleepTimer();
  leaveWatchParty(true);
  const modal = document.getElementById('playerModal');
  modal.classList.remove('is-css-landscape');
  document.getElementById('btnPlayerRotate')?.classList.remove('is-rotated');
  try { screen.orientation?.unlock?.(); } catch (e) {}
  const video = document.getElementById('mainVideoPlayer');
  const errOverlay = document.getElementById('playerErrorOverlay');
  if (errOverlay) errOverlay.style.display = 'none';
  const curPos = getEffectiveCurrentTime();
  const curDur = getEffectiveDuration();
  if (curPos > 5) {
    saveProgress(curPos, curDur);
  }
  remuxState = null;
  if (window.AndroidBridge?.stopAudioRemux) {
    try { window.AndroidBridge.stopAudioRemux(); } catch (e) {}
  }
  video.onerror = null;
  video.pause();
  video.removeAttribute('src');
  video.load();
  modal.classList.remove('active', 'is-buffering', 'controls-hidden');
  document.body.classList.remove('player-active');
  closeSubModal();
  closeAudioModal();

  if (window.AndroidBridge?.setKeepScreenOn) {
    window.AndroidBridge.setKeepScreenOn(false);
  }
  if (window.AndroidBridge?.setOrientation) {
    window.AndroidBridge.setOrientation('portrait');
  }
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  }
  renderContinueShelf();
}

// Scrubber
const video = document.getElementById('mainVideoPlayer');
video.ontimeupdate = () => {
  const cur = getEffectiveCurrentTime();
  const dur = getEffectiveDuration();
  document.getElementById('playerCurrentTime').textContent = formatTime(cur);
  document.getElementById('playerDuration').textContent = formatTime(dur);
  const _sl = document.getElementById('playerSlider');
  const _pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
  _sl.value = _pct;
  _sl.style.setProperty('--p', _pct + '%');
  updateSubtitles(cur);
  if (cur > 5 && dur > 0 && Date.now() - lastProgressSaveTs > 10000) {
    lastProgressSaveTs = Date.now();
    saveProgress(cur, dur, activePlaybackMeta);
  }
};

function handleSliderInput(val) {
  const dur = getEffectiveDuration() || 1;
  const pct = parseFloat(val) || 0;
  const target = (pct / 100) * dur;
  const sl = document.getElementById('playerSlider');
  if (sl) sl.style.setProperty('--p', pct + '%');
  document.getElementById('playerCurrentTime').textContent = formatTime(target);
  if (!remuxState) {
    video.currentTime = target;
  }
}

function handleSliderChange(val) {
  const dur = getEffectiveDuration() || 1;
  const pct = parseFloat(val) || 0;
  const target = (pct / 100) * dur;
  if (remuxState) {
    switchToAudioRemux(remuxState.origUrl, target, remuxState.origDuration, remuxState.audioIdx || 0);
  }
  if (activeWatchParty && !wpApplyingRemote) {
    pushWatchPartyState(!video.paused, target);
  }
  resetControlsTimeout();
}

function formatTime(sec) {
  if (isNaN(sec)) return '00:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

// ----------------------------------------------------
// SUBTITLE PARSER & AUTO DOWNLOAD
// ----------------------------------------------------
function openSubModal() {
  document.getElementById('subModal').classList.add('active');
}

function closeSubModal() {
  document.getElementById('subModal').classList.remove('active');
}

async function loadSubFromUrl(url) {
  if (!url) return;
  try {
    let srtText = '';
    // 1. Try non-blocking native fetch with exact preserved newlines and charset handling
    if (window.AndroidBridge?.nativeRequestAsync || window.AndroidBridge?.nativeFetchAsync || window.AndroidBridge?.nativeFetch) {
      srtText = await callNativeHttp('GET', url, {}, '');
    }
    // 2. Fallback to standard web fetch
    if (!srtText || srtText.length < 20) {
      try {
        const res = await fetch(url);
        if (res.ok) srtText = await res.text();
      } catch (err) {}
    }
    if (srtText && srtText.length > 20) {
      parseSubtitles(srtText);
      if (window.Farsify) {
        Farsify.toast('زیرنویس فارسی با موفقیت بارگذاری شد', '', 'success', 2200);
      } else if (window.AndroidBridge?.toast) {
        window.AndroidBridge.toast('زیرنویس فارسی با موفقیت بارگذاری شد');
      }
    }
  } catch (e) {}
}

function handleSubtitleFile(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    parseSubtitles(e.target.result);
    closeSubModal();
    if (window.AndroidBridge?.toast) window.AndroidBridge.toast('زیرنویس از حافظه بارگذاری شد');
  };
  reader.readAsText(file);
}

function parseSubtitles(text) {
  parsedSubtitles = [];
  if (!text || text.length < 10) return;

  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split(/\n\s*\n+/);

  for (const block of blocks) {
    const lines = block.trim().split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length >= 2) {
      const timeIdx = lines.findIndex(l => l.includes('-->'));
      if (timeIdx !== -1) {
        const timeLine = lines[timeIdx];
        const textLines = lines.slice(timeIdx + 1);
        const parts = timeLine.split('-->');
        if (parts.length === 2) {
          const start = parseSubTime(parts[0].trim());
          const end = parseSubTime(parts[1].trim().split(' ')[0]);
          const content = textLines.join('<br>').replace(/<font[^>]*>/gi, '').replace(/<\/font>/gi, '').trim();
          if (start !== null && end !== null && content.length > 0) {
            parsedSubtitles.push({ start, end, text: content });
          }
        }
      }
    }
  }

  const subBox = document.getElementById('playerSubtitleBox');
  if (subBox) {
    subBox.style.display = parsedSubtitles.length > 0 ? 'block' : 'none';
  }
}

function parseSubTime(str) {
  try {
    const parts = str.replace(',', '.').split(':');
    if (parts.length === 3) {
      return parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2]);
    }
  } catch (e) {}
  return null;
}

function updateSubtitles(currentTime) {
  const box = document.getElementById('playerSubtitleBox');
  const textEl = document.getElementById('playerSubText');
  if (!box || !textEl) return;

  if (parsedSubtitles.length === 0) {
    box.style.display = 'none';
    textEl.innerHTML = '';
    return;
  }

  const adjusted = currentTime + subOffset;
  const current = parsedSubtitles.find(s => adjusted >= s.start && adjusted <= s.end);

  if (current && current.text) {
    textEl.innerHTML = current.text;
    box.style.display = 'block';
  } else {
    textEl.innerHTML = '';
    box.style.display = 'none';
  }
}

function adjustSubOffset(delta) {
  subOffset = Math.round((subOffset + delta) * 10) / 10;
  document.getElementById('subOffsetVal').textContent = `${subOffset > 0 ? '+' : ''}${subOffset.toFixed(1)}s`;
}

function resetSubOffset() {
  subOffset = 0;
  const el = document.getElementById('subOffsetVal');
  if (el) el.textContent = '0.0s';
  if (window.Farsify) Farsify.toast('تأخیر زیرنویس صفر شد', '', 'info', 1400);
}

function searchPersianSubtitles() {
  const q = (currentDetailItem?.en_title || currentDetailItem?.title || activePlaybackMeta?.title || '').trim();
  const cleanQ = q.replace(/\(.*?\)/g, '').trim();
  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(`دانلود زیرنویس فارسی ${cleanQ} site:subf2m.co OR site:opensubtitles.org OR site:subsource.net`)}`;
  window.open(searchUrl, '_blank');
}

function setSubSize(size) {
  const key = size === '15px' ? 'sm' : (size === '22px' || size === '23px' ? 'lg' : 'md');
  setSubtitleSizePref(key);
}

function disableSubtitles() {
  parsedSubtitles = [];
  document.getElementById('playerSubtitleBox').style.display = 'none';
  closeSubModal();
}

// ----------------------------------------------------
// DUAL AUDIO TRACKS (FFPROBE WINDOWS + QUALITY SWITCH) & VLC PLAY
// ----------------------------------------------------
let probedAudioTracksCache = { url: '', tracks: [] };

async function openAudioModal() {
  const modal = document.getElementById('audioModal');
  const list = document.getElementById('audioTrackList');
  modal.classList.add('active');

  const activeUrl = remuxState?.origUrl || lastPlayedArgs?.url || activePlaybackMeta?.url || '';
  const qualities = currentDetailItem?.qualities || [];

  const renderAudioContent = (embeddedTracks = []) => {
    const sections = [];
    if (embeddedTracks.length > 0) {
      const curIdx = remuxState ? (remuxState.audioIdx || 0) : 0;
      sections.push('<div class="audio-section-title">ترک‌های صوتی داخل فایل (دوبله / زبان اصلی)</div>');
      sections.push(embeddedTracks.map((t, idx) => {
        const isAct = idx === curIdx;
        const langMap = { fas: 'فارسی', per: 'فارسی', fa: 'فارسی', eng: 'انگلیسی', en: 'انگلیسی', jpn: 'ژاپنی', kor: 'کره‌ای', tur: 'ترکی', hin: 'هندی', und: 'نامشخص' };
        const langLabel = langMap[(t.lang || '').toLowerCase()] || t.lang || `صوت ${idx + 1}`;
        const chLabel = t.channels > 2 ? `${t.channels}CH` : 'استریو';
        const name = t.title ? `${t.title} (${langLabel})` : `ترک ${idx + 1} • ${langLabel}`;
        const sub = `${(t.codec || 'AUDIO').toUpperCase()} • ${chLabel}`;
        return `
          <div class="audio-track-item ${isAct ? 'active' : ''}" onclick="switchRemuxAudioTrack(${idx}, '${escapeHtmlAttr(name)}')">
            <div>
              <div class="audio-track-name">${escapeHtmlAttr(name)}</div>
              <div class="audio-track-sub">${escapeHtmlAttr(sub)}</div>
            </div>
            <div class="audio-track-check">${isAct ? '✓' : ''}</div>
          </div>
        `;
      }).join(''));
    }

    if (qualities.length > 0) {
      sections.push('<div class="audio-section-title">تغییر کیفیت / لینک پخش</div>');
      sections.push(qualities.map((q) => {
        const isCur = q.url === activeUrl;
        return `
          <div class="audio-track-item ${isCur ? 'active' : ''}" onclick="switchAudioSource('${escapeHtmlAttr(q.url)}', '${escapeHtmlAttr(q.quality)}')">
            <div>
              <div class="audio-track-name">${escapeHtmlAttr(q.quality)}</div>
              <div class="audio-track-sub">${escapeHtmlAttr(q.size || 'کیفیت مستقیم')}</div>
            </div>
            <div class="audio-track-check">${isCur ? '✓' : ''}</div>
          </div>
        `;
      }).join(''));
    }

    list.innerHTML = sections.length
      ? sections.join('')
      : '<div style="padding:16px; text-align:center; color:var(--text-muted);">تراک صوتی جداگانه‌ای برای این فایل یافت نشد.</div>';
  };

  // On Windows desktop, probe embedded MKV/MP4 audio tracks via ffprobe so users can switch dub/original audio!
  if (activeUrl && typeof window.AndroidBridge?.probeAudioTracks === 'function') {
    if (probedAudioTracksCache.url === activeUrl) {
      renderAudioContent(probedAudioTracksCache.tracks);
      return;
    }
    list.innerHTML = '<div style="padding:16px; text-align:center; color:var(--text-sub);">در حال خواندن ترک‌های صوتی فایل (دوبله / زبان اصلی)...</div>';
    try {
      const tracks = await window.AndroidBridge.probeAudioTracks(activeUrl);
      probedAudioTracksCache = { url: activeUrl, tracks: Array.isArray(tracks) ? tracks : [] };
      renderAudioContent(probedAudioTracksCache.tracks);
      return;
    } catch (e) {}
  }

  renderAudioContent([]);
}

function switchRemuxAudioTrack(trackIdx, label) {
  const origUrl = remuxState?.origUrl || lastPlayedArgs?.url || activePlaybackMeta?.url || '';
  if (!origUrl) return;
  const curPos = getEffectiveCurrentTime();
  const curDur = getEffectiveDuration();
  if (switchToAudioRemux(origUrl, curPos, curDur, trackIdx)) {
    if (window.Farsify) Farsify.toast(`صوت تغییر کرد: ${label}`, '', 'success', 2000);
  }
  closeAudioModal();
}

function closeAudioModal() {
  document.getElementById('audioModal').classList.remove('active');
}

function switchAudioSource(url, label) {
  const video = document.getElementById('mainVideoPlayer');
  const curTime = getEffectiveCurrentTime();
  remuxState = null;
  if (window.AndroidBridge?.stopAudioRemux) {
    try { window.AndroidBridge.stopAudioRemux(); } catch (e) {}
  }
  video.src = url;
  video.currentTime = curTime;
  video.play().catch(() => {});
  if (activePlaybackMeta) activePlaybackMeta.url = url;
  if (lastPlayedArgs) lastPlayedArgs.url = url;
  syncPlayerVlcLinks(url, activePlaybackMeta?.subtitleUrl || '');
  document.getElementById('playerSubtitle').textContent = label;
  closeAudioModal();
}

function togglePlayerSpeed() {
  currentSpeedIndex = (currentSpeedIndex + 1) % SPEEDS.length;
  const spd = SPEEDS[currentSpeedIndex];
  video.playbackRate = spd;
  const lbl = document.getElementById('btnSpeedLabel');
  if (lbl) lbl.textContent = `${spd}x`;
  else document.getElementById('btnSpeed').textContent = `${spd}x`;
  if (window.Farsify) Farsify.toast(`سرعت پخش: ${spd}x`, '', 'info', 1400);
  resetControlsTimeout();
}

function playCurrentInVlc() {
  const { url, title, sub } = getActivePlaybackInfo();
  if (!url) return;
  playExternalWithUrl(url, title, sub);
}

function playExternal() {
  const qualities = currentDetailItem?.qualities || [];
  if (qualities.length > 0) {
    const q = qualities[0];
    playExternalWithUrl(q.url, currentDetailItem.title, q.subtitle_url || '');
  }
}

function downloadCurrent() {
  const qualities = currentDetailItem?.qualities || [];
  if (qualities.length > 0) {
    startDownload(qualities[0].url, currentDetailItem.title);
  }
}

function startDownload(url, title) {
  if (window.AndroidBridge?.downloadMovie) {
    const filename = `${title.replace(/[^a-zA-Z0-9؀-ۿ]/g, '_')}.mp4`;
    window.AndroidBridge.downloadMovie(url, filename, title);
  } else {
    window.open(url, '_blank');
  }
}

function shareCurrent() {
  if (window.AndroidBridge?.shareMovie && currentDetailItem) {
    window.AndroidBridge.shareMovie(currentDetailItem.title, `تماشای ${currentDetailItem.title} در سینما پلاس`);
  }
}

// ----------------------------------------------------
// WATCHLIST & HISTORY (v2.16.5 — Android ExoPlayer + HTML5 Sync)
// ----------------------------------------------------
function getWatchHistory() {
  try {
    const arr = JSON.parse(localStorage.getItem('cp_history') || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function saveProgress(curTime, duration, meta = null) {
  const m = meta || activePlaybackMeta || (currentDetailItem ? {
    id: currentDetailItem.id,
    title: document.getElementById('playerTitle')?.textContent || currentDetailItem.title,
    source: currentDetailItem.source,
    type: currentDetailItem.type,
    poster: currentDetailItem.poster,
    url: document.getElementById('mainVideoPlayer')?.src || lastPlayedArgs?.url || '',
    subTitle: lastPlayedArgs?.subTitle || '',
    subtitleUrl: lastPlayedArgs?.subtitleUrl || ''
  } : null);
  if (!m || !m.url) return;

  const safeCur = Number.isFinite(Number(curTime)) && Number(curTime) > 0 ? Math.floor(Number(curTime)) : 0;
  const safeDur = Number.isFinite(Number(duration)) && Number(duration) > 0 ? Math.floor(Number(duration)) : 0;

  const history = getWatchHistory();
  const prev = history.find(h => h.url === m.url || (m.id && m.source && String(h.id) === String(m.id) && h.source === m.source));

  const item = {
    id: m.id || prev?.id || m.url,
    title: m.title || prev?.title || 'سینما پلاس',
    source: m.source || prev?.source || '',
    type: m.type || prev?.type || 'movie',
    poster: m.poster || prev?.poster || '',
    url: m.url,
    subTitle: m.subTitle || prev?.subTitle || '',
    subtitleUrl: m.subtitleUrl || prev?.subtitleUrl || '',
    currentTime: safeCur,
    duration: safeDur || (prev && prev.url === m.url ? (prev.duration || 0) : 0),
    date: Date.now()
  };

  const filtered = history.filter(h => {
    if (h.url === item.url) return false;
    if (item.id && item.source && String(h.id) === String(item.id) && h.source === item.source) return false;
    return true;
  });
  filtered.unshift(item);
  try {
    localStorage.setItem('cp_history', JSON.stringify(filtered.slice(0, 30)));
  } catch (e) {}

  renderContinueShelf();
  const histView = document.getElementById('viewHistory');
  if (histView && histView.classList.contains('active')) {
    renderHistoryTab();
  }
  renderWatchStats();
  scheduleCloudSyncPush();
}

// Callback invoked by Android MainActivity.onResume() after returning from PlayerActivity
window.__cpOnNativePlaybackProgress = (url, posSec, durSec) => {
  if (!url) return;
  const history = getWatchHistory();
  const match = (activePlaybackMeta && activePlaybackMeta.url === url)
    ? activePlaybackMeta
    : history.find(h => h.url === url);
  if (match) {
    saveProgress(posSec, durSec, match);
  }
};

function resumeHistoryItem(idx) {
  const history = getWatchHistory();
  const it = history[idx];
  if (!it || !it.url) return;
  const dur = Number(it.duration) || 0;
  const cur = Number(it.currentTime) || 0;
  // If already finished (> 95%), restart from beginning cleanly
  const startAt = (dur > 30 && cur >= dur * 0.95) ? 0 : cur;
  playVideo(it.url, it.title, startAt, it.subTitle || '', it.subtitleUrl || '', false, it);
}

function removeHistoryItem(idx, ev) {
  if (ev) {
    ev.stopPropagation();
    ev.preventDefault();
  }
  const history = getWatchHistory();
  if (idx < 0 || idx >= history.length) return;
  history.splice(idx, 1);
  try {
    localStorage.setItem('cp_history', JSON.stringify(history));
  } catch (e) {}
  renderContinueShelf();
  renderHistoryTab();
}

function renderContinueShelf() {
  const history = getWatchHistory();
  const shelf = document.getElementById('continueShelf');
  const scroll = document.getElementById('continueShelfScroll');
  if (!shelf || !scroll) return;

  if (history.length === 0) {
    shelf.style.display = 'none';
    return;
  }

  shelf.style.display = 'block';
  scroll.innerHTML = history.slice(0, 8).map((it, idx) => {
    const dur = Number(it.duration) || 0;
    const cur = Number(it.currentTime) || 0;
    const percent = dur > 0 ? Math.min(100, Math.round((cur / dur) * 100)) : 0;
    const faPercent = window.Farsify ? Farsify.toFaDigits(percent) : percent;
    const subLabel = dur > 0
      ? (percent >= 95 ? 'تماشا شده • پخش مجدد' : `${faPercent}٪ • ${formatTime(cur)}`)
      : (cur > 5 ? `ادامه از ${formatTime(cur)}` : 'آماده ادامه تماشا');
    const safeTitle = escapeHtmlAttr(it.title || 'سینما پلاس');
    const safePoster = escapeHtmlAttr(it.poster || '');
    return `
      <div class="shelf-card" onclick="resumeHistoryItem(${idx})">
        <div class="shelf-thumb-wrap">
          <img class="shelf-thumb" src="${safePoster}" alt="${safeTitle}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 150%22><rect fill=%22%230E121D%22 width=%22100%22 height=%22150%22/><text x=%2250%22 y=%2275%22 fill=%22%23F5B301%22 text-anchor=%22middle%22 font-size=%2211%22>سینما پلاس</text></svg>'" />
          <button type="button" class="shelf-remove-btn" onclick="removeHistoryItem(${idx}, event)" aria-label="حذف از ادامه تماشا">×</button>
          <div class="shelf-play-overlay">
            <div class="shelf-play-icon"><svg class="icon-svg" viewBox="0 0 24 24"><polygon points="7 4 20 12 7 20" fill="currentColor" stroke="none"/></svg></div>
          </div>
          <div class="shelf-progress-bar">
            <div class="shelf-progress-fill" style="width: ${dur > 0 ? percent : (cur > 5 ? 18 : 6)}%;"></div>
          </div>
        </div>
        <div class="shelf-info">
          <div class="shelf-card-title">${safeTitle}</div>
          <div class="shelf-card-sub">${subLabel}</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderHistoryTab() {
  const history = getWatchHistory();
  const list = document.getElementById('historyList');
  if (!list) return;

  if (history.length === 0) {
    list.innerHTML = `
      <div class="empty-state-card">
        <div class="empty-state-icon"><svg class="icon-svg" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg></div>
        <div class="empty-state-title">سابقه‌ای ثبت نشده است</div>
        <div class="empty-state-sub">فیلم‌ها و قسمت‌هایی که تماشا می‌کنید برای ادامه سریع اینجا ذخیره می‌شوند.</div>
        <button class="empty-state-cta" onclick="switchNav('home')">مرور فیلم‌ها</button>
      </div>
    `;
    return;
  }

  list.innerHTML = history.map((it, idx) => {
    const dur = Number(it.duration) || 0;
    const cur = Number(it.currentTime) || 0;
    const percent = dur > 0 ? Math.min(100, Math.round((cur / dur) * 100)) : 0;
    const faPercent = window.Farsify ? Farsify.toFaDigits(percent) : percent;
    const metaText = dur > 0
      ? `${faPercent}٪ • ${formatTime(cur)} از ${formatTime(dur)}`
      : (cur > 5 ? `ادامه از ${formatTime(cur)}` : 'پخش‌شده در پلیر');
    const safeTitle = escapeHtmlAttr(it.title || 'سینما پلاس');
    const safePoster = escapeHtmlAttr(it.poster || '');
    return `
      <div class="history-item">
        <img class="history-thumb" src="${safePoster}" alt="${safeTitle}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 150%22><rect fill=%22%230E121D%22 width=%22100%22 height=%22150%22/><text x=%2250%22 y=%2275%22 fill=%22%23F5B301%22 text-anchor=%22middle%22 font-size=%2211%22>سینما پلاس</text></svg>'" />
        <div class="history-info">
          <div class="history-title">${safeTitle}</div>
          <div class="history-meta">${metaText}</div>
          <div class="history-bar"><div class="history-bar-fill" style="width:${dur > 0 ? percent : (cur > 5 ? 18 : 6)}%"></div></div>
        </div>
        <div class="history-actions">
          <button class="history-play-btn" onclick="resumeHistoryItem(${idx})">ادامه پخش</button>
          <button class="history-del-btn" onclick="removeHistoryItem(${idx}, event)" aria-label="حذف">×</button>
        </div>
      </div>
    `;
  }).join('');
}

async function clearWatchHistory() {
  const ok = window.Farsify
    ? await Farsify.confirm({
        title: 'پاک‌سازی تاریخچه تماشا',
        body: 'تمام سوابق پخش و ادامه تماشای شما حذف خواهد شد. آیا مطمئن هستید؟',
        confirmText: 'پاک‌سازی',
        danger: true
      })
    : confirm('آیا از پاک‌سازی تمام تاریخچه تماشا اطمینان دارید؟');
  if (ok) {
    localStorage.removeItem('cp_history');
    renderHistoryTab();
    renderContinueShelf();
    if (window.Farsify) Farsify.toast('تاریخچه تماشا پاک شد', '', 'success');
  }
}

function updateHeaderWatchlistDot() {
  const dot = document.getElementById('headerWatchlistDot');
  if (!dot) return;
  const wl = JSON.parse(localStorage.getItem('cp_watchlist') || '[]');
  dot.style.display = wl.length > 0 ? 'block' : 'none';
}

function syncWatchlistButtons(itemId) {
  const wl = JSON.parse(localStorage.getItem('cp_watchlist') || '[]');
  const saved = wl.some(w => String(w.id) === String(itemId));
  ['btnWatchlist', 'btnSeriesWatchlist'].forEach(btnId => {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.classList.toggle('is-saved', saved);
    btn.innerHTML = `
      <svg class="icon-svg" viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
      <span>${saved ? 'نشان‌شده' : 'نشان کردن'}</span>
    `;
  });
}

function toggleWatchlist() {
  if (!currentDetailItem) return;
  const wl = JSON.parse(localStorage.getItem('cp_watchlist') || '[]');
  const exists = wl.some(w => String(w.id) === String(currentDetailItem.id));

  if (exists) {
    const filtered = wl.filter(w => String(w.id) !== String(currentDetailItem.id));
    localStorage.setItem('cp_watchlist', JSON.stringify(filtered));
    if (window.Farsify) Farsify.toast('از نشان‌شده‌ها حذف شد', currentDetailItem.title, 'info');
  } else {
    wl.unshift({
      id: currentDetailItem.id,
      title: currentDetailItem.title,
      poster_url: currentDetailItem.poster,
      source: currentDetailItem.source,
      type: currentDetailItem.type || (currentDetailItem.seasons?.length ? 'series' : 'movie'),
      imdb_rating: currentDetailItem.imdb || 'HD',
      year: currentDetailItem.year || ''
    });
    localStorage.setItem('cp_watchlist', JSON.stringify(wl));
    if (window.Farsify) Farsify.toast('به نشان‌شده‌ها اضافه شد', currentDetailItem.title, 'success');
  }

  syncWatchlistButtons(currentDetailItem.id);
  updateHeaderWatchlistDot();
  scheduleCloudSyncPush();
  if (window.Farsify) {
    Farsify.animateSaveButton(document.getElementById('btnWatchlist'));
    Farsify.animateSaveButton(document.getElementById('btnSeriesWatchlist'));
  }
}

function renderWatchlist() {
  const wl = JSON.parse(localStorage.getItem('cp_watchlist') || '[]');
  document.getElementById('watchlistCount').textContent = `${window.Farsify ? Farsify.toFaDigits(wl.length) : wl.length} مورد`;
  const grid = document.getElementById('watchlistGrid');
  if (wl.length === 0) {
    grid.innerHTML = `
      <div class="empty-state-card">
        <div class="empty-state-icon"><svg class="icon-svg" viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg></div>
        <div class="empty-state-title">لیست نشان‌شده‌ها خالی است</div>
        <div class="empty-state-sub">آثار موردعلاقه‌تان را نشان کنید تا همیشه به صورت آفلاین در دسترس باشند.</div>
        <button class="empty-state-cta" onclick="switchNav('home')">کشف آثار جدید</button>
      </div>
    `;
    return;
  }
  renderMovieGrid(wl, grid);
}

async function clearAllAppData() {
  const ok = window.Farsify
    ? await Farsify.confirm({
        title: 'پاک‌سازی کامل کش و داده‌ها',
        body: 'کش فیدها، تنظیمات محلی و داده‌های موقت حذف شده و برنامه مجدداً بارگذاری می‌شود.',
        confirmText: 'پاک‌سازی کامل',
        danger: true
      })
    : confirm('آیا مایل به حذف کامل کش و داده‌ها هستید؟');
  if (ok) {
    localStorage.clear();
    location.reload();
  }
}

// Android Back
window.handleAndroidBack = function() {
  const confirmEl = document.getElementById('farsifyConfirmModal');
  if (confirmEl && confirmEl.classList.contains('active')) {
    Farsify.closeConfirm(false);
    return true;
  }
  if (document.getElementById('playerModal').classList.contains('active')) {
    closePlayer();
    return true;
  }
  if (document.getElementById('detailsSheet').classList.contains('active')) {
    closeDetails();
    return true;
  }
  return false;
};

// Start
window.addEventListener('DOMContentLoaded', () => {
  // Restore player preference silently into UI
  const savedPlayer = getPrefPlayer();
  const sel = document.getElementById('prefPlayerMode');
  if (sel) sel.value = savedPlayer;
  const seg = document.getElementById('playerModeSegment');
  if (seg) {
    seg.querySelectorAll('.rs-item').forEach(btn => {
      const isMatch = btn.dataset.mode === savedPlayer;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-checked', String(isMatch));
    });
  }

  // Apply cached panel config FIRST so disabled hubs (e.g. almas=false) never flash on launch
  let initialSwitched = false;
  try {
    const cachedCfg = JSON.parse(localStorage.getItem('cp_panel_cfg') || 'null');
    if (cachedCfg) {
      const prevHub = currentHub;
      applyPanelConfig(cachedCfg);
      initialSwitched = currentHub !== prevHub;
    }
  } catch (e) {}

  updateHeaderWatchlistDot();
  initAppTheme();
  initDailyPickSwitch();
  applySubtitlePrefs();
  initCloudSyncUI();
  renderWatchStats();
  initPinLock();
  initPwaOfflineBadge();
  if (!initialSwitched) {
    if (window.Farsify) Farsify.setActiveHubTheme(currentHub);
    updateHubHeaderInfo();
    renderGenreChips();
    loadHubFeed(true);
  }
  renderContinueShelf();
  panelPing('launch');
  loadPanelConfig();
  if (getCloudSyncCode()) {
    cloudSyncNow(true).catch(() => {});
  }
});

// Android TV / Keyboard D-Pad Enter support on focused cards
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && document.activeElement && document.activeElement.classList.contains('movie-card')) {
    e.preventDefault();
    document.activeElement.click();
  }
});

// ----------------------------------------------------
// v2.17.0 — THEME, DAILY PICK, SORT, SUBTITLE PREFS & BACKUP
// ----------------------------------------------------
const ICON_SUN_SVG = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
const ICON_MOON_SVG = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';

function setAppTheme(mode, silent = false) {
  const m = mode === 'light' ? 'light' : 'dark';
  localStorage.setItem('cp_theme', m);
  document.documentElement.dataset.theme = m;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', m === 'light' ? '#F3F6FB' : '#05070D');
  const icon = document.getElementById('themeToggleIcon');
  if (icon) icon.innerHTML = m === 'light' ? ICON_MOON_SVG : ICON_SUN_SVG;
  const seg = document.getElementById('themeModeSegment');
  if (seg) {
    seg.querySelectorAll('.rs-item').forEach(btn => {
      const match = btn.dataset.themeVal === m;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-checked', String(match));
    });
    if (window.Farsify) Farsify.updateRubberSegment(seg, silent);
  }
  if (window.AndroidBridge?.setThemeMode) {
    try { window.AndroidBridge.setThemeMode(m === 'light'); } catch (e) {}
  }
  if (!silent && window.Farsify) {
    Farsify.toast(m === 'light' ? 'حالت روز فعال شد' : 'حالت شب سینمایی فعال شد', '', 'info', 1600);
  }
}

function toggleAppTheme() {
  const cur = document.documentElement.dataset.theme || localStorage.getItem('cp_theme') || 'dark';
  setAppTheme(cur === 'light' ? 'dark' : 'light', false);
}

function initAppTheme() {
  setAppTheme(localStorage.getItem('cp_theme') || 'dark', true);
}

// Daily Pick & Random Shuffle
function isDailyPickEnabled() {
  return localStorage.getItem('cp_pref_daily_pick') !== 'false';
}

function initDailyPickSwitch() {
  const btn = document.getElementById('switchDailyPick');
  if (!btn) return;
  const on = isDailyPickEnabled();
  btn.setAttribute('aria-checked', on ? 'true' : 'false');
  if (on) btn.setAttribute('data-on', '');
  else btn.removeAttribute('data-on');
}

function toggleDailyPickPref() {
  const next = !isDailyPickEnabled();
  localStorage.setItem('cp_pref_daily_pick', String(next));
  initDailyPickSwitch();
  const card = document.getElementById('dailyPickCard');
  if (card) {
    if (!next) card.style.display = 'none';
    else renderDailyPick(currentItems, false);
  }
  if (window.Farsify) {
    Farsify.toast(next ? 'کارت «پیشنهاد امروز» فعال شد' : 'کارت «پیشنهاد امروز» مخفی شد', '', 'info', 1800);
  }
}

function getDailyPickPool(items) {
  const list = Array.isArray(items) ? items.filter(it => it && it.title && it.poster_url) : [];
  if (!list.length) return [];
  const high = list.filter(it => {
    const score = parseFloat(String(it.imdb_rating || '').replace(',', '.'));
    return Number.isFinite(score) && score >= 6.8;
  });
  return high.length >= 3 ? high : list;
}

function renderDailyPick(items, forceRandom = false) {
  const card = document.getElementById('dailyPickCard');
  if (!card) return;
  if (!isDailyPickEnabled()) {
    card.style.display = 'none';
    return;
  }
  const pool = getDailyPickPool(items);
  if (!pool.length) {
    card.style.display = 'none';
    return;
  }

  let chosen = null;
  if (forceRandom && pool.length > 1) {
    const others = pool.filter(it => !currentDailyPickItem || String(it.id) !== String(currentDailyPickItem.id));
    chosen = others[Math.floor(Math.random() * others.length)] || pool[0];
  } else {
    // Deterministic daily seed (YYYY-MM-DD + hub) so today's pick stays stable all day
    const day = new Date().toISOString().slice(0, 10) + ':' + currentHub;
    let hash = 0;
    for (let i = 0; i < day.length; i++) hash = ((hash << 5) - hash + day.charCodeAt(i)) | 0;
    chosen = pool[Math.abs(hash) % pool.length];
  }

  currentDailyPickItem = chosen;
  const posterEl = document.getElementById('dailyPickPoster');
  const titleEl = document.getElementById('dailyPickTitle');
  const metaEl = document.getElementById('dailyPickMeta');
  if (posterEl) {
    posterEl.src = chosen.poster_url;
    posterEl.onerror = () => handleImageFallback(posterEl, chosen.source);
  }
  if (titleEl) titleEl.textContent = chosen.title;
  if (metaEl) {
    const parts = [];
    if (chosen.imdb_rating && chosen.imdb_rating !== 'HD') parts.push(`★ ${chosen.imdb_rating}`);
    if (chosen.year) parts.push(String(chosen.year).slice(0, 4));
    parts.push(chosen.type === 'series' || chosen.type === 'tvseries' ? 'سریال' : 'فیلم');
    metaEl.textContent = parts.join(' • ');
  }
  card.style.display = 'flex';
}

function shuffleDailyPick() {
  renderDailyPick(currentItems, true);
  if (window.Farsify && currentDailyPickItem) {
    Farsify.haptic();
    Farsify.toast('پیشنهاد شانسی جدید', currentDailyPickItem.title, 'info', 1600);
  }
}

function openDailyPick() {
  if (!currentDailyPickItem) return;
  openDetails(currentDailyPickItem.id, currentDailyPickItem.source, currentDailyPickItem.type);
}

// Instant Client-Side Sort & Type Filter (0ms)
function setFeedSort(mode) {
  currentFeedSort = mode || 'default';
  document.querySelectorAll('#feedSortBar .sort-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.sort === currentFeedSort);
  });
  renderCurrentHubGrid();
}

function getSortedFeedItems(items) {
  const list = Array.isArray(items) ? [...items] : [];
  if (currentFeedSort === 'imdb') {
    list.sort((a, b) => (parseFloat(b.imdb_rating) || 0) - (parseFloat(a.imdb_rating) || 0));
  } else if (currentFeedSort === 'year') {
    list.sort((a, b) => (parseInt(String(b.year || '0').slice(0, 4), 10) || 0) - (parseInt(String(a.year || '0').slice(0, 4), 10) || 0));
  } else if (currentFeedSort === 'movie') {
    return list.filter(it => it.type !== 'series' && it.type !== 'tvseries');
  } else if (currentFeedSort === 'series') {
    return list.filter(it => it.type === 'series' || it.type === 'tvseries');
  }
  return list;
}

function renderCurrentHubGrid() {
  const grid = document.getElementById('movieGrid');
  if (!grid) return;
  const viewItems = getSortedFeedItems(currentItems);
  renderMovieGrid(viewItems, grid);
  const badge = document.getElementById('hubCountBadge');
  if (badge) {
    badge.textContent = `${window.Farsify ? Farsify.toFaDigits(viewItems.length) : viewItems.length} عنوان`;
  }
}

// Subtitle Size & Color Preferences (HTML5 + Android ExoPlayer)
const SUB_SIZE_PX = { sm: '15px', md: '18px', lg: '23px' };

function applySubtitlePrefs() {
  const size = localStorage.getItem('cp_sub_size') || 'md';
  const color = localStorage.getItem('cp_sub_color') || '#FFFFFF';
  const subEl = document.getElementById('playerSubText');
  if (subEl) {
    subEl.style.fontSize = SUB_SIZE_PX[size] || '18px';
    subEl.style.color = color;
  }
  document.querySelectorAll('[data-sub-size]').forEach(el => {
    el.classList.toggle('active', el.dataset.subSize === size);
  });
  document.querySelectorAll('[data-sub-color]').forEach(el => {
    el.classList.toggle('active', (el.dataset.subColor || '').toUpperCase() === color.toUpperCase());
  });
  if (window.AndroidBridge?.setSubtitlePrefs) {
    try { window.AndroidBridge.setSubtitlePrefs(size, color); } catch (e) {}
  }
}

function setSubtitleSizePref(sizeKey) {
  const s = ['sm', 'md', 'lg'].includes(sizeKey) ? sizeKey : 'md';
  localStorage.setItem('cp_sub_size', s);
  applySubtitlePrefs();
  if (window.Farsify) Farsify.toast('اندازه زیرنویس ذخیره شد', '', 'success', 1500);
}

function setSubtitleColorPref(hexColor) {
  const c = /^#[0-9A-Fa-f]{6}$/.test(hexColor) ? hexColor.toUpperCase() : '#FFFFFF';
  localStorage.setItem('cp_sub_color', c);
  applySubtitlePrefs();
  if (window.Farsify) Farsify.toast('رنگ زیرنویس ذخیره شد', '', 'success', 1500);
}

// Backup & Restore Watchlist + History + Preferences
function exportAppBackup() {
  const payload = {
    app: 'CinemaPlus',
    version: '2.17.0',
    exportedAt: new Date().toISOString(),
    watchlist: JSON.parse(localStorage.getItem('cp_watchlist') || '[]'),
    history: getWatchHistory(),
    prefs: {
      theme: localStorage.getItem('cp_theme') || 'dark',
      player: getPrefPlayer(),
      dailyPick: isDailyPickEnabled(),
      subSize: localStorage.getItem('cp_sub_size') || 'md',
      subColor: localStorage.getItem('cp_sub_color') || '#FFFFFF',
      haptics: localStorage.getItem('cp_pref_haptics') !== 'false',
      motion: localStorage.getItem('cp_pref_motion') !== 'false'
    }
  };
  const jsonStr = JSON.stringify(payload, null, 2);
  const filename = `cinemaplus-backup-${new Date().toISOString().slice(0, 10)}.json`;

  if (window.AndroidBridge?.saveBackupFile) {
    const ok = window.AndroidBridge.saveBackupFile(filename, jsonStr);
    if (window.Farsify) {
      Farsify.toast(ok ? 'بکاپ در پوشه Downloads ذخیره شد' : 'خطا در ذخیره بکاپ', filename, ok ? 'success' : 'error', 2800);
    }
    return;
  }

  try {
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
    if (window.Farsify) Farsify.toast('فایل بکاپ دانلود شد', filename, 'success', 2400);
  } catch (e) {
    if (window.Farsify) Farsify.toast('خطا در ساخت فایل بکاپ', '', 'error');
  }
}

function importAppBackup(inputEl) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result || '{}'));
      if (!data || data.app !== 'CinemaPlus') {
        if (window.Farsify) Farsify.toast('فایل بکاپ نامعتبر است', '', 'error');
        return;
      }
      if (Array.isArray(data.watchlist)) {
        localStorage.setItem('cp_watchlist', JSON.stringify(data.watchlist.slice(0, 200)));
      }
      if (Array.isArray(data.history)) {
        localStorage.setItem('cp_history', JSON.stringify(data.history.slice(0, 50)));
      }
      if (data.prefs && typeof data.prefs === 'object') {
        if (data.prefs.theme) setAppTheme(data.prefs.theme, true);
        if (data.prefs.player) savePrefPlayer(data.prefs.player);
        if (typeof data.prefs.dailyPick === 'boolean') {
          localStorage.setItem('cp_pref_daily_pick', String(data.prefs.dailyPick));
          initDailyPickSwitch();
        }
        if (data.prefs.subSize) localStorage.setItem('cp_sub_size', data.prefs.subSize);
        if (data.prefs.subColor) localStorage.setItem('cp_sub_color', data.prefs.subColor);
        applySubtitlePrefs();
      }
      updateHeaderWatchlistDot();
      renderContinueShelf();
      renderHistoryTab();
      renderWatchlist();
      renderDailyPick(currentItems, false);
      if (window.Farsify) {
        const wLen = Array.isArray(data.watchlist) ? data.watchlist.length : 0;
        const hLen = Array.isArray(data.history) ? data.history.length : 0;
        Farsify.toast('بکاپ با موفقیت بازیابی شد', `${Farsify.toFaDigits(wLen)} نشان‌شده و ${Farsify.toFaDigits(hLen)} سابقه`, 'success', 3000);
      }
    } catch (e) {
      if (window.Farsify) Farsify.toast('خطا در خواندن فایل بکاپ', '', 'error');
    } finally {
      inputEl.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}


// ----------------------------------------------------
// CLOUD SYNC (Android <-> Windows via panel.netvds.ir KV)
// ----------------------------------------------------
let cloudSyncPushTimer = null;

function getCloudSyncCode() {
  return (localStorage.getItem('cp_sync_code') || '').trim().toUpperCase();
}

function buildLocalSyncPayload() {
  return {
    watchlist: JSON.parse(localStorage.getItem('cp_watchlist') || '[]').slice(0, 200),
    history: getWatchHistory().slice(0, 50),
    prefs: {
      theme: localStorage.getItem('cp_theme') || 'dark',
      player: getPrefPlayer(),
      dailyPick: isDailyPickEnabled(),
      subSize: localStorage.getItem('cp_sub_size') || 'md',
      subColor: localStorage.getItem('cp_sub_color') || '#FFFFFF'
    }
  };
}

function mergeCloudSyncData(remote) {
  if (!remote || typeof remote !== 'object') return;
  // Union watchlist (preserve local + remote, deduplicate by id+source)
  const localWl = JSON.parse(localStorage.getItem('cp_watchlist') || '[]');
  const remoteWl = Array.isArray(remote.watchlist) ? remote.watchlist : [];
  const wlMap = new Map();
  [...remoteWl, ...localWl].forEach(it => {
    if (!it || !it.id) return;
    wlMap.set(`${it.source || ''}:${it.id}`, it);
  });
  localStorage.setItem('cp_watchlist', JSON.stringify(Array.from(wlMap.values()).slice(0, 200)));

  // Merge history keeping freshest timestamp per item
  const localHist = getWatchHistory();
  const remoteHist = Array.isArray(remote.history) ? remote.history : [];
  const histMap = new Map();
  [...remoteHist, ...localHist].forEach(h => {
    if (!h || (!h.url && !h.id)) return;
    const k = (h.id && h.source) ? `${h.source}:${h.id}` : h.url;
    const prev = histMap.get(k);
    if (!prev || (Number(h.date) || 0) >= (Number(prev.date) || 0)) {
      histMap.set(k, h);
    }
  });
  const mergedHist = Array.from(histMap.values())
    .sort((a, b) => (Number(b.date) || 0) - (Number(a.date) || 0))
    .slice(0, 30);
  localStorage.setItem('cp_history', JSON.stringify(mergedHist));

  if (remote.prefs && typeof remote.prefs === 'object') {
    if (remote.prefs.subSize) localStorage.setItem('cp_sub_size', remote.prefs.subSize);
    if (remote.prefs.subColor) localStorage.setItem('cp_sub_color', remote.prefs.subColor);
    applySubtitlePrefs();
  }
  updateHeaderWatchlistDot();
  renderContinueShelf();
  renderHistoryTab();
  renderWatchlist();
}

function initCloudSyncUI() {
  const code = getCloudSyncCode();
  const pill = document.getElementById('cloudSyncCodePill');
  const discRow = document.getElementById('cloudSyncDisconnectedRow');
  const connRow = document.getElementById('cloudSyncConnectedRow');
  const statusEl = document.getElementById('cloudSyncStatus');
  if (!pill || !discRow || !connRow) return;

  if (code) {
    pill.textContent = code;
    pill.style.display = 'inline-flex';
    discRow.style.display = 'none';
    connRow.style.display = 'flex';
    if (statusEl) statusEl.textContent = 'متصل • لیست علاقه‌مندی‌ها و ادامه تماشا خودکار بین دستگاه‌ها همگام می‌شود';
  } else {
    pill.style.display = 'none';
    discRow.style.display = 'flex';
    connRow.style.display = 'none';
    if (statusEl) statusEl.textContent = 'لیست نشان‌شده‌ها و «ادامه تماشا» را بین گوشی و ویندوز خودکار همگام کنید';
  }
}

async function syncPostJson(path, bodyObj) {
  for (const base of PANEL_BASES) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 8000);
      const r = await fetch(base + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyObj),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (r.ok) return await r.json();
    } catch (e) {}
  }
  return null;
}

async function cloudSyncCreate() {
  if (window.Farsify) Farsify.toast('در حال ساخت کد همگام‌سازی...', '', 'info', 1600);
  const res = await syncPostJson('/api/sync/create', buildLocalSyncPayload());
  if (res && res.ok && res.code) {
    localStorage.setItem('cp_sync_code', res.code);
    initCloudSyncUI();
    copyCloudSyncCode();
    if (window.Farsify) Farsify.toast(`کد همگام‌سازی ساخته شد: ${res.code}`, 'این کد را در دستگاه دیگر وارد کنید', 'success', 3400);
  } else if (window.Farsify) {
    Farsify.toast('خطا در اتصال به سرور همگام‌سازی', '', 'error');
  }
}

async function cloudSyncConnect() {
  const input = document.getElementById('cloudSyncInput');
  const code = (input?.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 6) {
    if (window.Farsify) Farsify.toast('کد ۶ رقمی معتبر وارد کنید', '', 'warning');
    return;
  }
  const remote = await panelJson(`/api/sync/${encodeURIComponent(code)}`);
  if (!remote || !remote.ok || !remote.data) {
    if (window.Farsify) Farsify.toast('این کد همگام‌سازی یافت نشد', '', 'error');
    return;
  }
  localStorage.setItem('cp_sync_code', code);
  if (input) input.value = '';
  mergeCloudSyncData(remote.data);
  await syncPostJson(`/api/sync/${encodeURIComponent(code)}`, buildLocalSyncPayload());
  initCloudSyncUI();
  if (window.Farsify) Farsify.toast(`متصل شد (${code})`, 'داده‌ها با موفقیت ادغام و همگام شدند', 'success', 2800);
}

async function cloudSyncNow(silent = false) {
  const code = getCloudSyncCode();
  if (!code) return;
  const remote = await panelJson(`/api/sync/${encodeURIComponent(code)}`);
  if (remote && remote.ok && remote.data) {
    mergeCloudSyncData(remote.data);
  }
  const pushed = await syncPostJson(`/api/sync/${encodeURIComponent(code)}`, buildLocalSyncPayload());
  if (!silent && window.Farsify) {
    Farsify.toast(pushed?.ok ? 'همگام‌سازی با موفقیت انجام شد' : 'خطا در همگام‌سازی ابری', code, pushed?.ok ? 'success' : 'error', 2000);
  }
}

function scheduleCloudSyncPush() {
  const code = getCloudSyncCode();
  if (!code) return;
  clearTimeout(cloudSyncPushTimer);
  cloudSyncPushTimer = setTimeout(() => {
    syncPostJson(`/api/sync/${encodeURIComponent(code)}`, buildLocalSyncPayload()).catch(() => {});
  }, 3000);
}

function copyCloudSyncCode() {
  const code = getCloudSyncCode();
  if (!code) return;
  if (window.AndroidBridge?.copyToClipboard) {
    window.AndroidBridge.copyToClipboard(code);
  } else if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(code).catch(() => {});
  }
  if (window.Farsify) Farsify.toast(`کد ${code} کپی شد`, '', 'success', 1600);
}

function cloudSyncDisconnect() {
  localStorage.removeItem('cp_sync_code');
  initCloudSyncUI();
  if (window.Farsify) Farsify.toast('اتصال همگام‌سازی ابری قطع شد', '', 'info', 1800);
}

// ----------------------------------------------------
// v2.19.0 — OFFLINE DOWNLOADS, WATCH PARTY, TV CAST, TRAILER & SIMILAR
// ----------------------------------------------------
function renderSimilarItems(detail) {
  const sec = document.getElementById('similarSection');
  const scroller = document.getElementById('similarScroll');
  if (!sec || !scroller) return;
  const pool = (Array.isArray(currentItems) ? currentItems : [])
    .filter(it => it && String(it.id) !== String(detail.id) && it.poster_url)
    .slice(0, 12);
  if (!pool.length) {
    sec.style.display = 'none';
    return;
  }
  scroller.innerHTML = pool.map(it => `
    <div class="similar-card" onclick="openDetails('${escapeHtmlAttr(it.id)}', '${escapeHtmlAttr(it.source)}', '${escapeHtmlAttr(it.type)}')">
      <img class="similar-poster" src="${escapeHtmlAttr(it.poster_url)}" alt="${escapeHtmlAttr(it.title)}" loading="lazy" decoding="async" onerror="handleImageFallback(this, '${escapeHtmlAttr(it.source)}')" />
      <div class="similar-title">${escapeHtmlAttr(it.title)}</div>
      <div class="similar-meta">${it.imdb_rating && it.imdb_rating !== 'HD' ? '★ ' + it.imdb_rating : ''} ${it.year || ''}</div>
    </div>
  `).join('');
  sec.style.display = 'block';
}

function openTrailerForCurrent() {
  if (!currentDetailItem) return;
  const title = (currentDetailItem.en_title || currentDetailItem.title || '').replace(/\(.*?\)/g, '').trim();
  const year = currentDetailItem.year || '';
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${year} official trailer`)}`;
  window.open(url, '_blank');
}

function getBestPlayableForCurrent() {
  if (selectedEpisode && selectedEpisode.url) {
    return {
      url: selectedEpisode.url,
      title: `${currentDetailItem?.title || 'سینما پلاس'} - قسمت ${selectedEpisode.number}`,
      subtitleUrl: selectedEpisode.subtitle_url || '',
      poster: currentDetailItem?.poster || ''
    };
  }
  const qualities = currentDetailItem?.qualities || [];
  if (qualities.length) {
    const preferred = qualities.find(q => !String(q.quality || '').toUpperCase().includes('6CH')) || qualities[0];
    return {
      url: preferred.url,
      title: currentDetailItem?.title || 'سینما پلاس',
      subtitleUrl: preferred.subtitle_url || '',
      poster: currentDetailItem?.poster || ''
    };
  }
  return null;
}

// Smart TV Cast QR
let currentTvCastUrl = '';

async function castUrlToTv(payload) {
  if (!payload || !payload.url) {
    if (window.Farsify) Farsify.toast('ابتدا یک فیلم یا قسمت دارای لینک را انتخاب کنید', '', 'warning');
    return;
  }
  if (window.Farsify) Farsify.toast('در حال ساخت لینک پخش روی تلویزیون...', '', 'info', 1600);
  const res = await syncPostJson('/api/cast/create', payload);
  if (!res || !res.ok || !res.tvUrl) {
    if (window.Farsify) Farsify.toast('خطا در ساخت لینک تلویزیون', '', 'error');
    return;
  }
  currentTvCastUrl = res.tvUrl;
  const shortText = res.tvUrl.replace(/^https?:\/\//, '');
  const modal = document.getElementById('tvCastModal');
  const qr = document.getElementById('tvCastQrImg');
  const txt = document.getElementById('tvCastUrlText');
  if (qr) qr.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(res.tvUrl)}`;
  if (txt) txt.textContent = shortText;
  if (modal) modal.style.display = 'flex';
}

function castCurrentToTv() {
  castUrlToTv(getBestPlayableForCurrent());
}

function castActiveVideoToTv() {
  const url = remuxState?.origUrl || lastPlayedArgs?.url || activePlaybackMeta?.url || '';
  castUrlToTv({
    url,
    title: activePlaybackMeta?.title || document.getElementById('playerTitle')?.textContent || 'سینما پلاس',
    subtitleUrl: activePlaybackMeta?.subtitleUrl || '',
    poster: activePlaybackMeta?.poster || ''
  });
}

function closeTvCastModal() {
  const modal = document.getElementById('tvCastModal');
  if (modal) modal.style.display = 'none';
}

function copyTvCastUrl() {
  if (!currentTvCastUrl) return;
  if (window.AndroidBridge?.copyToClipboard) window.AndroidBridge.copyToClipboard(currentTvCastUrl);
  else navigator.clipboard?.writeText(currentTvCastUrl).catch(() => {});
  if (window.Farsify) Farsify.toast('لینک پخش تلویزیون کپی شد', currentTvCastUrl, 'success', 2200);
}

// Watch Party (Synchronized Playback + Live Chat)
let activeWatchParty = null; // { code, isHost, lastMsgCount }
let wpPollTimer = null;
let wpApplyingRemote = false;

async function startWatchPartyFromCurrent() {
  const media = getBestPlayableForCurrent();
  if (!media || !media.url) {
    if (window.Farsify) Farsify.toast('ابتدا یک فیلم یا قسمت دارای لینک را انتخاب کنید', '', 'warning');
    return;
  }
  if (window.Farsify) Farsify.toast('در حال ساخت اتاق تماشای دسته‌جمعی...', '', 'info', 1600);
  const res = await syncPostJson('/api/party/create', {
    ...media,
    hostId: getInstallId(),
    position: 0
  });
  if (!res || !res.ok || !res.code) {
    if (window.Farsify) Farsify.toast('خطا در ساخت اتاق تماشا', '', 'error');
    return;
  }
  enterWatchPartyRoom(res.code, res.room, true);
  copyWatchPartyCode();
}

async function joinWatchParty() {
  const input = document.getElementById('joinPartyInput');
  const code = (input?.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 6) {
    if (window.Farsify) Farsify.toast('کد ۶ رقمی اتاق را وارد کنید', '', 'warning');
    return;
  }
  const res = await panelJson(`/api/party/${encodeURIComponent(code)}`);
  if (!res || !res.ok || !res.room) {
    if (window.Farsify) Farsify.toast('اتاق تماشا یافت نشد یا منقضی شده', '', 'error');
    return;
  }
  if (input) input.value = '';
  enterWatchPartyRoom(code, res.room, false);
}

function enterWatchPartyRoom(code, room, isHost) {
  leaveWatchParty(true);
  activeWatchParty = { code, isHost, lastMsgCount: 0 };
  const bar = document.getElementById('watchPartyBar');
  const lbl = document.getElementById('wpCodeLabel');
  if (bar) bar.style.display = 'flex';
  if (lbl) lbl.textContent = `اتاق: ${code}`;
  renderWatchPartyMessages(room.messages || []);

  playVideo(room.url, room.title, room.position || 0, `تماشای دسته‌جمعی • ${code}`, room.subtitleUrl || '', false, {
    id: `party_${code}`,
    title: room.title,
    source: 'party',
    type: 'movie',
    poster: room.poster || '',
    url: room.url,
    subtitleUrl: room.subtitleUrl || ''
  });

  wpPollTimer = setInterval(pollWatchParty, 2500);
  if (window.Farsify) {
    Farsify.toast(isHost ? `اتاق ${code} ساخته شد` : `وارد اتاق ${code} شدید`, 'پخش و چت زنده همگام است', 'success', 2800);
  }
}

async function pollWatchParty() {
  if (!activeWatchParty) return;
  const res = await panelJson(`/api/party/${encodeURIComponent(activeWatchParty.code)}`);
  if (!res || !res.ok || !res.room) return;
  const room = res.room;
  renderWatchPartyMessages(room.messages || []);

  const v = document.getElementById('mainVideoPlayer');
  if (!v || !document.getElementById('playerModal').classList.contains('active')) return;
  const elapsed = room.playing ? Math.max(0, (Date.now() - (room.updatedAt || Date.now())) / 1000) : 0;
  const targetPos = (Number(room.position) || 0) + elapsed;
  const curPos = getEffectiveCurrentTime();

  wpApplyingRemote = true;
  try {
    if (Math.abs(curPos - targetPos) > 3.0 && !remuxState && Number.isFinite(targetPos)) {
      v.currentTime = targetPos;
    }
    if (room.playing && v.paused) {
      v.play().catch(() => {});
    } else if (!room.playing && !v.paused) {
      v.pause();
    }
  } finally {
    setTimeout(() => { wpApplyingRemote = false; }, 350);
  }
}

function pushWatchPartyState(playing, position) {
  if (!activeWatchParty) return;
  syncPostJson(`/api/party/${encodeURIComponent(activeWatchParty.code)}`, {
    action: 'state',
    playing: !!playing,
    position: Math.max(0, Number(position) || 0)
  }).catch(() => {});
}

function toggleWatchPartyChat() {
  const drawer = document.getElementById('watchPartyChatDrawer');
  if (!drawer) return;
  drawer.style.display = drawer.style.display === 'none' ? 'flex' : 'none';
}

function renderWatchPartyMessages(msgs) {
  const box = document.getElementById('wpChatMessages');
  if (!box) return;
  if (!Array.isArray(msgs) || !msgs.length) {
    box.innerHTML = '<div style="font-size:11px; color:var(--text-muted); text-align:center; padding:8px;">پیامی ارسال نشده است</div>';
    return;
  }
  box.innerHTML = msgs.map(m => `<div class="wp-msg"><strong>${escapeHtmlAttr(m.sender)}:</strong>${escapeHtmlAttr(m.text)}</div>`).join('');
  box.scrollTop = box.scrollHeight;
}

async function sendWatchPartyChat() {
  if (!activeWatchParty) return;
  const input = document.getElementById('wpChatInput');
  const text = (input?.value || '').trim();
  if (!text) return;
  input.value = '';
  const sender = activeWatchParty.isHost ? 'میزبان' : 'مهمان';
  const res = await syncPostJson(`/api/party/${encodeURIComponent(activeWatchParty.code)}`, {
    action: 'chat',
    sender,
    text
  });
  if (res && res.ok && res.room) {
    renderWatchPartyMessages(res.room.messages || []);
  }
}

function copyWatchPartyCode() {
  if (!activeWatchParty?.code) return;
  const c = activeWatchParty.code;
  if (window.AndroidBridge?.copyToClipboard) window.AndroidBridge.copyToClipboard(c);
  else navigator.clipboard?.writeText(c).catch(() => {});
  if (window.Farsify) Farsify.toast(`کد اتاق ${c} کپی شد`, 'برای دوستانتان بفرستید', 'success', 2000);
}

function leaveWatchParty(silent = false) {
  if (wpPollTimer) {
    clearInterval(wpPollTimer);
    wpPollTimer = null;
  }
  activeWatchParty = null;
  const bar = document.getElementById('watchPartyBar');
  const drawer = document.getElementById('watchPartyChatDrawer');
  if (bar) bar.style.display = 'none';
  if (drawer) drawer.style.display = 'none';
  if (!silent && window.Farsify) Farsify.toast('از اتاق تماشا خارج شدید', '', 'info', 1600);
}

// Offline Downloads Library UI
let dlRefreshTimer = null;

function openDownloadsModal() {
  const modal = document.getElementById('downloadsModal');
  if (!modal) return;
  modal.classList.add('active');
  refreshDownloadsList();
  clearInterval(dlRefreshTimer);
  dlRefreshTimer = setInterval(refreshDownloadsList, 2500);
}

function closeDownloadsModal() {
  clearInterval(dlRefreshTimer);
  dlRefreshTimer = null;
  const modal = document.getElementById('downloadsModal');
  if (modal) modal.classList.remove('active');
}

function fmtBytes(b) {
  const n = Number(b) || 0;
  if (n <= 0) return '۰ MB';
  if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' GB';
  return (n / 1048576).toFixed(1) + ' MB';
}

async function refreshDownloadsList() {
  const container = document.getElementById('downloadsListContainer');
  if (!container) return;
  let items = [];
  try {
    if (typeof window.AndroidBridge?.getDownloadsList === 'function') {
      const raw = await window.AndroidBridge.getDownloadsList();
      items = typeof raw === 'string' ? JSON.parse(raw || '[]') : (Array.isArray(raw) ? raw : []);
    }
  } catch (e) { items = []; }

  if (!items.length) {
    container.innerHTML = '<div style="text-align:center; color:var(--text-muted); padding:22px;">هنوز فایلی دانلود نشده است.<br><span style="font-size:11px;">روی دکمه «دانلود مستقیم» هر فیلم یا قسمت بزنید تا اینجا نمایش داده شود.</span></div>';
    return;
  }

  container.innerHTML = items.map(it => {
    const pct = it.totalBytes > 0 ? Math.min(100, Math.round((it.downloadedBytes / it.totalBytes) * 100)) : (it.status === 'completed' ? 100 : 0);
    const statusLabel = it.status === 'completed' ? 'آماده پخش آفلاین'
      : (it.status === 'failed' ? 'ناموفق' : `در حال دانلود (${window.Farsify ? Farsify.toFaDigits(pct) : pct}٪)`);
    const canPlay = it.status === 'completed' && it.localPath;
    return `
      <div class="dl-item">
        <div class="dl-top">
          <div style="min-width:0; flex:1;">
            <div class="dl-title">${escapeHtmlAttr(it.title || it.filename || 'ویدیو')}</div>
            <div class="dl-meta">${statusLabel} • ${fmtBytes(it.downloadedBytes)}${it.totalBytes > 0 ? ' / ' + fmtBytes(it.totalBytes) : ''}</div>
          </div>
        </div>
        <div class="dl-progress-track"><div class="dl-progress-fill" style="width:${pct}%"></div></div>
        <div class="dl-actions">
          ${canPlay ? `<button type="button" class="settings-btn primary-gold" style="flex:1;" onclick="playOfflineDownload('${escapeHtmlAttr(it.localPath)}', '${escapeHtmlAttr(it.title || 'ویدیو آفلاین')}')">پخش آفلاین</button>` : ''}
          <button type="button" class="settings-btn danger" onclick="deleteOfflineDownload('${escapeHtmlAttr(String(it.id))}')">حذف</button>
        </div>
      </div>
    `;
  }).join('');
}

function playOfflineDownload(localPath, title) {
  closeDownloadsModal();
  if (typeof window.AndroidBridge?.playLocalFile === 'function') {
    window.AndroidBridge.playLocalFile(localPath, title);
    return;
  }
  playVideo(localPath, title, 0, 'پخش آفلاین', '', false);
}

function deleteOfflineDownload(id) {
  if (typeof window.AndroidBridge?.deleteLocalDownload === 'function') {
    window.AndroidBridge.deleteLocalDownload(String(id));
  }
  setTimeout(refreshDownloadsList, 200);
}

// ----------------------------------------------------
// v2.20.0 — ADS (INLINE, SPLASH, PRE-ROLL), WATCH STATS, PIN LOCK & PWA OFFLINE
// ----------------------------------------------------
let activePanelAds = null;
let preRollCallback = null;
let preRollTimer = null;
let splashAdTimer = null;

function applyPanelAds(ads) {
  activePanelAds = ads && ads.enabled ? ads : null;
  const slot = document.getElementById('homeAdSlot');
  if (!slot) return;

  if (activePanelAds && activePanelAds.inline?.enabled && (activePanelAds.inline.title || activePanelAds.inline.image)) {
    const img = document.getElementById('homeAdImg');
    const title = document.getElementById('homeAdTitle');
    const sub = document.getElementById('homeAdSub');
    const btn = document.getElementById('homeAdBtn');
    if (img) {
      if (activePanelAds.inline.image) { img.src = activePanelAds.inline.image; img.style.display = 'block'; }
      else img.style.display = 'none';
    }
    if (title) title.textContent = activePanelAds.inline.title || 'پیشنهاد ویژه';
    if (sub) sub.textContent = activePanelAds.inline.subtitle || '';
    if (btn) btn.textContent = activePanelAds.inline.button || 'مشاهده';
    slot.style.display = 'flex';
  } else {
    slot.style.display = 'none';
  }

  // Splash Ad (once per session)
  if (activePanelAds && activePanelAds.splash?.enabled && !sessionStorage.getItem('cp_splash_ad_seen')) {
    sessionStorage.setItem('cp_splash_ad_seen', '1');
    showSplashAd(activePanelAds.splash);
  }
}

function openInlineAd() {
  const link = activePanelAds?.inline?.link;
  if (link) window.open(link, '_blank');
}

function showSplashAd(sp) {
  const modal = document.getElementById('splashAdModal');
  if (!modal) return;
  const img = document.getElementById('splashAdImg');
  const title = document.getElementById('splashAdTitle');
  const body = document.getElementById('splashAdBody');
  const cta = document.getElementById('splashAdCta');
  const skipBtn = document.getElementById('splashAdSkipBtn');
  if (img) {
    if (sp.image) { img.src = sp.image; img.style.display = 'block'; }
    else img.style.display = 'none';
  }
  if (title) title.textContent = sp.title || 'پیشنهاد ویژه';
  if (body) body.textContent = sp.body || '';
  if (cta) {
    cta.textContent = sp.button || 'مشاهده';
    cta.style.display = sp.link ? 'block' : 'none';
  }
  modal.style.display = 'flex';
  let left = Math.max(1, parseInt(sp.skipSec || '4', 10));
  if (skipBtn) {
    skipBtn.disabled = true;
    skipBtn.textContent = `رد کردن (${window.Farsify ? Farsify.toFaDigits(left) : left})`;
  }
  clearInterval(splashAdTimer);
  splashAdTimer = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      clearInterval(splashAdTimer);
      if (skipBtn) { skipBtn.disabled = false; skipBtn.textContent = 'رد کردن ×'; }
    } else if (skipBtn) {
      skipBtn.textContent = `رد کردن (${window.Farsify ? Farsify.toFaDigits(left) : left})`;
    }
  }, 1000);
}

function openSplashAdLink() {
  const link = activePanelAds?.splash?.link;
  if (link) window.open(link, '_blank');
  closeSplashAd();
}

function closeSplashAd() {
  clearInterval(splashAdTimer);
  const modal = document.getElementById('splashAdModal');
  if (modal) modal.style.display = 'none';
}

function shouldShowPreRollAd() {
  if (!activePanelAds || !activePanelAds.preroll?.enabled) return false;
  const lastTs = parseInt(sessionStorage.getItem('cp_preroll_ts') || '0', 10);
  return Date.now() - lastTs > 10 * 60 * 1000;
}

function showPreRollAdThen(cb) {
  const pr = activePanelAds?.preroll;
  if (!pr) { cb(); return; }
  sessionStorage.setItem('cp_preroll_ts', String(Date.now()));
  preRollCallback = cb;
  const modal = document.getElementById('preRollAdModal');
  const img = document.getElementById('preRollAdImg');
  const title = document.getElementById('preRollAdTitle');
  const cta = document.getElementById('preRollAdCta');
  const skipBtn = document.getElementById('preRollSkipBtn');
  if (img) {
    if (pr.image) { img.src = pr.image; img.style.display = 'block'; }
    else img.style.display = 'none';
  }
  if (title) title.textContent = pr.title || 'پیشنهاد ویژه';
  if (cta) cta.style.display = pr.link ? 'block' : 'none';
  if (modal) modal.style.display = 'flex';
  let left = Math.max(1, parseInt(pr.skipSec || '5', 10));
  if (skipBtn) {
    skipBtn.disabled = true;
    skipBtn.textContent = `رد کردن (${window.Farsify ? Farsify.toFaDigits(left) : left})`;
  }
  clearInterval(preRollTimer);
  preRollTimer = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      clearInterval(preRollTimer);
      if (skipBtn) { skipBtn.disabled = false; skipBtn.textContent = 'ادامه به فیلم ▶'; }
    } else if (skipBtn) {
      skipBtn.textContent = `رد کردن (${window.Farsify ? Farsify.toFaDigits(left) : left})`;
    }
  }, 1000);
}

function openPreRollAdLink() {
  const link = activePanelAds?.preroll?.link;
  if (link) window.open(link, '_blank');
}

function skipPreRollAd() {
  clearInterval(preRollTimer);
  const modal = document.getElementById('preRollAdModal');
  if (modal) modal.style.display = 'none';
  const cb = preRollCallback;
  preRollCallback = null;
  if (typeof cb === 'function') cb();
}

// Watch Stats Dashboard
function renderWatchStats() {
  const hist = getWatchHistory();
  const wl = JSON.parse(localStorage.getItem('cp_watchlist') || '[]');
  const totalSec = hist.reduce((acc, h) => acc + (Number(h.currentTime) || 0), 0);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const timeStr = hrs > 0
    ? `${window.Farsify ? Farsify.toFaDigits(hrs) : hrs} س ${window.Farsify ? Farsify.toFaDigits(mins) : mins} د`
    : `${window.Farsify ? Farsify.toFaDigits(mins) : mins} دقیقه`;

  const counts = {};
  hist.forEach(h => { if (h.source) counts[h.source] = (counts[h.source] || 0) + 1; });
  const topSrc = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  const srcNames = { almas: 'الماس', moviejavan: 'مووی‌جوان', fjios: 'فیلم‌جو', bolboljan: 'بلبل‌جان', animeon: 'انیمه‌آن', elmas: 'ElmasTV', moviebox: 'MovieBox' };

  const cEl = document.getElementById('statWatchedCount');
  const tEl = document.getElementById('statWatchTime');
  const sEl = document.getElementById('statSavedCount');
  const hEl = document.getElementById('statFavHub');
  if (cEl) cEl.textContent = window.Farsify ? Farsify.toFaDigits(hist.length) : String(hist.length);
  if (tEl) tEl.textContent = timeStr;
  if (sEl) sEl.textContent = window.Farsify ? Farsify.toFaDigits(wl.length) : String(wl.length);
  if (hEl) hEl.textContent = srcNames[topSrc] || '—';
}

// 4-Digit PIN Lock
let pinMode = 'unlock'; // 'unlock' | 'setup'
let pinBuffer = '';

function updatePinSettingsUI() {
  const hasPin = !!localStorage.getItem('cp_pin_code');
  const sub = document.getElementById('pinStatusSub');
  const setBtn = document.getElementById('btnSetPin');
  const rmBtn = document.getElementById('btnRemovePin');
  if (sub) sub.textContent = hasPin ? 'فعال — هنگام ورود رمز ۴ رقمی درخواست می‌شود' : 'غیرفعال — برای محافظت از برنامه رمز ۴ رقمی بگذارید';
  if (setBtn) setBtn.textContent = hasPin ? 'تغییر پین' : 'تنظیم پین';
  if (rmBtn) rmBtn.style.display = hasPin ? 'inline-flex' : 'none';
}

function updatePinDotsUI() {
  const dots = document.querySelectorAll('#pinDots span');
  dots.forEach((d, i) => d.classList.toggle('filled', i < pinBuffer.length));
}

function openPinScreen(mode) {
  pinMode = mode;
  pinBuffer = '';
  updatePinDotsUI();
  const scr = document.getElementById('pinLockScreen');
  const title = document.getElementById('pinLockTitle');
  const sub = document.getElementById('pinLockSub');
  const cancelBtn = document.getElementById('pinCancelKey');
  if (title) title.textContent = mode === 'setup' ? 'تنظیم رمز ۴ رقمی جدید' : 'قفل سینما پلاس';
  if (sub) sub.textContent = mode === 'setup' ? 'یک رمز ۴ رقمی وارد کنید' : 'رمز ۴ رقمی خود را وارد کنید';
  if (cancelBtn) cancelBtn.style.visibility = mode === 'setup' ? 'visible' : 'hidden';
  if (scr) scr.style.display = 'flex';
}

function initPinLock() {
  updatePinSettingsUI();
  if (localStorage.getItem('cp_pin_code')) {
    openPinScreen('unlock');
  }
}

function setupPinCode() {
  openPinScreen('setup');
}

function removePinCode() {
  localStorage.removeItem('cp_pin_code');
  updatePinSettingsUI();
  if (window.Farsify) Farsify.toast('قفل پین حذف شد', '', 'info', 1800);
}

function cancelPinModal() {
  if (pinMode !== 'setup') return;
  const scr = document.getElementById('pinLockScreen');
  if (scr) scr.style.display = 'none';
}

function pinBackspace() {
  pinBuffer = pinBuffer.slice(0, -1);
  updatePinDotsUI();
}

function pinKeyPress(digit) {
  if (pinBuffer.length >= 4) return;
  pinBuffer += String(digit);
  updatePinDotsUI();
  if (pinBuffer.length === 4) {
    setTimeout(() => {
      if (pinMode === 'setup') {
        localStorage.setItem('cp_pin_code', pinBuffer);
        document.getElementById('pinLockScreen').style.display = 'none';
        updatePinSettingsUI();
        if (window.Farsify) Farsify.toast('قفل پین ۴ رقمی فعال شد', '', 'success', 2000);
      } else {
        const saved = localStorage.getItem('cp_pin_code') || '';
        if (pinBuffer === saved) {
          document.getElementById('pinLockScreen').style.display = 'none';
        } else {
          pinBuffer = '';
          updatePinDotsUI();
          if (window.Farsify) Farsify.toast('رمز واردشده اشتباه است', '', 'error', 1600);
        }
      }
    }, 120);
  }
}

let deferredPwaPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPwaPrompt = e;
  maybeShowPwaInstallBanner();
});

window.addEventListener('appinstalled', () => {
  deferredPwaPrompt = null;
  const b = document.getElementById('pwaInstallBanner');
  if (b) b.style.display = 'none';
  if (window.Farsify) Farsify.toast('سینما پلاس به صفحه اصلی اضافه شد', 'از دفعه بعد بدون فیلترشکن باز کنید', 'success', 3200);
});

function isPwaStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function maybeShowPwaInstallBanner() {
  const isPwa = !!(window.__CP_PWA_MODE || location.pathname.startsWith('/app'));
  if (!isPwa || window.AndroidBridge || isPwaStandalone()) return;
  const dismissedUntil = parseInt(localStorage.getItem('cp_pwa_prompt_dismiss') || '0', 10);
  if (Date.now() < dismissedUntil) return;

  const banner = document.getElementById('pwaInstallBanner');
  const titleEl = document.getElementById('pwaInstTitle');
  const subEl = document.getElementById('pwaInstSub');
  const actionBtn = document.getElementById('pwaInstActionBtn');
  if (!banner) return;

  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (deferredPwaPrompt) {
    if (titleEl) titleEl.textContent = 'افزودن سینما پلاس به صفحه اصلی';
    if (subEl) subEl.textContent = 'یک‌بار نصب کن تا دفعه بعد بدون فیلترشکن و آنی باز شود';
    if (actionBtn) { actionBtn.style.display = 'inline-flex'; actionBtn.textContent = 'نصب سریع'; }
    banner.style.display = 'flex';
  } else if (isIos) {
    if (titleEl) titleEl.textContent = 'نصب روی صفحه اصلی آیفون (حالت آفلاین)';
    if (subEl) subEl.textContent = 'دکمه اشتراک‌گذاری (Share ⬆️) پایین Safari را بزنید و «Add to Home Screen» را انتخاب کنید تا بدون فیلترشکن باز شود.';
    if (actionBtn) actionBtn.style.display = 'none';
    banner.style.display = 'flex';
  } else {
    if (titleEl) titleEl.textContent = 'افزودن سینما پلاس به صفحه اصلی';
    if (subEl) subEl.textContent = 'از منوی مرورگر گزینه «Add to Home screen / نصب برنامه» را بزنید تا حالت آفلاین بدون فیلترشکن فعال شود.';
    if (actionBtn) actionBtn.style.display = 'none';
    banner.style.display = 'flex';
  }
}

async function triggerPwaInstall() {
  if (!deferredPwaPrompt) {
    dismissPwaInstallBanner();
    return;
  }
  try {
    deferredPwaPrompt.prompt();
    const res = await deferredPwaPrompt.userChoice;
    deferredPwaPrompt = null;
    if (res && res.outcome === 'accepted') {
      const b = document.getElementById('pwaInstallBanner');
      if (b) b.style.display = 'none';
    }
  } catch (e) {}
}

function dismissPwaInstallBanner() {
  const b = document.getElementById('pwaInstallBanner');
  if (b) b.style.display = 'none';
  localStorage.setItem('cp_pwa_prompt_dismiss', String(Date.now() + 3 * 86400 * 1000));
}

function initPwaOfflineBadge() {
  const isPwa = !!(window.__CP_PWA_MODE || location.pathname.startsWith('/app'));
  const row = document.getElementById('pwaOfflineRow');
  const div = document.getElementById('pwaOfflineDivider');
  if (isPwa && row && div) {
    row.style.display = 'flex';
    div.style.display = 'block';
  }
  if (isPwa) {
    setTimeout(maybeShowPwaInstallBanner, 1800);
  }
}

async function forceReloadAppContent(clearPwaShell = false) {
  const btn = document.getElementById('btnReloadCache');
  if (btn) btn.classList.add('is-spinning');
  try {
    API_MEM_CACHE.clear();
    API_INFLIGHT.clear();
    localStorage.removeItem(FEED_CACHE_KEY);
    localStorage.removeItem('cp_panel_cfg');
    localStorage.removeItem('cp_panel_cfg_ts');

    if (clearPwaShell && 'caches' in window) {
      try {
        if (navigator.serviceWorker?.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHE' });
        }
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      } catch (e) {}
    }

    // Fetch fresh panel config bypassing Cloudflare Edge Cache (?t=...)
    const freshCfg = await panelJson(`/api/config?t=${Date.now()}`);
    if (freshCfg) {
      localStorage.setItem('cp_panel_cfg', JSON.stringify(freshCfg));
      localStorage.setItem('cp_panel_cfg_ts', String(Date.now()));
      applyPanelConfig(freshCfg);
    }

    hubPage = 1;
    await loadHubFeed(true);
    if (window.Farsify) {
      Farsify.toast('کش تازه‌سازی شد', 'آخرین فیلم‌ها، بنرها و تنظیمات جدید دریافت شدند', 'success', 2400);
    }
  } catch (e) {
    if (window.Farsify) Farsify.toast('خطا در تازه‌سازی کش', '', 'warning', 2000);
  } finally {
    setTimeout(() => { if (btn) btn.classList.remove('is-spinning'); }, 450);
  }
}

// ----------------------------------------------------
// ADMIN PANEL INTEGRATION (panel.netvds.ir)
// ----------------------------------------------------
const PANEL_BASES = ['https://panel.netvds.ir', 'https://cinemaplus-panel.dffdsasdasdas.workers.dev'];
const APP_VERSION_CODE = 35;
let panelCfg = null;
let panelModalState = null;

function getInstallId() {
  let id = localStorage.getItem('cp_install_id');
  if (!id) {
    id = 'i-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem('cp_install_id', id);
  }
  return id;
}

function panelPing(event, q = '') {
  try {
    const url = `${PANEL_BASES[0]}/api/ping?i=${encodeURIComponent(getInstallId())}&v=${APP_VERSION_CODE}&e=${event}&q=${encodeURIComponent(q || '')}`;
    fetch(url, { mode: 'cors' }).catch(() => {});
  } catch (e) {}
}

async function panelJson(path) {
  for (const base of PANEL_BASES) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3500);
      const r = await fetch(base + path, { signal: ctrl.signal });
      clearTimeout(tid);
      if (r.ok) return await r.json();
    } catch (e) {}
  }
  return null;
}

async function loadPanelConfig() {
  try {
    const cached = JSON.parse(localStorage.getItem('cp_panel_cfg') || 'null');
    const ts = parseInt(localStorage.getItem('cp_panel_cfg_ts') || '0', 10);
    if (cached) applyPanelConfig(cached);
    const fresh = await panelJson('/api/config');
    if (fresh) {
      localStorage.setItem('cp_panel_cfg', JSON.stringify(fresh));
      localStorage.setItem('cp_panel_cfg_ts', String(Date.now()));
      applyPanelConfig(fresh);
    }
  } catch (e) {}
}

function openPanelLink(link) {
  if (!link) return;
  if (/\.apk(\?.*)?$/i.test(link) && typeof window.AndroidBridge?.installApkUpdate === 'function') {
    window.AndroidBridge.installApkUpdate(link);
    return;
  }
  location.href = link;
}

function showPanelModal(opts) {
  panelModalState = opts;
  const modal = document.getElementById('panelModal');
  document.getElementById('panelModalTitle').textContent = opts.title || '';
  document.getElementById('panelModalBody').textContent = opts.body || '';
  const primary = document.getElementById('panelModalPrimary');
  if (opts.primaryText) {
    primary.style.display = 'block';
    primary.textContent = opts.primaryText;
    primary.onclick = () => { if (opts.primaryLink) openPanelLink(opts.primaryLink); if (!opts.blocking) closePanelModal(); };
  } else {
    primary.style.display = 'none';
  }
  const dismiss = document.getElementById('panelModalDismiss');
  dismiss.style.display = opts.blocking ? 'none' : 'block';
  dismiss.textContent = opts.dismissText || 'بستن';
  dismiss.onclick = closePanelModal;
  modal.style.display = 'flex';
}

function closePanelModal() {
  document.getElementById('panelModal').style.display = 'none';
  panelModalState = null;
}

function renderPanelShelf(items, shelfId, scrollId) {
  const shelf = document.getElementById(shelfId);
  const scroll = document.getElementById(scrollId);
  if (!items || !items.length) { shelf.style.display = 'none'; return; }
  shelf.style.display = 'block';
  scroll.innerHTML = items.map(it => `
    <div class="shelf-card panel-card" onclick="openDetails('${it.refId || it.id}', '${it.source}', '${it.type}')">
      <div class="shelf-thumb-wrap">
        <img class="shelf-thumb" src="${it.poster}" alt="${it.title}" loading="lazy" decoding="async" onerror="handleImageFallback(this, '${it.source}')" />
      </div>
      <div class="shelf-info">
        <div class="shelf-card-title">${it.title}</div>
        <div class="shelf-card-meta">${it.sourceName || ''} ${it.year || ''}</div>
      </div>
    </div>`).join('');
}

function renderPanelBanners(banners) {
  const wrap = document.getElementById('bannerWrap');
  if (!banners || !banners.length) { wrap.style.display = 'none'; return; }
  wrap.style.display = 'flex';
  wrap.innerHTML = banners.map(b => `
    <div class="banner-card" onclick="openPanelLink('${(b.link || '').replace(/'/g, '%27')}')">
      <img src="${b.image}" alt="${(b.title || '').replace(/"/g, '&quot;')}" loading="lazy" decoding="async">
      ${b.title ? `<div class="banner-title">${b.title}</div>` : ''}
    </div>`).join('');
  clearInterval(window._bannerTimer);
  if (banners.length > 1) {
    let idx = 0;
    window._bannerTimer = setInterval(() => {
      idx = (idx + 1) % banners.length;
      const card = wrap.children[idx];
      if (card) card.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }, 5000);
  }
}

function applyPanelConfig(cfg) {
  if (!cfg) return;
  panelCfg = cfg;

  // Hubs on/off (matches DOM order in hubSelectorWrap)
  const hubPills = { almas: 'hubAlmas', moviejavan: 'hubMoviejavan', fjios: 'hubFjios', bolboljan: 'hubBolboljan', animeon: 'hubAnimeon', elmas: 'hubElmas', moviebox: 'hubMoviebox' };
  let currentHidden = false;
  Object.entries(hubPills).forEach(([hub, elId]) => {
    const el = document.getElementById(elId);
    if (!el) return;
    const enabled = !cfg.hubs || cfg.hubs[hub] !== false;
    el.style.display = enabled ? '' : 'none';
    if (!enabled && currentHub === hub) currentHidden = true;
  });

  // MovieBox token (from the admin panel; never baked into the app). The
  // MovieBox pill is hidden when there is no token, so the hub only appears
  // once the admin has saved one.
  MOVIEBOX_TOKEN = (cfg.movieboxToken || '').trim();
  const mbPing = document.getElementById('mbStatusPing');
  if (mbPing) {
    mbPing.textContent = MOVIEBOX_TOKEN.length > 0 ? 'متصل • جهانی' : 'نیاز به توکن پنل';
    mbPing.style.color = MOVIEBOX_TOKEN.length > 0 ? '#6EE7B7' : 'var(--text-sub)';
  }
  const mbPill = document.getElementById('hubMoviebox');
  const mbEnabled = MOVIEBOX_TOKEN.length > 0 && (!cfg.hubs || cfg.hubs.moviebox !== false);
  if (mbPill) {
    mbPill.style.display = mbEnabled ? '' : 'none';
    if (!mbEnabled && currentHub === 'moviebox') currentHidden = true;
  }

  if (currentHidden) {
    const firstEnabled = Object.keys(hubPills).find(h => {
      if (h === 'moviebox') return mbEnabled;
      return !cfg.hubs || cfg.hubs[h] !== false;
    });
    if (firstEnabled && firstEnabled !== currentHub) {
      switchHub(firstEnabled);
    }
  } else {
    // Keep header title, badge, and active hub pill strictly synced
    document.querySelectorAll('.hub-pill').forEach(btn => {
      const isCur = btn.id === hubPills[currentHub];
      btn.classList.toggle('active', isCur);
      btn.setAttribute('aria-selected', String(isCur));
    });
    if (window.Farsify) Farsify.setActiveHubTheme(currentHub);
    updateHubHeaderInfo();
  }

  // Banners + shelves + Ads
  renderPanelBanners(cfg.banners || []);
  renderPanelShelf((cfg.featured || []).map(f => ({ ...f, sourceName: 'پیشنهاد سردبیر' })), 'featuredShelf', 'featuredShelfScroll');
  renderPanelShelf((cfg.custom || []).map(c => ({ ...c, source: 'custom', sourceName: 'اختصاصی' })), 'customShelf', 'customShelfScroll');
  applyPanelAds(cfg.ads || null);

  // Maintenance (blocking)
  if (cfg.maintenance && cfg.maintenance.on) {
    showPanelModal({
      title: 'در حال به‌روزرسانی',
      body: cfg.maintenance.message || 'اپ موقتاً در دسترس نیست. کمی بعد دوباره سر بزنید.',
      blocking: true
    });
    return;
  }

  // Version gates
  const ver = cfg.version || {};
  if (ver.minCode && APP_VERSION_CODE < ver.minCode) {
    showPanelModal({
      title: 'آپدیت اجباری',
      body: `نسخه فعلی شما قدیمی است. برای ادامه استفاده، نسخه ${ver.latestName || 'جدید'} را نصب کنید.`,
      primaryText: 'دانلود نسخه جدید',
      primaryLink: ver.apkUrl || '',
      blocking: !!ver.apkUrl
    });
    return;
  }
  if (ver.latestCode && APP_VERSION_CODE < ver.latestCode) {
    const seenKey = 'cp_seen_update_' + ver.latestCode;
    if (!localStorage.getItem(seenKey)) {
      localStorage.setItem(seenKey, '1');
      showPanelModal({
        title: 'نسخه جدید منتشر شد 🎉',
        body: `نسخه ${ver.latestName || ver.latestCode} سینماپلاس آماده دانلود است.`,
        primaryText: 'دانلود آپدیت',
        primaryLink: ver.apkUrl || '',
        dismissText: 'بعداً'
      });
      return;
    }
  }

  // Announcement (once per id)
  const ann = cfg.announcement;
  if (ann && ann.id && localStorage.getItem('cp_seen_ann') !== ann.id) {
    localStorage.setItem('cp_seen_ann', ann.id);
    showPanelModal({
      title: ann.title || 'اطلاعیه',
      body: ann.body || '',
      primaryText: ann.button || '',
      primaryLink: ann.link || '',
      dismissText: 'متوجه شدم'
    });
  }
}
