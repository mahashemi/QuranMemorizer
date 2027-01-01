(function () {
'use strict';
const APP_SCRIPT_URL = document.currentScript && document.currentScript.src;

/* ==================================================================
   1. RECITERS
   ================================================================== */
const RECITERS = [
  { id: 'husary', name: 'Husary — Mahmoud Khalil Al-Husary', dir: 'data/audio/husary' },
  { id: 'minshawi_murattal', name: 'Minshawi Murattal — Mohamed Siddiq El-Minshawi', dir: 'data/audio/minshawi_murattal' }
];

/* ==================================================================
   2. SURA ENGLISH NAMES
   ================================================================== */
const SURA_ENGLISH = [
  "Al-Fatihah","Al-Baqarah","Ali 'Imran","An-Nisa","Al-Ma'idah","Al-An'am","Al-A'raf","Al-Anfal",
  "At-Tawbah","Yunus","Hud","Yusuf","Ar-Ra'd","Ibrahim","Al-Hijr","An-Nahl",
  "Al-Isra","Al-Kahf","Maryam","Ta-Ha","Al-Anbiya","Al-Hajj","Al-Mu'minun","An-Nur",
  "Al-Furqan","Ash-Shu'ara","An-Naml","Al-Qasas","Al-Ankabut","Ar-Rum","Luqman","As-Sajdah",
  "Al-Ahzab","Saba","Fatir","Ya-Sin","As-Saffat","Sad","Az-Zumar","Ghafir",
  "Fussilat","Ash-Shura","Az-Zukhruf","Ad-Dukhan","Al-Jathiyah","Al-Ahqaf","Muhammad","Al-Fath",
  "Al-Hujurat","Qaf","Adh-Dhariyat","At-Tur","An-Najm","Al-Qamar","Ar-Rahman","Al-Waqi'ah",
  "Al-Hadid","Al-Mujadilah","Al-Hashr","Al-Mumtahanah","As-Saff","Al-Jumu'ah","Al-Munafiqun","At-Taghabun",
  "At-Talaq","At-Tahrim","Al-Mulk","Al-Qalam","Al-Haqqah","Al-Ma'arij","Nuh","Al-Jinn",
  "Al-Muzzammil","Al-Muddaththir","Al-Qiyamah","Al-Insan","Al-Mursalat","An-Naba","An-Nazi'at","Abasa",
  "At-Takwir","Al-Infitar","Al-Mutaffifin","Al-Inshiqaq","Al-Buruj","At-Tariq","Al-A'la","Al-Ghashiyah",
  "Al-Fajr","Al-Balad","Ash-Shams","Al-Layl","Ad-Duha","Ash-Sharh","At-Tin","Al-Alaq",
  "Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-Adiyat","Al-Qari'ah","At-Takathur","Al-Asr","Al-Humazah",
  "Al-Fil","Quraysh","Al-Ma'un","Al-Kawthar","Al-Kafirun","An-Nasr","Al-Masad","Al-Ikhlas",
  "Al-Falaq","An-Nas"
];

/* ==================================================================
   3. HELPERS
   ================================================================== */
const $ = id => document.getElementById(id);
const pad3 = n => String(n).padStart(3, '0');
const esc = s => String(s == null ? '' : s)
  .replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const fmtTime = t => {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return m + ':' + String(s).padStart(2, '0');
};
const clampInt = (v, lo, hi) => {
  let n = parseInt(v, 10);
  if (isNaN(n)) n = lo;
  return Math.max(lo, Math.min(hi, n));
};
const isMobile = () => window.matchMedia('(max-width: 900px)').matches
  && !window.matchMedia('(max-width: 900px) and (orientation: landscape) and (max-height: 520px)').matches;

/* ==================================================================
   4. DOM REFS (elements below are filled after we inject the repeat block)
   ================================================================== */
const el = {
  sidebar: $('sidebar'),
  sidebarBody: $('sidebarBody'),
  suraList: $('suraList'), suraSearch: $('suraSearch'),
  homeSuraList: $('homeSuraList'), homeSuraSearch: $('homeSuraSearch'), homeSuraEmpty: $('homeSuraEmpty'),
  ayaList: $('ayaList'), ayaColHead: $('ayaColHead'),

  reader: $('reader'),
  nowPlaying: $('nowPlaying'),

  progress: $('progress'), progressFill: $('progressFill'),
  curTime: $('curTime'), durTime: $('durTime'),
  btnPlay: $('btnPlay'), btnPrev: $('btnPrev'), btnNext: $('btnNext'), btnStop: $('btnStop'),
  iconPlay: $('iconPlay'),
  btnRepeatSettings: $('btnRepeatSettings'),
  mobileStatus: $('mobileStatus'),

  mobHdrSura: $('mobHdrSura'), mobHdrSub: $('mobHdrSub'),

  btnOpenDrawer: $('btnOpenDrawer'), btnCloseDrawer: $('btnCloseDrawer'),
  drawerTabs: $('drawerTabs'), drawerBackdrop: $('drawerBackdrop'),

  settingsSheet: $('settingsSheet'), settingsBackdrop: $('settingsBackdrop'),
  btnOpenSettings: $('btnOpenSettings'),
  btnOpenSettingsDesktop: $('btnOpenSettingsDesktop'),
  sheetDone: $('sheetDone'),
  btnSaveSettings: $('btnSaveSettings'),
  themeSelect: $('themeSelect'),
  fontSizeArabic: $('fontSizeArabic'), fontSizeArabicValue: $('fontSizeArabicValue'),
  fontSizeTransliteration: $('fontSizeTransliteration'), fontSizeTransliterationValue: $('fontSizeTransliterationValue'),
  fontSizeEnglish: $('fontSizeEnglish'), fontSizeEnglishValue: $('fontSizeEnglishValue'),
  fontSizeUrdu: $('fontSizeUrdu'), fontSizeUrduValue: $('fontSizeUrduValue'),
  fontSizePersian: $('fontSizePersian'), fontSizePersianValue: $('fontSizePersianValue'),
  repeatSlotDesktop: $('repeatSlotDesktop'),
  repeatSlotMobile: $('repeatSlotMobile'),
  mobileReciterSelect: $('mobileReciterSelect'),
  toggleTranslit: $('toggleTranslit'),
  toggleEnglish: $('toggleEnglish'),
  toggleUrdu: $('toggleUrdu'),
  togglePersian: $('togglePersian'),
  mobileToggleBismillah: $('mobileToggleBismillah'),
  playbackSpeed: $('playbackSpeed'),
  playbackSpeedValue: $('playbackSpeedValue'),
  resetPlaybackSpeed: $('resetPlaybackSpeed'),

  toast: $('toast'),
  recordingStorageStatus: $('recordingStorageStatus'),
  btnConnectRecordingFolder: $('btnConnectRecordingFolder'),
  btnUseBrowserStorage: $('btnUseBrowserStorage'),
  recordingArchiveActions: $('recordingArchiveActions'),
  btnExportRecordings: $('btnExportRecordings'),
  btnImportRecordings: $('btnImportRecordings'),
  recordingArchiveInput: $('recordingArchiveInput')
};

/* Repeat block element refs — populated after injecting the template */
let repeatEls = {};

/* ==================================================================
   5. STATE
   ================================================================== */
let SURAS = [];
let SURA_BY_NUM = {};

let resolveAppReady;
const appReady = new Promise(resolve => { resolveAppReady = resolve; });

const state = {
  sura: 1, aya: 1,
  activeCollection: null, activeReading: null, collectionCatalog: null,
  playingAya: null,
  started: false,
  repeatMode: 'none',

  singleCount: 3, singleCounter: 0,

  rangeFrom: 1, rangeTo: 7, rangeCount: 3, rangeLoops: 0,
  repeatEach: false,
  repeatEachCount: 3,
  ayaInner: 0,

  reciter: RECITERS[0].id,
  theme: 'dark-green',
  playBismillah: true,
  playbackSpeed: 1,

  showTranslit: true,
  showEnglish: true,
  showUrdu: true,
  showPersian: true,
  fontSizes: { arabic: 32, transliteration: 13, english: 14, urdu: 19, persian: 16 }
};

let configDirty = true;
let ayaNavigationRequestId = 0;
let readerChunkLoadPending = false;

const PREFS_KEY = 'quranPlayer.displayPrefs.v1';
const FONT_SIZE_LIMITS = Object.freeze({
  arabic: { min: 24, max: 56, default: 32 },
  transliteration: { min: 12, max: 28, default: 13 },
  english: { min: 12, max: 28, default: 14 },
  urdu: { min: 16, max: 36, default: 19 },
  persian: { min: 14, max: 32, default: 16 }
});
const LAST_QURAN_POSITION_KEY = 'quranPlayer.lastQuranPosition.v1';

function loadDisplayPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    if (typeof saved.translit === 'boolean') state.showTranslit = saved.translit;
    if (typeof saved.english === 'boolean') state.showEnglish = saved.english;
    if (typeof saved.urdu === 'boolean')    state.showUrdu = saved.urdu;
    if (typeof saved.persian === 'boolean') state.showPersian = saved.persian;
    if (typeof saved.bismillah === 'boolean') state.playBismillah = saved.bismillah;
    if (['system', 'light', 'dark-green'].includes(saved.theme)) state.theme = saved.theme;
    if (typeof saved.reciter === 'string' && RECITERS.some(reciter => reciter.id === saved.reciter)) {
      state.reciter = saved.reciter;
    }
    if (typeof saved.playbackSpeed === 'number' && Number.isFinite(saved.playbackSpeed)) {
      state.playbackSpeed = Math.max(0.5, Math.min(1.5, saved.playbackSpeed));
    }
    if (saved.fontSizes && typeof saved.fontSizes === 'object') {
      for (const [key, limits] of Object.entries(FONT_SIZE_LIMITS)) {
        const value = Number(saved.fontSizes[key]);
        if (Number.isFinite(value)) state.fontSizes[key] = Math.round(Math.max(limits.min, Math.min(limits.max, value)));
      }
    }
  } catch (e) { /* ignore */ }
}
function saveDisplayPrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      translit: state.showTranslit,
      english: state.showEnglish,
      urdu: state.showUrdu,
      persian: state.showPersian,
      bismillah: state.playBismillah,
      reciter: state.reciter,
      theme: state.theme,
      playbackSpeed: state.playbackSpeed,
      fontSizes: { ...state.fontSizes }
    }));
    return true;
  } catch (e) {
    return false;
  }
}

/* ==================================================================
   6. AUDIO
   ================================================================== */
const audio = new Audio();
audio.preload = 'auto';

function applyTheme() {
  const root = document.documentElement;
  const prefersLight = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
  const resolvedTheme = state.theme === 'system' ? (prefersLight ? 'light' : 'dark-green') : state.theme;
  root.dataset.themeChoice = state.theme;
  root.dataset.theme = resolvedTheme;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute('content', resolvedTheme === 'light' ? '#f5f0e5' : '#0b241d');
}

const systemThemeMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
if (systemThemeMedia) {
  const syncSystemTheme = () => { if (state.theme === 'system') applyTheme(); };
  if (typeof systemThemeMedia.addEventListener === 'function') systemThemeMedia.addEventListener('change', syncSystemTheme);
  else if (typeof systemThemeMedia.addListener === 'function') systemThemeMedia.addListener(syncSystemTheme);
}

function applyPlaybackSpeed() {
  const speed = Math.max(0.5, Math.min(1.5, Number(state.playbackSpeed) || 1));
  audio.defaultPlaybackRate = speed;
  audio.playbackRate = speed;
}

function setAudioSource(source) {
  audio.src = source;
  applyPlaybackSpeed();
}

function setNativePlaybackActive(active) {
  try {
    const nativePlayback = window.QuranMemorizerNative;
    if (nativePlayback && typeof nativePlayback.setPlaybackActive === 'function') {
      nativePlayback.setPlaybackActive(Boolean(active));
    }
  } catch (error) {
    console.warn('Could not update native playback state.', error);
  }
}

function updateNativeMediaMetadata(playing) {
  try {
    const playlistItem = activePlaylist && activePlaylist.items[activePlaylistIndex];
    const playlistLineItem = playlistItem && playlistItem.type !== 'quran-ayah-range';
    const sura = getCurrentReading();
    if (!sura && !playlistLineItem) return;
    const aya = state.playingAya === 0 ? 1 : (state.playingAya || state.aya);
    const line = activePlaylistLine || playlistItem?.startLine || 1;
    const unit = playlistLineItem || isCollectionReading() ? 'Line' : 'Ayah';
    const playlistTitle = activePlaylist && activePlaylist.name;
    const readingName = playlistLineItem ? (playlistItem.title || playlistItem.readingId) : (sura.title || sura.englishName);
    const title = (!playlistLineItem && !isCollectionReading() && sura?.arabicName ? sura.arabicName + ' · ' : '') + readingName + ' — ' + unit + ' ' + (playlistLineItem ? line : aya);
    const artist = playlistLineItem
      ? (playlistItem.collection === 'ziyarats' ? 'Ziyarat · personal recording' : 'Dua · personal recording')
      : (isCollectionReading()
        ? (state.activeCollection === 'ziyarats' ? 'Ziyarat recitation' : 'Dua recitation')
        : currentReciter().name);
    const artwork = new URL('static/images/quran-player-artwork.svg', document.baseURI).href;
    const album = playlistTitle || (isCollectionReading() ? (state.activeCollection === 'ziyarats' ? 'Ziyarat' : 'Duas') : 'The Holy Qur’an');
    const nativePlayback = window.QuranMemorizerNative;
    if (nativePlayback && typeof nativePlayback.updateMediaMetadata === 'function') {
      nativePlayback.updateMediaMetadata(playlistTitle ? playlistTitle + ' · ' + title : title, artist, Boolean(playing), album);
    }
    if ('mediaSession' in navigator && typeof window.MediaMetadata === 'function') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: playlistTitle ? playlistTitle + ' · ' + title : title,
        artist,
        album,
        artwork: [{ src: artwork, sizes: '512x512', type: 'image/svg+xml' }]
      });
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    }
  } catch (error) {
    console.warn('Could not update media-session metadata.', error);
  }
}

function stopNativeMediaSession() {
  try {
    const nativePlayback = window.QuranMemorizerNative;
    if (nativePlayback && typeof nativePlayback.stopMediaSession === 'function') {
      nativePlayback.stopMediaSession();
    }
  } catch (error) {
    console.warn('Could not stop Android media session.', error);
  }
}

window.onQuranMediaAction = function (action) {
  if (action === 'play') {
    if (audio.paused) el.btnPlay.click();
  } else if (action === 'pause') {
    if (!audio.paused) el.btnPlay.click();
  } else if (action === 'next') {
    el.btnNext.click();
  } else if (action === 'previous') {
    el.btnPrev.click();
  }
};

/* ==================================================================
   7. INIT
   ================================================================== */
async function init() {
  const ayahLinks = await import('./deep-links.mjs');
  window.QuranMemorizerLinks = Object.freeze({
    urlForAyah: (sura, aya) => ayahLinks.buildAyahUrl(sura, aya, window.location.href),
    elementIdForAyah: (sura, aya) => ayahLinks.ayahElementId(sura, aya),
    parseUrl: value => ayahLinks.parseAyahUrl(value)
  });
  injectRepeatBlock();
  loadDisplayPrefs();
  applyTheme();
  applyPlaybackSpeed();
  buildReciterSelects();
  syncDisplayTogglesUI();
  applyDisplayClasses();
  showMobileHeader();
  positionRepeatBlock();

  // Switch to the reader immediately for a syntactically valid shared link.
  // Do not leave the homepage covering the reader while the Quran data downloads.
  const initialRoute = parseQuranHash(window.location.hash);
  const initialCollectionRoute = /^#\/(?:dua|ziyarat)\//i.test(window.location.hash || '');
  if (initialRoute || initialCollectionRoute) activateReaderView();

  let manifestUrl;
  try {
    // The manifest is small; full Ayah payloads are fetched one Surah at a time.
    manifestUrl = APP_SCRIPT_URL
      ? new URL('../../data/quran/chunked/manifest.json', APP_SCRIPT_URL).href
      : new URL('data/quran/chunked/manifest.json', document.baseURI).href;
    const res = await fetch(manifestUrl);
    if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + res.statusText);
    buildSuras(await res.json());
  } catch (err) {
    el.reader.innerHTML =
      '<div class="error-box"><h2>Could not load the Qur’an index</h2>' +
      '<p><b>' + esc(err.message) + '</b></p>' +
      '<p>Check that the deployed site includes <code>data/quran/chunked/manifest.json</code>.</p>' +
      '<p class="error-detail">Requested: <code>' + esc(manifestUrl || '') + '</code></p></div>';
    el.nowPlaying.textContent = 'Quran index not loaded';
    resolveAppReady();
    return;
  }
  buildSidebar();
  bindEvents();
  bindRepeatEvents();

  // Fetch only the requested Surah; focus its Ayah after its payload is ready.
  if (initialRoute && SURA_BY_NUM[initialRoute.sura] &&
      initialRoute.aya <= SURA_BY_NUM[initialRoute.sura].ayaCount) {
    activateReaderView();
    await loadSura(initialRoute.sura, { aya: initialRoute.aya, play: false });
    scheduleSharedAyaFocus(initialRoute.aya);
  } else if (!initialCollectionRoute) {
    await loadSura(1, { aya: 1, play: false });
  }
  resolveAppReady();
}

/* Inject the repeat block from the template into the DOM (into the desktop slot by default) */
function injectRepeatBlock() {
  const tpl = document.getElementById('repeatBlockTemplate');
  const fragment = tpl.content.cloneNode(true);
  const block = fragment.querySelector('#repeatBlock');
  el.repeatSlotDesktop.appendChild(fragment);

  // Cache all its inner elements
  repeatEls = {
    block,
    repeatMode: block.querySelector('#repeatMode'),
    optSingle: block.querySelector('#optSingle'),
    optRange: block.querySelector('#optRange'),
    singleCount: block.querySelector('#singleCount'),
    rangeFrom: block.querySelector('#rangeFrom'),
    rangeTo: block.querySelector('#rangeTo'),
    rangeCount: block.querySelector('#rangeCount'),
    repeatEachAyah: block.querySelector('#repeatEachAyah'),
    repeatEachCount: block.querySelector('#repeatEachCount'),
    repeatEachWrap: block.querySelector('#repeatEachWrap'),
    status: block.querySelector('#status')
  };
}

/* Move the block between the desktop slot and the mobile slot based on viewport */
function positionRepeatBlock() {
  const block = repeatEls.block;
  if (!block) return;
  const target = isMobile() ? el.repeatSlotMobile : el.repeatSlotDesktop;
  if (block.parentElement !== target) {
    target.appendChild(block);
  }
}

function buildSuras(manifest) {
  const chapters = Array.isArray(manifest) ? manifest : manifest.chapters;
  if (!Array.isArray(chapters) || chapters.length !== 114) {
    throw new Error('The Quran manifest must contain exactly 114 Surahs.');
  }
  SURAS = chapters.map(item => ({
    number: Number(item.number),
    arabicName: item.arabicName || '',
    englishName: item.englishName || SURA_ENGLISH[Number(item.number) - 1] || ('Sura ' + item.number),
    ayaCount: Number(item.ayaCount),
    ayas: new Array(Number(item.ayaCount)),
    loadedChunks: new Set(),
    loadingChunks: new Map(),
    chunkManifest: null,
    chunkManifestPromise: null
  })).sort((a, b) => a.number - b.number);
  SURA_BY_NUM = {};
  SURAS.forEach(s => { SURA_BY_NUM[s.number] = s; });
  buildHomeSuraPicker();
}

// Android ships every Quran chunk inside the APK, so IndexedDB adds no value there.
// Keep the persistent chunk cache for the website, where it avoids repeat network requests.
function isNativeAndroidApp() {
  const capacitor = window.Capacitor;
  return Boolean(capacitor &&
    typeof capacitor.getPlatform === 'function' && capacitor.getPlatform() === 'android' &&
    typeof capacitor.isNativePlatform === 'function' && capacitor.isNativePlatform());
}
// Keep native Android safe-area styling isolated from every browser and iOS layout.
document.body.classList.toggle('native-android-app', isNativeAndroidApp());
const USE_QURAN_CHUNK_CACHE = !isNativeAndroidApp();

const QURAN_CACHE_DB = 'quran-chunk-cache-v2';

function openQuranCache() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB is unavailable'));
    const request = indexedDB.open(QURAN_CACHE_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('chunks')) db.createObjectStore('chunks', { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open local Quran cache'));
  });
}

async function readCachedChunk(key) {
  let db;
  try {
    db = await openQuranCache();
    return await new Promise((resolve, reject) => {
      const request = db.transaction('chunks', 'readonly').objectStore('chunks').get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.info('Local Quran chunk cache unavailable; using network.', error);
    return null;
  } finally {
    if (db) db.close();
  }
}

async function writeCachedChunk(key, records) {
  let db;
  try {
    db = await openQuranCache();
    await new Promise((resolve, reject) => {
      const request = db.transaction('chunks', 'readwrite').objectStore('chunks')
        .put({ key, records, cachedAt: Date.now() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.info('Could not persist Quran chunk locally.', error);
  } finally {
    if (db) db.close();
  }
}

async function ensureSuraLoaded(sura, aya, loadAll) {
  const targetAya = Math.max(1, Math.min(Number(aya) || 1, sura.ayaCount));
  if (!sura.chunkManifest) {
    if (!sura.chunkManifestPromise) {
      const manifestUrl = APP_SCRIPT_URL
        ? new URL('../../data/quran/chunked/chapter_' + sura.number + '/manifest.json', APP_SCRIPT_URL).href
        : new URL('data/quran/chunked/chapter_' + sura.number + '/manifest.json', document.baseURI).href;
      sura.chunkManifestPromise = fetch(manifestUrl).then(response => {
        if (!response.ok) throw new Error('Surah ' + sura.number + ' index could not be loaded (HTTP ' + response.status + ').');
        return response.json();
      }).then(manifest => {
        if (!manifest || !Array.isArray(manifest.chunks) || manifest.recordCount !== sura.ayaCount) {
          throw new Error('Surah ' + sura.number + ' chunk manifest does not match the Quran index.');
        }
        sura.chunkManifest = manifest;
        return manifest;
      }).catch(error => {
        sura.chunkManifestPromise = null;
        throw error;
      });
    }
    await sura.chunkManifestPromise;
  }

  const chunks = loadAll
    ? sura.chunkManifest.chunks
    : sura.chunkManifest.chunks.filter(chunk => targetAya >= chunk.start && targetAya <= chunk.end);
  for (const chunk of chunks) {
    const key = sura.number + ':' + chunk.start;
    if (sura.loadedChunks.has(key)) continue;
    let pending = sura.loadingChunks.get(key);
    if (!pending) {
      pending = (async () => {
        let records = null;
        const cached = USE_QURAN_CHUNK_CACHE ? await readCachedChunk(key) : null;
        if (cached && Array.isArray(cached.records) && cached.records.length === chunk.end - chunk.start + 1) {
          records = cached.records;
        } else {
          const chunkUrl = APP_SCRIPT_URL
            ? new URL('../../data/quran/chunked/chapter_' + sura.number + '/' + chunk.file, APP_SCRIPT_URL).href
            : new URL('data/quran/chunked/chapter_' + sura.number + '/' + chunk.file, document.baseURI).href;
          const response = await fetch(chunkUrl);
          if (!response.ok) throw new Error('Surah ' + sura.number + ', Ayahs ' + chunk.start + '–' + chunk.end + ' could not be loaded (HTTP ' + response.status + ').');
          records = await response.json();
          if (!Array.isArray(records) || records.length !== chunk.end - chunk.start + 1) {
            throw new Error('Surah ' + sura.number + ' chunk ' + chunk.start + '–' + chunk.end + ' does not match its manifest.');
          }
          if (USE_QURAN_CHUNK_CACHE) await writeCachedChunk(key, records);
        }
        records.forEach((record, index) => {
          sura.ayas[chunk.start + index - 1] = { ...record, ayaNum: chunk.start + index };
        });
        sura.loadedChunks.add(key);
      })();
      sura.loadingChunks.set(key, pending);
    }
    try {
      await pending;
    } finally {
      if (sura.loadingChunks.get(key) === pending) sura.loadingChunks.delete(key);
    }
  }
  return sura;
}

function buildHomeSuraPicker() {
  if (!el.homeSuraList) return;
  const frag = document.createDocumentFragment();
  SURAS.forEach(s => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'home-sura-item';
    item.dataset.sura = s.number;
    item.dataset.search = (s.number + ' ' + s.englishName + ' ' + s.arabicName).toLowerCase();
    item.setAttribute('aria-label', 'Open Surah ' + s.number + ', ' + s.englishName);
    item.innerHTML =
      '<span class="home-sura-number">' + s.number + '</span>' +
      '<span class="home-sura-names"><span class="home-sura-english">' + esc(s.englishName) + '</span>' +
      '<span class="home-sura-meta">' + s.ayaCount + ' ayat</span></span>' +
      '<span class="home-sura-arabic" dir="rtl" lang="ar">' + esc(s.arabicName) + '</span>' +
      '<span class="home-sura-arrow" aria-hidden="true">›</span>';
    frag.appendChild(item);
  });
  el.homeSuraList.replaceChildren(frag);
}

/* ==================================================================
   8. RECITER SELECTS
   ================================================================== */
function buildReciterSelects() {
  const opts = RECITERS.map(r =>
    '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>'
  ).join('');
  el.mobileReciterSelect.innerHTML = opts;
  syncReciterUI();
}
function syncReciterUI() {
  el.mobileReciterSelect.value = state.reciter;
}
function currentReciter() {
  return RECITERS.find(r => r.id === state.reciter) || RECITERS[0];
}

/* ==================================================================
   9. SIDEBAR
   ================================================================== */
function buildSidebar() {
  el.suraList.innerHTML = '';
  const heading = el.suraList.closest('.col')?.querySelector('.col-head');
  if (heading) heading.textContent = 'Sura';
  el.suraSearch.placeholder = 'Search sura…';
  const tabs = el.drawerTabs.querySelectorAll('[data-tab]');
  if (tabs[0]) tabs[0].textContent = 'Sura';
  if (tabs[1]) tabs[1].textContent = 'Aya';
  const frag = document.createDocumentFragment();
  SURAS.forEach(s => {
    const item = document.createElement('div');
    item.className = 'sura-item';
    item.dataset.sura = s.number;
    item.dataset.search = (s.number + ' ' + s.englishName + ' ' + s.arabicName).toLowerCase();
    item.innerHTML = '<span class="sura-num">' + s.number + '</span><span class="sura-names"><span class="en">' + esc(s.englishName) + '</span><span class="ar" dir="rtl">' + esc(s.arabicName) + '</span></span>';
    frag.appendChild(item);
  });
  el.suraList.appendChild(frag);
}
function renderCollectionSidebar() {
  const texts = state.collectionCatalog && Array.isArray(state.collectionCatalog.texts) ? state.collectionCatalog.texts : [];
  const heading = el.suraList.closest('.col')?.querySelector('.col-head');
  const collectionLabel = state.activeCollection === 'duas' ? 'Duas' : 'Ziyarats';
  if (heading) heading.textContent = collectionLabel;
  el.suraSearch.placeholder = 'Search ' + collectionLabel.toLowerCase() + '…';
  const tabs = el.drawerTabs.querySelectorAll('[data-tab]');
  if (tabs[0]) tabs[0].textContent = collectionLabel;
  if (tabs[1]) tabs[1].textContent = 'Lines';
  el.suraList.innerHTML = texts.map((item, index) =>
    '<div class="sura-item' + (state.activeReading && state.activeReading.id === item.id ? ' current' : '') + '" data-collection-text-id="' + esc(item.id) + '" data-search="' + esc((item.title + ' ' + (item.arabicTitle || '')).toLowerCase()) + '">' +
    '<span class="sura-num">' + (index + 1) + '</span><span class="sura-names"><span class="en">' + esc(item.title) + '</span><span class="ar" dir="rtl">' + esc(item.arabicTitle || '') + '</span></span></div>'
  ).join('');
}

function markCurrentSura() {
  el.suraList.querySelectorAll('.sura-item.current').forEach(i => i.classList.remove('current'));
  const selector = isCollectionReading()
    ? '.sura-item[data-collection-text-id="' + state.activeReading.id + '"]'
    : '.sura-item[data-sura="' + state.sura + '"]';
  const item = el.suraList.querySelector(selector);
  if (item) {
    item.classList.add('current');
    item.scrollIntoView({ block: 'nearest' });
  }
}

/* ==================================================================
   10. AYA LIST
   ================================================================== */
function renderAyaList(num) {
  // The collection sidebar owns this pane while its route is active. A delayed
  // Qur’an load from the previous view must never replace saved passages.
  if (window.location.hash === '#/collections') return;
  const s = getCurrentReading();
  if (!s) { el.ayaList.innerHTML = ''; return; }
  const label = isCollectionReading() ? 'lines' : 'ayat';
  const unit = isCollectionReading() ? 'Line' : 'Ayah';
  el.ayaColHead.innerHTML = '<b>' + esc(s.title || s.englishName) + '</b> · ' + s.ayaCount + ' ' + label;
  let html = '';
  for (let number = 1; number <= s.ayaCount; number++) {
    html += '<button class="aya-btn" data-aya="' + number + '" title="Go to ' + unit + ' ' + number + '" aria-label="Go to ' + unit + ' ' + number + '">' +
      '<span class="aya-btn-num">' + number + '</span></button>';
  }
  el.ayaList.innerHTML = html;
  el.ayaList.scrollTop = 0;
}

/* ==================================================================
   11. READER
   ================================================================== */
function recordingActionIcon(name) {
  const paths = {
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"></rect><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"></path>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"></rect>',
    play: '<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"></path>',
    trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"></path>'
  };
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (paths[name] || paths.mic) + '</svg>';
}
function recordingCompareIcon() {
  return '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h3l2-4 4 16 3-12 2 6h4"/><path d="M3 18h18"/></svg>';
}
function setRecordingActionButton(button, icon, label) {
  if (!button) return;
  button.innerHTML = recordingActionIcon(icon);
  button.setAttribute('aria-label', label);
  button.setAttribute('title', label);
  button.dataset.icon = icon;
}

function getReadingHeaderTitle(reading) {
  const language = String(document.documentElement.lang || 'en').toLowerCase().split('-')[0];
  if (language === 'ar') return reading.arabicTitle || reading.arabicName || reading.title || reading.englishName || '';
  return reading.title || reading.englishName || reading.arabicTitle || reading.arabicName || '';
}

async function downloadCollectionText(reading, button) {
  if (!reading || !reading.collection || !reading.id) return;
  const status = el.reader.querySelector('[data-reading-download-status]');
  button.disabled = true;
  if (status) status.textContent = 'Preparing the complete reading…';
  try {
    for (const chunk of reading.chunks || []) {
      await ensureCollectionSectionLoaded(reading, chunk.start);
    }
    const output = [reading.title || reading.id, ''];
    for (const line of reading.ayas) {
      if (!line) continue;
      output.push(String(line.ayaNum) + '. ' + (line.arabic_text || ''));
      if (line.translation_group_start !== false) {
        const translation = line.translation_group || line;
        if (translation.transliteration) output.push(translation.transliteration);
        if (translation.english_text) output.push(translation.english_text);
        if (translation.urdu_text) output.push(translation.urdu_text);
        if (translation.persian_text) output.push(translation.persian_text);
      }
      output.push('');
    }
    if (reading.attribution) output.push('Source and attribution', reading.attribution);
    if (reading.source && reading.source.url) output.push('Source: ' + reading.source.url);
    const blob = new Blob(['\uFEFF' + output.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = reading.id + '.txt';
    anchor.hidden = true;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (status) status.textContent = 'Text copy downloaded.';
    toast('Downloaded ' + (reading.title || reading.id) + ' as a text file.');
  } catch (error) {
    if (status) status.textContent = 'Download failed: ' + (error.message || 'unknown error');
    toast('Reading download failed: ' + (error.message || 'unknown error'));
  } finally {
    button.disabled = false;
  }
}

function renderSura(restoreScrollTop) {
  const s = getCurrentReading();
  if (!s) return;
  const collectionMode = isCollectionReading();
  const title = getReadingHeaderTitle(s);
  let sourceUrl = '';
  if (collectionMode && s.source && s.source.url) {
    try { const parsed = new URL(s.source.url); if (parsed.protocol === 'https:') sourceUrl = parsed.href; } catch (_) {}
  }
  let html = '<div class="sura-heading">' +
    (collectionMode ? '<button type="button" class="reader-back-catalog" data-back-catalog>← Back to ' + (state.activeCollection === 'duas' ? 'Duas' : 'Ziyarats') + '</button>' : '') +
    '<div class="reader-heading-row"><h1>' + esc(title) + '</h1>' +
    (collectionMode ? '<button type="button" class="sura-download-btn" data-download-reading title="Download this reading as a text file" aria-label="Download ' + esc(title) + ' as a text file"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M5 17v3h14v-3"/></svg></button>' : '<button type="button" class="sura-download-btn" data-download-sura="' + s.number + '" title="Download Surah audio for offline playback" aria-label="Download Surah audio for offline playback"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M5 17v3h14v-3"/></svg></button>') +
    '</div>' +
    (collectionMode ? '<span class="sura-download-status" data-reading-download-status role="status" aria-live="polite"></span>' : '<span class="sura-download-status" data-download-status="' + s.number + '" role="status" aria-live="polite"></span>') +
    (collectionMode && (s.attribution || sourceUrl) ? '<details class="reading-attribution"><summary>Source &amp; attribution</summary>' + (s.attribution ? '<p>' + esc(s.attribution) + '</p>' : '') + (sourceUrl ? '<a href="' + esc(sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc((s.source && s.source.label) || 'Open source') + '</a>' : '') + '</details>' : '') +
    '</div>';
  let previousTranslationGroup = null;
  let previousVisibleLine = 0;
  for (const v of s.ayas) {
    if (!v) continue;
    const groupId = v.translation_group_id || v.source_record_id || null;
    const contiguousWithPrevious = previousVisibleLine === v.ayaNum - 1;
    const showGroupTranslation = !collectionMode || v.translation_group_start !== false || !contiguousWithPrevious || (!!groupId && groupId !== previousTranslationGroup);
    previousTranslationGroup = groupId;
    previousVisibleLine = v.ayaNum;
    const translation = v.translation_group || v;
    const id = collectionMode ? 'reading-section-' + v.ayaNum : getAyahElementId(state.sura, v.ayaNum);
    html += '<article class="aya" id="' + id + '" ' +
      (collectionMode ? 'data-collection="' + esc(state.activeCollection) + '" data-reading-id="' + esc(s.id) + '" ' : 'data-surah="' + state.sura + '" data-ayah="' + v.ayaNum + '" ') +
      'data-aya="' + v.ayaNum + '">' +
      '<div class="aya-top"><span class="aya-num">' + v.ayaNum + '</span></div>' +
      '<div class="arabic" dir="rtl" lang="ar">' + esc(v.arabic_text || '') + '</div>' +
      (showGroupTranslation ?
        ((collectionMode && v.translation_group_line_count > 1 ? '<div class="translation-group-note">Phrase group · lines ' + v.ayaNum + '–' + (v.ayaNum + v.translation_group_line_count - 1) + '</div>' : '') +
        '<div class="translit">' + esc(translation.transliteration || '') + '</div>' +
        '<div class="english">' + esc(translation.english_text || '') + '</div>' +
        '<div class="urdu" dir="rtl" lang="ur">' + esc(translation.urdu_text || '') + '</div>' +
        '<div class="persian" dir="rtl" lang="fa">' + esc(translation.persian_text || '') + '</div>') : '') +
      (translation.meaning || translation.word_meanings ? '<details class="aya-meaning"><summary>Word meanings &amp; reflection</summary><div>' + esc(typeof (translation.meaning || translation.word_meanings) === 'string' ? (translation.meaning || translation.word_meanings) : JSON.stringify(translation.meaning || translation.word_meanings)) + '</div></details>' : '') +
      '<div class="aya-recording" data-recording-for="' + v.ayaNum + '">' +
        (collectionMode ? '' : '<button type="button" class="aya-ustad-btn recording-icon-btn" data-play-ustad="' + v.ayaNum + '" aria-label="Play Ustad recitation" title="Ustad">' + recordingActionIcon('play') + '</button>') +
        '<button type="button" class="aya-record-btn recording-icon-btn" data-record-aya="' + v.ayaNum + '" aria-label="Record voice" title="Record">' + recordingActionIcon('mic') + '</button>' +
        '<button type="button" class="aya-play-recording recording-icon-btn" data-play-recording="' + v.ayaNum + '" aria-label="Play student recording" title="Student" hidden>' + recordingActionIcon('play') + '</button>' +
        (collectionMode ? '' : '<button type="button" class="aya-compare-btn recording-icon-btn" data-compare-aya="' + v.ayaNum + '" aria-label="Compare voices" title="Compare" hidden>' + recordingCompareIcon() + '</button>') +
        '<button type="button" class="aya-delete-recording recording-icon-btn" data-delete-recording="' + v.ayaNum + '" aria-label="Delete recording" title="Delete recording" hidden>' + recordingActionIcon('trash') + '</button>' +
        '<div class="recording-waveform" data-record-waveform="' + v.ayaNum + '" role="img" aria-label="Live microphone audio level" hidden>' + Array.from({ length: 28 }, () => '<span></span>').join('') + '</div>' +
        '<span class="aya-record-status" data-record-status="' + v.ayaNum + '" aria-live="polite"></span>' +
      '</div></article>';
  }
  el.reader.innerHTML = html;
  el.reader.scrollTop = Number.isFinite(restoreScrollTop) ? restoreScrollTop : 0;
  refreshRecordingControls(getCurrentRecordingIdentity());
}

/* ==================================================================
   12. DISPLAY TOGGLES
   ================================================================== */
function applyDisplayClasses() {
  el.reader.classList.toggle('hide-translit', !state.showTranslit);
  el.reader.classList.toggle('hide-english', !state.showEnglish);
  el.reader.classList.toggle('hide-urdu', !state.showUrdu);
  el.reader.classList.toggle('hide-persian', !state.showPersian);
}

function applyFontSizes() {
  if (!el.reader) return;
  el.reader.style.setProperty('--arabic-font-size', state.fontSizes.arabic + 'px');
  el.reader.style.setProperty('--transliteration-font-size', state.fontSizes.transliteration + 'px');
  el.reader.style.setProperty('--english-font-size', state.fontSizes.english + 'px');
  el.reader.style.setProperty('--urdu-font-size', state.fontSizes.urdu + 'px');
  el.reader.style.setProperty('--persian-font-size', state.fontSizes.persian + 'px');
}

function syncFontSizeControls() {
  const controls = [
    ['arabic', el.fontSizeArabic, el.fontSizeArabicValue],
    ['transliteration', el.fontSizeTransliteration, el.fontSizeTransliterationValue],
    ['english', el.fontSizeEnglish, el.fontSizeEnglishValue],
    ['urdu', el.fontSizeUrdu, el.fontSizeUrduValue],
    ['persian', el.fontSizePersian, el.fontSizePersianValue]
  ];
  for (const [key, input, output] of controls) {
    if (!input || !output) continue;
    input.value = String(state.fontSizes[key]);
    output.textContent = state.fontSizes[key] + ' px';
  }
  applyFontSizes();
}

function syncDisplayTogglesUI() {
  el.toggleTranslit.checked = state.showTranslit;
  el.toggleEnglish.checked = state.showEnglish;
  el.toggleUrdu.checked = state.showUrdu;
  el.togglePersian.checked = state.showPersian;
  el.mobileToggleBismillah.checked = state.playBismillah;
  el.playbackSpeed.value = String(state.playbackSpeed);
  el.playbackSpeedValue.textContent = Number(state.playbackSpeed.toFixed(2)).toString() + '×';
  if (el.themeSelect) el.themeSelect.value = state.theme;
  syncFontSizeControls();
}

/* ==================================================================
   13. UI SYNC
   ================================================================== */
function isAndroidNativeApp() {
  const capacitor = window.Capacitor;
  return Boolean(capacitor && typeof capacitor.getPlatform === 'function' && capacitor.getPlatform() === 'android');
}

function scrollAyaCardIntoView(card) {
  if (!card || !el.reader) return;

  // Use the actual visible header boundary rather than a device-specific
  // constant. The header can change height across breakpoints and safe areas.
  const header = window.matchMedia('(max-width: 900px)').matches
    ? document.querySelector('.mobile-header')
    : document.querySelector('.topbar');
  const readerRect = el.reader.getBoundingClientRect();
  const headerRect = header && window.getComputedStyle(header).display !== 'none'
    ? header.getBoundingClientRect()
    : null;
  const visibleTop = Math.max(
    readerRect.top,
    headerRect ? headerRect.bottom : readerRect.top
  );
  const cardRect = card.getBoundingClientRect();
  const gap = 12;
  const targetTop = el.reader.scrollTop + cardRect.top - visibleTop - gap;

  // Keep movement inside the reader viewport so the document and WebView
  // remain stationary while the focused card clears the visible header.
  el.reader.scrollTo({
    top: Math.max(0, targetTop),
    behavior: 'smooth'
  });
}

function updateAyaUI(scrollReader) {
  const s = getCurrentReading();
  if (!s) return;
  el.reader.querySelectorAll('.aya.active').forEach(n => n.classList.remove('active'));
  const card = document.getElementById(getCurrentReaderElementId(state.aya));
  if (card) {
    card.classList.add('active');
    if (scrollReader !== false) scrollAyaCardIntoView(card);
  }
  el.ayaList.querySelectorAll('.aya-btn.active').forEach(b => b.classList.remove('active'));
  const btn = el.ayaList.querySelector('.aya-btn[data-aya="' + state.aya + '"]');
  if (btn) { btn.classList.add('active'); btn.scrollIntoView({ block: 'nearest' }); }
  markCurrentSura();
  const unit = isCollectionReading() ? 'Line' : 'Aya';
  const line = getReadingHeaderTitle(s) + '  ·  ' + unit + ' ' + state.aya + ' / ' + s.ayaCount;
  el.nowPlaying.textContent = line;
  showMobileHeader();
  updateStatus();
}

function showMobileHeader() {
  const s = getCurrentReading();
  if (!s) return;
  const domain = state.activeCollection === 'duas' ? 'Dua' : state.activeCollection === 'ziyarats' ? 'Ziyarat' : 'Qur’an';
  el.mobHdrSura.textContent = domain;
  el.mobHdrSub.hidden = true;
  el.mobHdrSub.textContent = '';
}

function updateStatus() {
  let txt = '';
  const unit = isCollectionReading() ? 'Line' : 'Aya';
  if (state.repeatMode === 'single') {
    const total = state.singleCount === 0 ? '∞' : state.singleCount;
    txt = unit + ' repeat ' + state.singleCounter + ' / ' + total;

  } else if (state.repeatMode === 'range') {
    const total = state.rangeCount === 0 ? '∞' : state.rangeCount;
    const shownLoop = state.rangeCount === 0
      ? (state.rangeLoops + 1)
      : Math.min(state.rangeLoops + 1, state.rangeCount);

    txt = 'Range ' + state.rangeFrom + '–' + state.rangeTo;
    if (state.repeatEach) {
      const eachDone = Math.min(state.ayaInner + 1, state.repeatEachCount);
      txt += '  ·  ' + unit.toLowerCase() + ' ' + eachDone + '/' + state.repeatEachCount;
    }
    txt += '  ·  loop ' + shownLoop + '/' + total;
  }

  if (repeatEls.status) repeatEls.status.textContent = txt;
  if (el.mobileStatus) el.mobileStatus.textContent = txt;

  // the repeat icon button in the mobile player becomes highlighted when a repeat mode is active
  if (el.btnRepeatSettings) {
    el.btnRepeatSettings.classList.toggle('active', state.repeatMode !== 'none');
  }
}

function updateOpts() {
  if (!repeatEls.optSingle) return;
  repeatEls.optSingle.classList.toggle('show', state.repeatMode === 'single');
  repeatEls.optRange.classList.toggle('show', state.repeatMode === 'range');
  repeatEls.repeatEachWrap.classList.toggle('show', state.repeatEach);
}

function syncRangeInputs() {
  const s = getCurrentReading();
  if (!s) return;
  const total = s.ayaCount;
  repeatEls.rangeFrom.max = total;
  repeatEls.rangeTo.max = total;

  if (state.rangeTo > total) state.rangeTo = total;
  if (state.rangeTo < 1) state.rangeTo = 1;
  if (state.rangeFrom > total) state.rangeFrom = total;
  if (state.rangeFrom < 1) state.rangeFrom = 1;
  // Keep the endpoints independent while the user edits them.
  repeatEls.rangeFrom.value = state.rangeFrom;
  repeatEls.rangeTo.value = state.rangeTo;
}

function resetCounters() {
  state.singleCounter = 0;
  state.rangeLoops = 0;
  state.ayaInner = 0;
}

/* ==================================================================
   14. PLAYBACK ENGINE
   ================================================================== */
function trackUrl(sura, aya) {
  // Git LFS media endpoint serves the actual public MP3 rather than the small LFS pointer file.
  return 'https://media.githubusercontent.com/media/mahashemi/QuranMemorizer/main/' +
    currentReciter().dir + '/' + pad3(sura) + pad3(aya) + '.mp3';
}

/* Recordings prefer app-private native files or user-authorized folders; IndexedDB remains the web fallback. */
const RECORDINGS_DB = 'quranMemorizerRecordings';
const RECORDINGS_STORE = 'ayah-recordings';
const RECITATION_STORE = 'recitation-audio';
const RECORDING_FOLDER_SETTING = 'recordingsParentFolder';
let recordingsDbPromise;
let activeRecorder = null;
let activeRecordingKey = null;
let activeRecordingChunks = [];
let playbackRequestId = 0;
let playbackMode = 'idle'; // idle | sequence | preview
let activePlaylist = null;
let activePlaylistIndex = 0;
let activePlaylistLine = 1;
let playlistRepeatCount = 0;
let activeRecordingObjectUrl = null;
let activeRecitationObjectUrl = null;
let activeSurahDownload = null;
let recordingAudioContext = null;
let recordingAnalyser = null;
let recordingWaveFrame = null;
let recordingStorageMode = 'needs-folder-choice'; // native | folder | folder-needs-permission | needs-folder-choice | browser
let recordingsParentHandle = null;
let folderRecordingIndex = new Map();
let browserFallbackRecordingKeys = new Set();
let recordingStorageReadyPromise = null;
let nativeRecordingStoragePromise = null;
let recordingArchiveModulePromise = null;

const supportsRecordingFolderAccess = () => window.isSecureContext === true
  && typeof window.showDirectoryPicker === 'function';

function openRecordingsDb() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('Browser-local recording storage is not supported here.'));
  if (!recordingsDbPromise) {
    recordingsDbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(RECORDINGS_DB, 3);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(RECORDINGS_STORE)) {
          db.createObjectStore(RECORDINGS_STORE, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(RECITATION_STORE)) {
          db.createObjectStore(RECITATION_STORE, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open local recording storage.'));
    });
  }
  return recordingsDbPromise;
}

async function getNativeRecordingStorage() {
  if (!nativeRecordingStoragePromise) {
    nativeRecordingStoragePromise = (async () => {
      const capacitor = window.Capacitor;
      if (!capacitor || typeof capacitor.isNativePlatform !== 'function' || !capacitor.isNativePlatform()) return null;
      try {
        await import(APP_SCRIPT_URL ? new URL('./native-storage-adapter.js', APP_SCRIPT_URL).href : './static/js/native-storage-adapter.js');
        const adapter = window.QuranMemorizerNativeStorage;
        return adapter && adapter.available ? adapter : null;
      } catch (error) {
        console.error('Native recording storage adapter could not be loaded.', error);
        return null;
      }
    })();
  }
  return nativeRecordingStoragePromise;
}

async function getRecordingFolderSetting() {
  const db = await openRecordingsDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction('settings', 'readonly').objectStore('settings').get(RECORDING_FOLDER_SETTING);
    request.onsuccess = () => resolve(request.result && request.result.handle ? request.result.handle : null);
    request.onerror = () => reject(request.error || new Error('Could not read recordings-folder settings.'));
  });
}

async function saveRecordingFolderSetting(handle) {
  const db = await openRecordingsDb();
  return new Promise((resolve, reject) => {
    const store = db.transaction('settings', 'readwrite').objectStore('settings');
    const request = handle
      ? store.put({ key: RECORDING_FOLDER_SETTING, handle: handle })
      : store.delete(RECORDING_FOLDER_SETTING);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error || new Error('Could not save recordings-folder settings.'));
  });
}

function recitationKey(sura, aya) { return 'minshawi_murattal:' + sura + ':' + aya; }

async function getCachedRecitation(sura, aya) {
  const nativeStorage = await getNativeRecordingStorage();
  if (nativeStorage && typeof nativeStorage.readRecitation === 'function') {
    const nativeRecord = await nativeStorage.readRecitation(sura, aya);
    if (nativeRecord && nativeRecord.blob instanceof Blob && nativeRecord.blob.size > 0) return nativeRecord;
  }
  const db = await openRecordingsDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(RECITATION_STORE, 'readonly').objectStore(RECITATION_STORE).get(recitationKey(sura, aya));
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error('Could not read downloaded recitation.'));
  });
}

async function saveCachedRecitation(sura, aya, blob) {
  const nativeStorage = await getNativeRecordingStorage();
  if (nativeStorage && typeof nativeStorage.writeRecitation === 'function') {
    return nativeStorage.writeRecitation(sura, aya, blob);
  }
  const db = await openRecordingsDb();
  const record = { key: recitationKey(sura, aya), sura, aya, reciter: 'minshawi_murattal', blob, size: blob.size, savedAt: Date.now(), storage: 'browser' };
  return new Promise((resolve, reject) => {
    const request = db.transaction(RECITATION_STORE, 'readwrite').objectStore(RECITATION_STORE).put(record);
    request.onsuccess = () => resolve(record);
    request.onerror = () => reject(request.error || new Error('Could not save downloaded recitation. Device storage may be full.'));
  });
}

async function downloadSurahAudio(sura, button) {
  const surah = SURA_BY_NUM[sura];
  if (!surah) return;
  const status = el.reader.querySelector('[data-download-status="' + sura + '"]');
  if (activeSurahDownload) {
    if (activeSurahDownload.sura === sura) {
      activeSurahDownload.cancelled = true;
      button.setAttribute('aria-label', 'Cancelling Surah audio download');
      button.title = 'Cancelling download';
      if (status) status.textContent = 'Cancelling download…';
      return;
    }
    toast('Please wait for the current Surah download to finish or cancel it first.');
    return;
  }
  const job = { sura, cancelled: false };
  activeSurahDownload = job;
  button.disabled = false;
  button.setAttribute('aria-label', 'Cancel Surah audio download');
  button.title = 'Cancel download';
  let completed = 0;
  let bytes = 0;
  try {
    await ensureSuraLoaded(surah, 1, true);
    for (const ayah of surah.ayas) {
      if (!ayah) continue;
      if (job.cancelled) break;
      const existing = await getCachedRecitation(sura, ayah.ayaNum);
      if (existing && existing.blob instanceof Blob && existing.blob.size > 0) {
        completed++;
        bytes += existing.blob.size;
      } else {
        const response = await fetch(trackUrl(sura, ayah.ayaNum), { cache: 'no-store' });
        if (!response.ok) throw new Error('Ayah ' + ayah.ayaNum + ' download failed (HTTP ' + response.status + ').');
        const blob = await response.blob();
        if (blob.size < 100 || (blob.type && !blob.type.startsWith('audio/') && blob.type !== 'application/octet-stream')) {
          throw new Error('Ayah ' + ayah.ayaNum + ' did not return a valid audio file.');
        }
        const header = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
        const isMp3 = (header[0] === 0x49 && header[1] === 0x44 && header[2] === 0x33) ||
          (header[0] === 0xff && (header[1] & 0xe0) === 0xe0);
        if (!isMp3) throw new Error('Ayah ' + ayah.ayaNum + ' response was not an MP3. Check the public audio source.');
        await saveCachedRecitation(sura, ayah.ayaNum, blob);
        completed++;
        bytes += blob.size;
      }
      if (status) status.textContent = 'Downloaded ' + completed + ' / ' + surah.ayaCount + ' ayat';
    }
    if (job.cancelled) {
      if (status) status.textContent = 'Paused after ' + completed + ' / ' + surah.ayaCount + ' ayat. Download again to resume.';
    } else {
      if (status) status.textContent = 'Ready offline · ' + completed + ' ayat · ' + (bytes / (1024 * 1024)).toFixed(1) + ' MB';
      toast(surah.englishName + ' is ready for offline playback.');
    }
  } catch (error) {
    if (status) status.textContent = 'Download stopped: ' + (error.message || 'unknown error');
    toast('Surah download stopped: ' + (error.message || 'unknown error'));
  } finally {
    if (activeSurahDownload === job) activeSurahDownload = null;
    if (button.isConnected) {
      button.disabled = false;
      button.setAttribute('aria-label', 'Download Surah audio for offline playback');
      button.title = 'Download Surah audio for offline playback';
    }
  }
}

function normalizeRecordingIdentity(sura, aya) {
  if (sura && typeof sura === 'object') {
    if (sura.collection) {
      const identity = { collection: String(sura.collection), readingId: String(sura.readingId), section: Number(aya ?? sura.section) };
      if (!['duas', 'ziyarats'].includes(identity.collection) || !/^[a-z0-9-]+$/i.test(identity.readingId) || !Number.isInteger(identity.section) || identity.section < 1 || identity.section > 1000) {
        throw new Error('Invalid collection recording identity.');
      }
      return identity;
    }
    return { sura: Number(sura.sura), aya: Number(aya ?? sura.aya) };
  }
  return { sura: Number(sura), aya: Number(aya) };
}
function recordingIdentityKey(sura, aya) {
  const identity = normalizeRecordingIdentity(sura, aya);
  return identity.collection
    ? 'collection:' + identity.collection + ':' + identity.readingId + ':' + identity.section
    : identity.sura + ':' + identity.aya;
}
function recordingFolderKey(sura, aya) {
  const identity = normalizeRecordingIdentity(sura, aya);
  return identity.collection
    ? 'collection:' + identity.collection + ':' + identity.readingId
    : 'surah:' + identity.sura;
}
function recordingUnitNumber(sura, aya) {
  const identity = normalizeRecordingIdentity(sura, aya);
  return identity.collection ? identity.section : identity.aya;
}
function getCurrentRecordingIdentity(aya) {
  if (state.activeCollection && state.activeReading) {
    return { collection: state.activeCollection, readingId: state.activeReading.id, section: Number(aya ?? state.aya) };
  }
  return { sura: Number(state.sura), aya: Number(aya ?? state.aya) };
}
async function getBrowserRecording(sura, aya) {
  const identity = normalizeRecordingIdentity(sura, aya);
  const key = recordingIdentityKey(identity);
  const db = await openRecordingsDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(RECORDINGS_STORE, 'readonly').objectStore(RECORDINGS_STORE).get(key);
    request.onsuccess = () => {
      const record = request.result || null;
      if (record) record.storage = 'browser';
      resolve(record);
    };
    request.onerror = () => reject(request.error || new Error('Could not read recording.'));
  });
}

async function getAllBrowserRecordings() {
  const db = await openRecordingsDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(RECORDINGS_STORE, 'readonly').objectStore(RECORDINGS_STORE).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error('Could not list local recordings.'));
  });
}

async function saveBrowserRecording(sura, aya, blob) {
  const identity = normalizeRecordingIdentity(sura, aya);
  const key = recordingIdentityKey(identity);
  const audioBlob = blob || (aya instanceof Blob ? aya : null);
  if (!audioBlob) throw new Error('No recording audio was supplied.');
  const db = await openRecordingsDb();
  return new Promise((resolve, reject) => {
    const record = { key, ...identity, blob: audioBlob, mimeType: audioBlob.type || 'audio/webm', updatedAt: Date.now(), storage: 'browser' };
    const request = db.transaction(RECORDINGS_STORE, 'readwrite').objectStore(RECORDINGS_STORE).put(record);
    request.onsuccess = () => {
      if (recordingStorageMode !== 'browser' && recordingStorageMode !== 'needs-folder-choice') browserFallbackRecordingKeys.add(record.key);
      resolve(record);
    };
    request.onerror = () => reject(request.error || new Error('Could not save recording.'));
  });
}

async function deleteBrowserRecording(sura, aya) {
  const key = recordingIdentityKey(sura, aya);
  const db = await openRecordingsDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(RECORDINGS_STORE, 'readwrite').objectStore(RECORDINGS_STORE).delete(key);
    request.onsuccess = () => { browserFallbackRecordingKeys.delete(key); resolve(); };
    request.onerror = () => reject(request.error || new Error('Could not delete recording.'));
  });
}

function isNotFoundError(error) {
  return !!error && (error.name === 'NotFoundError' || /not found|does not exist/i.test(String(error.message || error)));
}

function recordingExtension(mimeType) {
  const type = String(mimeType || '').toLowerCase();
  if (type.includes('mp4') || type.includes('m4a')) return 'm4a';
  if (type.includes('ogg')) return 'ogg';
  if (type.includes('wav')) return 'wav';
  if (type.includes('aac')) return 'aac';
  return 'webm';
}

function recordingExtensions() {
  return ['webm', 'm4a', 'mp4', 'ogg', 'wav', 'aac'];
}

function recordingMimeForExtension(ext) {
  return ({ webm: 'audio/webm', m4a: 'audio/mp4', mp4: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', aac: 'audio/aac' })[ext] || 'application/octet-stream';
}

function recordingSuraFolderName(sura, aya) {
  const identity = normalizeRecordingIdentity(sura, aya);
  if (identity.collection) return 'collection-' + identity.collection + '-' + identity.readingId;
  const name = SURA_ENGLISH[identity.sura - 1] || ('Surah ' + identity.sura);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return 'surah-' + pad3(identity.sura) + '-' + (slug || 'unknown');
}

async function getConnectedRecordingDirectories(create) {
  if (!recordingsParentHandle) throw new Error('Reconnect your recordings folder in Settings before using your saved files.');
  let permission = await recordingsParentHandle.queryPermission({ mode: 'readwrite' });
  if (permission !== 'granted') {
    throw new Error('Permission to your recordings folder has expired. Reconnect it in Settings.');
  }
  const appDirectory = await recordingsParentHandle.getDirectoryHandle('QuranMemorizer', { create: create !== false });
  const recordingsDirectory = await appDirectory.getDirectoryHandle('recordings', { create: create !== false });
  return { appDirectory, recordingsDirectory };
}

async function getFolderRecordingDirectory(sura, aya) {
  const identity = normalizeRecordingIdentity(sura, aya);
  const folderKey = recordingFolderKey(identity);
  if (folderRecordingIndex.has(folderKey)) return folderRecordingIndex.get(folderKey);
  const lookup = (async () => {
    const dirs = await getConnectedRecordingDirectories(false);
    let directory;
    try {
      directory = await dirs.recordingsDirectory.getDirectoryHandle(recordingSuraFolderName(identity), { create: false });
    } catch (error) {
      if (isNotFoundError(error)) return { directory: null, files: new Map() };
      throw error;
    }
    const files = new Map();
    const prefix = identity.collection ? 'passage' : 'ayah';
    for await (const [name, handle] of directory.entries()) {
      if (handle.kind !== 'file') continue;
      const match = name.match(new RegExp('^' + prefix + '-(\\d{3})\\.(webm|m4a|mp4|ogg|wav|aac)$', 'i'));
      if (match) files.set(Number(match[1]), { name, ext: match[2].toLowerCase() });
    }
    return { directory, files };
  })();
  folderRecordingIndex.set(folderKey, lookup);
  try { return await lookup; }
  catch (error) { folderRecordingIndex.delete(folderKey); throw error; }
}

async function getFolderRecording(sura, aya) {
  const identity = normalizeRecordingIdentity(sura, aya);
  const number = identity.collection ? identity.section : identity.aya;
  const indexed = await getFolderRecordingDirectory(identity);
  if (!indexed.directory) return null;
  const fileInfo = indexed.files.get(number);
  if (!fileInfo) return null;
  const handle = await indexed.directory.getFileHandle(fileInfo.name, { create: false });
  const file = await handle.getFile();
  return {
    key: recordingIdentityKey(identity), ...identity, blob: file,
    mimeType: file.type || recordingMimeForExtension(fileInfo.ext),
    fileName: fileInfo.name, updatedAt: file.lastModified, storage: 'folder'
  };
}

async function writeFolderRecording(sura, aya, blob) {
  const identity = normalizeRecordingIdentity(sura, aya);
  const number = identity.collection ? identity.section : identity.aya;
  const dirs = await getConnectedRecordingDirectories(true);
  const directory = await dirs.recordingsDirectory.getDirectoryHandle(recordingSuraFolderName(identity), { create: true });
  const ext = recordingExtension(blob.type);
  const prefix = identity.collection ? 'passage-' : 'ayah-';
  const fileName = prefix + pad3(number) + '.' + ext;
  const fileHandle = await directory.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
  folderRecordingIndex.delete(recordingFolderKey(identity));
  for (const oldExt of recordingExtensions()) {
    if (oldExt === ext) continue;
    try { await directory.removeEntry(prefix + pad3(number) + '.' + oldExt); }
    catch (error) { if (!isNotFoundError(error)) throw error; }
  }
  try {
    await updateFolderManifest(dirs.recordingsDirectory, identity, null, fileName, blob.type || 'audio/' + ext, blob.size);
  } catch (manifestError) {
    console.warn('Could not update the recordings manifest.', manifestError);
  }
  return {
    key: recordingIdentityKey(identity), ...identity, blob, mimeType: blob.type || 'audio/' + ext,
    fileName, updatedAt: Date.now(), storage: 'folder'
  };
}

async function updateFolderManifest(recordingsDirectory, sura, aya, fileName, mimeType, size) {
  const identity = normalizeRecordingIdentity(sura, aya);
  const key = recordingIdentityKey(identity);
  const manifestName = 'manifest.json';
  let manifest = { schemaVersion: 1, app: 'QuranMemorizer', updatedAt: Date.now(), recordings: [] };
  try {
    const handle = await recordingsDirectory.getFileHandle(manifestName, { create: false });
    manifest = JSON.parse(await (await handle.getFile()).text());
    if (!Array.isArray(manifest.recordings)) manifest.recordings = [];
  } catch (error) {
    if (!isNotFoundError(error)) throw error;
  }
  manifest.recordings = manifest.recordings.filter(item => item.key !== key);
  manifest.recordings.push({ key, ...identity, fileName, folder: recordingSuraFolderName(identity), mimeType, size, updatedAt: Date.now() });
  manifest.updatedAt = Date.now();
  const manifestHandle = await recordingsDirectory.getFileHandle(manifestName, { create: true });
  const writable = await manifestHandle.createWritable();
  await writable.write(JSON.stringify(manifest, null, 2));
  await writable.close();
}

async function removeFolderRecording(sura, aya) {
  const identity = normalizeRecordingIdentity(sura, aya);
  const number = identity.collection ? identity.section : identity.aya;
  const prefix = identity.collection ? 'passage-' : 'ayah-';
  const dirs = await getConnectedRecordingDirectories(false);
  folderRecordingIndex.delete(recordingFolderKey(identity));
  let directory;
  try {
    directory = await dirs.recordingsDirectory.getDirectoryHandle(recordingSuraFolderName(identity), { create: false });
  } catch (error) {
    if (isNotFoundError(error)) return;
    throw error;
  }
  for (const ext of recordingExtensions()) {
    try { await directory.removeEntry(prefix + pad3(number) + '.' + ext); }
    catch (error) { if (!isNotFoundError(error)) throw error; }
  }
  try {
    const handle = await dirs.recordingsDirectory.getFileHandle('manifest.json', { create: false });
    const manifest = JSON.parse(await (await handle.getFile()).text());
    if (Array.isArray(manifest.recordings)) {
      manifest.recordings = manifest.recordings.filter(item => item.key !== recordingIdentityKey(identity));
      manifest.updatedAt = Date.now();
      const writable = await (await dirs.recordingsDirectory.getFileHandle('manifest.json', { create: true })).createWritable();
      await writable.write(JSON.stringify(manifest, null, 2));
      await writable.close();
    }
  } catch (error) {
    if (!isNotFoundError(error)) throw error;
  }
}

async function migrateBrowserRecordingsToFolder() {
  if (recordingStorageMode !== 'folder') return 0;
  const records = await getAllBrowserRecordings();
  let copied = 0;
  browserFallbackRecordingKeys = new Set();
  for (const record of records) {
    if (!record || !record.blob) continue;
    const identity = normalizeRecordingIdentity(record);
    if (!identity.collection && (!Number.isInteger(identity.sura) || !Number.isInteger(identity.aya) || identity.sura < 1 || identity.sura > 114 || identity.aya < 1)) continue;
    const key = record.key || recordingIdentityKey(identity);
    browserFallbackRecordingKeys.add(key);
    try {
      const existing = await getFolderRecording(identity);
      if (!existing) {
        await writeFolderRecording(identity, null, record.blob);
        copied++;
      }
    } catch (migrationError) {
      browserFallbackRecordingKeys.add(key);
      console.warn('Could not migrate browser recording ' + key + '.', migrationError);
    }
  }
  return copied;
}

async function migrateBrowserRecordingsToNative(native) {
  const records = await getAllBrowserRecordings();
  browserFallbackRecordingKeys = new Set();
  let copied = 0;
  for (const record of records) {
    if (!record || !record.blob) continue;
    const identity = normalizeRecordingIdentity(record);
    if (!identity.collection && (!Number.isInteger(identity.sura) || !Number.isInteger(identity.aya) || identity.sura < 1 || identity.sura > 114 || identity.aya < 1)) continue;
    const key = record.key || recordingIdentityKey(identity);
    browserFallbackRecordingKeys.add(key);
    try {
      const existing = await native.read(identity);
      if (!existing) {
        await native.write(identity, null, record.blob);
        copied++;
      }
    } catch (migrationError) {
      console.warn('Could not migrate Android browser recording ' + key + '.', migrationError);
    }
  }
  return copied;
}

async function initializeRecordingStorage() {
  const capacitor = window.Capacitor;
  const nativeRuntime = !!(capacitor && typeof capacitor.isNativePlatform === 'function' && capacitor.isNativePlatform());
  const native = await getNativeRecordingStorage();
  if (native) {
    recordingStorageMode = 'native';
    try {
      await migrateBrowserRecordingsToNative(native);
    } catch (migrationError) {
      // Native files remain the primary storage; this scan only preserves legacy data.
      console.warn('Could not scan legacy browser recordings for migration.', migrationError);
    }
    updateRecordingStorageUI();
    return;
  }
  if (nativeRuntime) {
    recordingStorageMode = 'native-fallback';
    updateRecordingStorageUI();
    return;
  }
  if (!supportsRecordingFolderAccess()) {
    recordingStorageMode = 'browser';
    updateRecordingStorageUI();
    return;
  }
  try {
    recordingsParentHandle = await getRecordingFolderSetting();
    if (!recordingsParentHandle) {
      recordingStorageMode = 'needs-folder-choice';
    } else {
      const permission = await recordingsParentHandle.queryPermission({ mode: 'readwrite' });
      if (permission === 'granted') {
        recordingStorageMode = 'folder';
        await getConnectedRecordingDirectories(true);
        try {
          await migrateBrowserRecordingsToFolder();
        } catch (migrationError) {
          // The connected folder remains usable even if old browser data could
          // not be copied (for example, because IndexedDB is unavailable).
          console.warn('Browser recording migration was skipped.', migrationError);
        }
      } else {
        recordingStorageMode = 'folder-needs-permission';
      }
    }
  } catch (error) {
    console.warn('Could not restore recordings-folder access.', error);
    recordingStorageMode = recordingsParentHandle ? 'folder-needs-permission' : 'browser';
  }
  updateRecordingStorageUI();
}

function ensureRecordingStorageInitialized() {
  if (!recordingStorageReadyPromise) recordingStorageReadyPromise = initializeRecordingStorage();
  return recordingStorageReadyPromise;
}

function updateRecordingStorageUI() {
  const status = el.recordingStorageStatus;
  const connectButton = el.btnConnectRecordingFolder;
  const browserButton = el.btnUseBrowserStorage;
  const archiveActions = el.recordingArchiveActions;
  if (archiveActions) archiveActions.hidden = recordingStorageMode === 'native' || recordingStorageMode === 'native-fallback';
  if (el.btnImportRecordings) el.btnImportRecordings.disabled = recordingStorageMode === 'folder-needs-permission' || recordingStorageMode === 'needs-folder-choice';
  if (el.btnExportRecordings) el.btnExportRecordings.disabled = recordingStorageMode === 'folder-needs-permission';
  if (!status) return;
  const folderSupported = supportsRecordingFolderAccess();
  if (recordingStorageMode === 'native') {
    status.textContent = 'Saved as audio files in this app’s private storage. No folder selection or cloud account is needed.';
    if (connectButton) connectButton.hidden = true;
    if (browserButton) browserButton.hidden = true;
    return;
  }
  if (recordingStorageMode === 'native-fallback') {
    status.textContent = 'Native file storage could not load in this build, so recordings will use this app’s local browser storage. Rebuild and sync the Android app to enable ordinary audio files.';
    if (connectButton) connectButton.hidden = true;
    if (browserButton) browserButton.hidden = true;
    return;
  }
  if (!folderSupported) {
    status.textContent = 'Saved locally in this browser. This browser does not offer direct folder access here; recordings are not automatically shared with other browsers.';
    if (connectButton) connectButton.hidden = true;
    if (browserButton) browserButton.hidden = true;
    return;
  }
  if (recordingStorageMode === 'folder') {
    status.textContent = 'Portable files are saved in the selected folder under QuranMemorizer/recordings/. Other browsers can use them after you connect that same folder.';
    if (connectButton) { connectButton.hidden = false; connectButton.textContent = 'Change recordings folder'; }
    if (browserButton) { browserButton.hidden = false; browserButton.textContent = 'Use browser-local storage instead'; }
  } else if (recordingStorageMode === 'folder-needs-permission') {
    status.textContent = 'The previously selected folder needs permission again. Reconnect it to access those recordings; they remain on disk.';
    if (connectButton) { connectButton.hidden = false; connectButton.textContent = 'Reconnect recordings folder'; }
    if (browserButton) { browserButton.hidden = false; browserButton.textContent = 'Use browser-local storage instead'; }
  } else if (recordingStorageMode === 'needs-folder-choice') {
    status.textContent = 'Portable audio files are preferred here. Choose the parent folder where QuranMemorizer can create its own recordings folder, or explicitly use browser-local storage.';
    if (connectButton) { connectButton.hidden = false; connectButton.textContent = 'Choose recordings folder'; }
    if (browserButton) { browserButton.hidden = false; browserButton.textContent = 'Use browser-local storage instead'; }
  } else {
    status.textContent = 'Saved locally in this browser because browser-local mode was selected. You can switch back to portable audio files at any time.';
    if (connectButton) { connectButton.hidden = false; connectButton.textContent = 'Choose recordings folder'; }
    if (browserButton) browserButton.hidden = true;
  }
}

async function connectRecordingFolder() {
  if (!supportsRecordingFolderAccess()) {
    toast('Direct folder access is not supported by this browser.');
    return;
  }
  const previousParent = recordingsParentHandle;
  const previousMode = recordingStorageMode;
  try {
    const parent = await window.showDirectoryPicker({
      id: 'quranmemorizer-recordings',
      mode: 'readwrite',
      startIn: 'documents'
    });
    let permission = await parent.queryPermission({ mode: 'readwrite' });
    if (permission !== 'granted') permission = await parent.requestPermission({ mode: 'readwrite' });
    if (permission !== 'granted') throw new Error('Folder permission was not granted.');

    // Validate/create the app directories before replacing the currently active folder.
    const appDirectory = await parent.getDirectoryHandle('QuranMemorizer', { create: true });
    await appDirectory.getDirectoryHandle('recordings', { create: true });
    await saveRecordingFolderSetting(parent);
    recordingsParentHandle = parent;
    folderRecordingIndex.clear();
    recordingStorageMode = 'folder';

    let copied = 0;
    let migrationFailed = false;
    try { copied = await migrateBrowserRecordingsToFolder(); }
    catch (migrationError) {
      migrationFailed = true;
      console.warn('Some browser recordings could not be copied to the selected folder.', migrationError);
    }
    updateRecordingStorageUI();
    refreshRecordingControls(getCurrentRecordingIdentity());
    if (migrationFailed) {
      toast('Folder connected, but some older recordings could not be copied. They remain in browser storage.');
    } else {
      toast(copied ? 'Folder connected. ' + copied + ' browser recording(s) copied to files.' : 'Recordings folder connected.');
    }
  } catch (error) {
    if (error && error.name === 'AbortError') return;
    recordingsParentHandle = previousParent;
    folderRecordingIndex.clear();
    recordingStorageMode = previousMode;
    updateRecordingStorageUI();
    toast('Could not connect recordings folder: ' + (error.message || 'permission unavailable'));
  }
}

async function useBrowserRecordingStorage() {
  try {
    await saveRecordingFolderSetting(null);
    recordingsParentHandle = null;
    folderRecordingIndex.clear();
    recordingStorageMode = 'browser';
    updateRecordingStorageUI();
    refreshRecordingControls(getCurrentRecordingIdentity());
    toast('Browser-local storage enabled. Files in the disconnected folder are left untouched.');
  } catch (error) {
    toast('Could not change recording storage: ' + (error.message || 'unknown error'));
  }
}


async function getUserRecording(sura, aya) {
  await ensureRecordingStorageInitialized();
  const identity = normalizeRecordingIdentity(sura, aya);
  const key = recordingIdentityKey(identity);
  const native = await getNativeRecordingStorage();
  if (native) {
    const record = await native.read(identity);
    if (record) return record;
    if (recordingStorageMode === 'native' && !browserFallbackRecordingKeys.has(key)) return null;
  }
  if (recordingStorageMode === 'folder-needs-permission') {
    const browserRecord = await getBrowserRecording(identity);
    if (browserRecord) return browserRecord;
    throw new Error('Reconnect your recordings folder in Settings to access saved files.');
  }
  if (recordingStorageMode === 'folder') {
    try {
      const record = await getFolderRecording(identity);
      if (record) return record;
    } catch (folderError) {
      if (browserFallbackRecordingKeys.has(key)) {
        const browserRecord = await getBrowserRecording(identity);
        if (browserRecord) return browserRecord;
      }
      throw folderError;
    }
    if (!browserFallbackRecordingKeys.has(key)) return null;
    return getBrowserRecording(identity);
  }
  return getBrowserRecording(identity);
}

async function saveUserRecording(sura, aya, blob) {
  await ensureRecordingStorageInitialized();
  const identity = normalizeRecordingIdentity(sura, aya);
  const audioBlob = blob || (aya instanceof Blob ? aya : null);
  if (!audioBlob) throw new Error('No recording audio was supplied.');
  const native = await getNativeRecordingStorage();
  if (native) return native.write(identity, null, audioBlob);
  if (recordingStorageMode === 'folder-needs-permission') throw new Error('Reconnect your recordings folder in Settings before recording.');
  if (recordingStorageMode === 'needs-folder-choice') throw new Error('Choose a recordings folder or browser-local storage in Settings before recording.');
  if (recordingStorageMode === 'folder') return writeFolderRecording(identity, null, audioBlob);
  return saveBrowserRecording(identity, null, audioBlob);
}

async function deleteUserRecording(sura, aya) {
  await ensureRecordingStorageInitialized();
  const identity = normalizeRecordingIdentity(sura, aya);
  const native = await getNativeRecordingStorage();
  if (native) await native.remove(identity);
  if (recordingStorageMode === 'folder-needs-permission') throw new Error('Reconnect your recordings folder in Settings before deleting a recording.');
  if (recordingStorageMode === 'folder') await removeFolderRecording(identity);
  await deleteBrowserRecording(identity);
}

async function getRecordingArchiveModule() {
  return import(APP_SCRIPT_URL
    ? new URL('./recording-archive.mjs', APP_SCRIPT_URL).href
    : './static/js/recording-archive.mjs');
}

function recordingArchivePath(sura, aya, mimeType) {
  const identity = normalizeRecordingIdentity(sura, typeof aya === 'string' ? undefined : aya);
  const type = mimeType || (typeof aya === 'string' ? aya : '');
  const ext = recordingExtension(type);
  if (identity.collection) {
    return 'recordings/collections/' + identity.collection + '/' + identity.readingId +
      '/passage-' + pad3(identity.section) + '.' + ext;
  }
  return 'recordings/' + recordingSuraFolderName(identity) + '/ayah-' + pad3(identity.aya) + '.' + ext;
}

async function collectFolderRecordingsForArchive() {
  if (recordingStorageMode !== 'folder') return [];
  const dirs = await getConnectedRecordingDirectories(false);
  const records = [];
  const seen = new Set();
  const quranFolderPattern = /^surah-([0-9]{3})-/i;
  const collectionFolderPattern = /^collection-(duas|ziyarats)-(.+)$/i;
  const quranFilePattern = /^ayah-([0-9]{3})[.](webm|m4a|mp4|ogg|wav|aac)$/i;
  const collectionFilePattern = /^passage-([0-9]{3})[.](webm|m4a|mp4|ogg|wav|aac)$/i;
  for await (const [folderName, folderHandle] of dirs.recordingsDirectory.entries()) {
    if (folderHandle.kind !== 'directory') continue;
    const quranFolder = folderName.match(quranFolderPattern);
    const collectionFolder = folderName.match(collectionFolderPattern);
    if (!quranFolder && !collectionFolder) continue;
    for await (const [fileName, fileHandle] of folderHandle.entries()) {
      if (fileHandle.kind !== 'file') continue;
      const quranFile = fileName.match(quranFilePattern);
      const collectionFile = fileName.match(collectionFilePattern);
      if ((!quranFolder || !quranFile) && (!collectionFolder || !collectionFile)) continue;
      const identity = quranFolder
        ? { sura: Number(quranFolder[1]), aya: Number(quranFile[1]) }
        : { collection: collectionFolder[1].toLowerCase(), readingId: collectionFolder[2], section: Number(collectionFile[1]) };
      const key = recordingIdentityKey(identity);
      if (seen.has(key)) continue;
      const file = await fileHandle.getFile();
      const extension = (quranFile || collectionFile)[2].toLowerCase();
      records.push({ key, ...identity, blob: file, mimeType: file.type || recordingMimeForExtension(extension), fileName, updatedAt: file.lastModified, storage: 'folder' });
      seen.add(key);
    }
  }
  return records;
}

async function collectRecordingsForArchive() {
  await ensureRecordingStorageInitialized();
  if (recordingStorageMode === 'folder-needs-permission') throw new Error('Reconnect the recordings folder in Settings before exporting.');
  const records = [];
  const seen = new Set();
  const add = record => {
    if (!record || !record.blob) return;
    let identity;
    try { identity = normalizeRecordingIdentity(record); } catch (_) { return; }
    if (!identity.collection && (!Number.isInteger(identity.sura) || !Number.isInteger(identity.aya) || identity.sura < 1 || identity.sura > 114 || identity.aya < 1)) return;
    const key = record.key || recordingIdentityKey(identity);
    if (seen.has(key)) return;
    records.push({ ...record, ...identity, key });
    seen.add(key);
  };
  const native = await getNativeRecordingStorage();
  if (native && typeof native.list === 'function') (await native.list()).forEach(add);
  if (recordingStorageMode === 'folder') (await collectFolderRecordingsForArchive()).forEach(add);
  if (!native) (await getAllBrowserRecordings()).forEach(add);
  return records;
}

async function exportRecordingsArchive() {
  try {
    const records = await collectRecordingsForArchive();
    if (!records.length) { toast('There are no saved recordings to export yet.'); return; }
    const { createZip } = await getRecordingArchiveModule();
    const manifest = { schemaVersion: 2, app: 'QuranMemorizer', exportedAt: new Date().toISOString(), recordings: [] };
    const entries = [];
    for (const record of records) {
      const identity = normalizeRecordingIdentity(record);
      const mimeType = record.mimeType || record.blob.type || 'audio/webm';
      const name = recordingArchivePath(identity, mimeType);
      entries.push({ name, data: record.blob });
      manifest.recordings.push({
        key: recordingIdentityKey(identity), ...identity, fileName: name.split('/').pop(),
        folder: recordingSuraFolderName(identity), mimeType, size: record.blob.size,
        updatedAt: record.updatedAt || Date.now()
      });
    }
    entries.push({ name: 'manifest.json', data: JSON.stringify(manifest, null, 2) });
    const zip = await createZip(entries);
    const url = URL.createObjectURL(zip);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'QuranMemorizer-recordings-' + new Date().toISOString().slice(0, 10) + '.zip';
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast('Exported ' + records.length + ' recording(s) as a ZIP archive.');
  } catch (error) {
    toast('Could not export recordings: ' + (error.message || 'unknown error'));
  }
}

async function importRecordingsArchive(file) {
  if (!file) return;
  try {
    await ensureRecordingStorageInitialized();
    if (recordingStorageMode === 'folder-needs-permission') throw new Error('Reconnect the recordings folder in Settings before importing.');
    if (recordingStorageMode === 'needs-folder-choice') throw new Error('Choose a recordings folder or browser-local storage in Settings before importing.');
    const { readZip } = await getRecordingArchiveModule();
    const entries = await readZip(file);
    const quranPath = /(?:^|[/])(?:QuranMemorizer[/])?recordings[/](surah-([0-9]{3})-[^/]+)[/](ayah-([0-9]{3}))[.](webm|m4a|mp4|ogg|wav|aac)$/i;
    const collectionPath = /(?:^|[/])(?:QuranMemorizer[/])?recordings[/]collections[/](duas|ziyarats)[/]([a-z0-9-]+)[/](passage-([0-9]{3}))[.](webm|m4a|mp4|ogg|wav|aac)$/i;
    const byKey = new Map();
    let ignored = 0;
    for (const entry of entries) {
      const entryName = String(entry.name || '').replaceAll(String.fromCharCode(92), '/');
      if (/(?:^|[/])manifest[.]json$/i.test(entryName)) continue;
      const quranMatch = entryName.match(quranPath);
      const collectionMatch = entryName.match(collectionPath);
      if (!quranMatch && !collectionMatch) { ignored++; continue; }
      const extension = (quranMatch ? quranMatch[5] : collectionMatch[5]).toLowerCase();
      const identity = quranMatch
        ? { sura: Number(quranMatch[2]), aya: Number(quranMatch[4]) }
        : { collection: collectionMatch[1].toLowerCase(), readingId: collectionMatch[2], section: Number(collectionMatch[4]) };
      if (!identity.collection) {
        const suraData = SURA_BY_NUM[identity.sura];
        if (!suraData || identity.aya < 1 || identity.aya > suraData.ayaCount) { ignored++; continue; }
      } else {
        const resolver = window.QuranMemorizerCollections && window.QuranMemorizerCollections.resolveRecordingIdentity;
        if (typeof resolver !== 'function' || !await resolver(identity.collection, identity.readingId, identity.section)) {
          ignored++;
          continue;
        }
      }
      try {
        const key = recordingIdentityKey(identity);
        byKey.set(key, { ...identity, key, blob: new Blob([entry.blob], { type: recordingMimeForExtension(extension) }) });
      } catch (_) { ignored++; }
    }
    const recordings = Array.from(byKey.values());
    if (!recordings.length) { toast('No valid QuranMemorizer recordings were found in this ZIP archive.'); return; }
    let duplicateCount = 0;
    for (const recording of recordings) {
      try { if (await getUserRecording(recording)) duplicateCount++; } catch (_) {}
    }
    if (duplicateCount && !window.confirm('This archive contains ' + recordings.length +
      ' recording(s), including ' + duplicateCount + ' existing recording(s). Replace matching recordings?')) return;
    let imported = 0, browserFallback = 0, failed = 0;
    for (const recording of recordings) {
      try { await saveUserRecording(recording, null, recording.blob); imported++; }
      catch (storageError) {
        try { await saveBrowserRecording(recording, null, recording.blob); imported++; browserFallback++; }
        catch (_) { failed++; }
      }
    }
    refreshRecordingControls(getCurrentRecordingIdentity());
    let message = 'Imported ' + imported + ' recording(s).';
    if (browserFallback) message += ' ' + browserFallback + ' were saved in this browser because the selected folder was unavailable.';
    if (failed) message += ' ' + failed + ' could not be saved.';
    if (ignored) message += ' Skipped ' + ignored + ' unrelated or invalid file(s).';
    toast(message);
  } catch (error) {
    toast('Could not import recordings: ' + (error.message || 'unknown error'));
  } finally {
    if (el.recordingArchiveInput) el.recordingArchiveInput.value = '';
  }
}

function refreshRecordingControls(sura) {
  const cards = el.reader.querySelectorAll('.aya[data-aya]');
  cards.forEach(card => {
    const aya = Number(card.dataset.aya);
    const playButton = card.querySelector('[data-play-recording]');
    const compareButton = card.querySelector('[data-compare-aya]');
    const deleteButton = card.querySelector('[data-delete-recording]');
    const recordButton = card.querySelector('[data-record-aya]');
    if (!playButton || !deleteButton || !recordButton) return;
    getUserRecording(sura, aya).then(record => {
      playButton.hidden = !record;
      if (compareButton) compareButton.hidden = !record;
      deleteButton.hidden = !record;
      setRecordingActionButton(recordButton, 'mic', record ? 'Re-record voice' : 'Record voice');
      setRecordingActionButton(playButton, 'play', 'Play recording');
      setRecordingActionButton(deleteButton, 'trash', 'Delete recording');
    }).catch(() => {
      const status = card.querySelector('[data-record-status]');
      if (status) status.textContent = 'Local recording storage unavailable';
    });
  });
}


function setRecordingPlaybackLock(locked) {
  [el.btnPlay, el.btnPrev, el.btnNext].forEach(button => {
    if (!button) return;
    button.disabled = locked;
    button.setAttribute('aria-disabled', String(locked));
  });
  el.reader.querySelectorAll('[data-play-recording]').forEach(button => {
    button.disabled = locked;
    button.setAttribute('aria-disabled', String(locked));
  });
}

function stopRecordingWaveform() {
  if (recordingWaveFrame !== null) cancelAnimationFrame(recordingWaveFrame);
  recordingWaveFrame = null;
  recordingAnalyser = null;
  const context = recordingAudioContext;
  recordingAudioContext = null;
  if (context && context.state !== 'closed') context.close().catch(() => {});
  document.querySelectorAll('.recording-waveform').forEach(wave => {
    wave.hidden = true;
    wave.classList.remove('is-live');
  });
}

function startRecordingWaveform(stream, sura, aya) {
  const identity = normalizeRecordingIdentity(sura, aya);
  const unitNumber = recordingUnitNumber(identity);
  const wave = document.querySelector('[data-record-waveform="' + unitNumber + '"]');
  if (!wave || recordingIdentityKey(identity) !== recordingIdentityKey(getCurrentRecordingIdentity(unitNumber))) return;
  wave.hidden = false;
  wave.classList.add('is-live');
  const bars = Array.from(wave.children);
  let analyser = null;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    recordingAudioContext = new AudioContextClass();
    analyser = recordingAudioContext.createAnalyser();
    analyser.fftSize = 64;
    recordingAudioContext.createMediaStreamSource(stream).connect(analyser);
    recordingAnalyser = analyser;
  } catch (error) {
    // The CSS fallback still provides a gentle recording cue if analysis is unavailable.
    return;
  }
  const samples = new Uint8Array(analyser.frequencyBinCount);
  const draw = () => {
    if (!activeRecorder || !recordingAnalyser || recordingIdentityKey(activeRecordingKey) !== recordingIdentityKey(getCurrentRecordingIdentity(unitNumber))) return;
    recordingAnalyser.getByteTimeDomainData(samples);
    const middle = samples.length / 2;
    bars.forEach((bar, index) => {
      const sample = samples[Math.min(samples.length - 1, Math.floor(index / bars.length * samples.length))];
      const level = Math.abs(sample - 128) / 128;
      const envelope = 0.18 + Math.min(1, level * 2.8) * (0.25 + 0.75 * Math.sin((index / bars.length) * Math.PI));
      bar.style.transform = 'scaleY(' + Math.max(0.12, envelope) + ')';
    });
    recordingWaveFrame = requestAnimationFrame(draw);
  };
  recordingWaveFrame = requestAnimationFrame(draw);
}

async function startUserRecording(sura, aya, button) {
  const identity = normalizeRecordingIdentity(sura, aya);
  const unitNumber = recordingUnitNumber(identity);
  try {
    await ensureRecordingStorageInitialized();
    if (recordingStorageMode === 'folder-needs-permission') {
      openSettings();
      toast('Reconnect the recordings folder in Settings before recording.');
      return;
    }
    if (recordingStorageMode === 'needs-folder-choice') {
      openSettings();
      toast('Choose a recordings folder or explicitly select browser-local storage in Settings first.');
      return;
    }
  } catch (storageError) {
    toast('Recording storage is unavailable: ' + (storageError.message || 'unknown error'));
    return;
  }
  // Recording is its own interaction: cancel pending reciter loads and stop audio first.
  ++playbackRequestId;
  playbackMode = 'idle';
  state.started = false;
  state.aya = unitNumber;
  updateAyaUI(false);
  audio.pause();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    toast('Voice recording is not supported by this browser or WebView.');
    return;
  }
  if (activeRecorder) {
    toast('Finish the current recording before starting another.');
    return;
  }
  let stream = null;
  try {
    // Keep the initial request deliberately simple for Android WebView compatibility.
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const options = {};
    if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
      options.mimeType = 'audio/webm;codecs=opus';
    }
    let recorder;
    try {
      recorder = new MediaRecorder(stream, options);
    } catch (preferredRecorderError) {
      // Some WebViews advertise a MIME type but cannot instantiate it. Retry the
      // platform default before treating recording as unavailable.
      if (!options.mimeType) throw preferredRecorderError;
      recorder = new MediaRecorder(stream);
    }
    activeRecorder = recorder;
    activeRecordingKey = identity;
    activeRecordingChunks = [];
    let recordingClock = null;
    let recordingStartedAt = 0;
    const clearRecordingClock = () => {
      if (recordingClock !== null) clearInterval(recordingClock);
      recordingClock = null;
    };
    recorder.ondataavailable = event => {
      if (event.data && event.data.size) activeRecordingChunks.push(event.data);
    };
    recorder.onerror = () => {
      clearRecordingClock();
      stream.getTracks().forEach(track => track.stop());
      activeRecorder = null;
      activeRecordingKey = null;
      setRecordingActionButton(button, 'mic', 'Record voice');
      const recordingCard = button.closest('.aya-recording');
      if (recordingCard) recordingCard.classList.remove('is-recording');
      setRecordingPlaybackLock(false);
      stopRecordingWaveform();
      const status = button.parentElement && button.parentElement.querySelector('[data-record-status]');
      if (status) status.textContent = 'Recording failed. Please try again.';
      toast('Recording failed. Please try again.');
    };
    recorder.onstop = async () => {
      clearRecordingClock();
      stream.getTracks().forEach(track => track.stop());
      const key = activeRecordingKey;
      const blob = new Blob(activeRecordingChunks, { type: recorder.mimeType || 'audio/webm' });
      activeRecorder = null;
      activeRecordingKey = null;
      activeRecordingChunks = [];
      setRecordingActionButton(button, 'mic', 'Record voice');
      const recordingCard = button.closest('.aya-recording');
      if (recordingCard) recordingCard.classList.remove('is-recording');
      setRecordingPlaybackLock(false);
      stopRecordingWaveform();
      const status = button.parentElement && button.parentElement.querySelector('[data-record-status]');
      if (status) status.textContent = '';
      if (!key || !blob.size) return;
      let savedRecord;
      try {
        savedRecord = await saveUserRecording(key, null, blob);
      } catch (error) {
        // Preserve the take in browser-local storage if a removable folder or native
        // filesystem unexpectedly becomes unavailable at the moment recording stops.
        try {
          savedRecord = await saveBrowserRecording(key, null, blob);
          toast('The selected storage was unavailable. Your take was kept in this browser instead.');
        } catch (fallbackError) {
          toast('Could not save recording: ' + (error.message || fallbackError.message));
          return;
        }
      }
      refreshRecordingControls(key);
      if (recordingIdentityKey(getCurrentRecordingIdentity(state.aya)) === recordingIdentityKey(key)) {
        toast((savedRecord.storage === 'folder' ? 'Audio file saved. ' : savedRecord.storage === 'native' ? 'Saved in app-private storage. ' : 'Saved in this browser. ') + 'Playing it back now.');
        await playUserRecording(key);
      } else {
        toast(savedRecord.storage === 'folder' ? 'Audio file saved.' : savedRecord.storage === 'native' ? 'Saved in app-private storage.' : 'Saved in this browser.');
      }
    };
    recorder.start();
    setRecordingActionButton(button, 'stop', 'Stop recording');
    setRecordingPlaybackLock(true);
    startRecordingWaveform(stream, identity, null);
    const recordingCard = button.closest('.aya-recording');
    if (recordingCard) recordingCard.classList.add('is-recording');
    const status = button.parentElement.querySelector('[data-record-status]');
    recordingStartedAt = Date.now();
    const updateRecordingClock = () => {
      if (!status) return;
      const elapsed = Math.max(0, Math.floor((Date.now() - recordingStartedAt) / 1000));
      status.textContent = 'Recording · ' + Math.floor(elapsed / 60) + ':' + String(elapsed % 60).padStart(2, '0');
    };
    updateRecordingClock();
    recordingClock = setInterval(updateRecordingClock, 250);
  } catch (error) {
    if (stream) stream.getTracks().forEach(track => track.stop());
    setRecordingPlaybackLock(false);
    stopRecordingWaveform();
    const status = button.parentElement && button.parentElement.querySelector('[data-record-status]');
    const errorName = error && error.name ? error.name : 'UnknownError';
    const errorMessage = error && error.message ? error.message : 'No error message supplied';
    const constraint = error && error.constraint ? error.constraint : '';
    // Keep the browser's original exception visible. The previous friendly message
    // hid the distinction between a WebView permission failure and an OS audio-input failure.
    console.error('[QuranMemorizer] Microphone initialization failed', {
      name: errorName,
      message: errorMessage,
      constraint,
      secureContext: window.isSecureContext,
      mediaDevicesAvailable: !!navigator.mediaDevices,
      getUserMediaAvailable: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      mediaRecorderAvailable: typeof window.MediaRecorder !== 'undefined',
      nativePlatform: !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()),
      userAgent: navigator.userAgent
    });
    let guidance;
    if (errorName === 'NotAllowedError' || errorName === 'SecurityError') {
      guidance = 'Microphone access was denied. Check Android microphone permission and the app’s microphone privacy toggle.';
    } else if (errorName === 'NotReadableError' || /could not start audio source/i.test(errorMessage)) {
      guidance = 'Android could not initialize microphone input. Check whether another app is using the microphone, then retry.';
    } else if (errorName === 'OverconstrainedError') {
      guidance = 'The device rejected the requested microphone constraints.';
    } else {
      guidance = 'Could not start recording.';
    }
    const details = errorName + ': ' + errorMessage + (constraint ? ' (constraint: ' + constraint + ')' : '');
    const message = guidance + ' Details: ' + details;
    if (status) status.textContent = message;
    toast(message);
  }
}

async function playUserRecording(sura, aya) {
  try {
    const identity = normalizeRecordingIdentity(sura, aya);
    const unitNumber = recordingUnitNumber(identity);
    const record = await getUserRecording(identity);
    if (!record || !record.blob) {
      toast('No saved voice recording for this line yet.');
      return;
    }
    ++playbackRequestId;
    playbackMode = 'preview';
    audio.pause();
    if (activeRecordingObjectUrl) URL.revokeObjectURL(activeRecordingObjectUrl);
    activeRecordingObjectUrl = URL.createObjectURL(record.blob);
    state.aya = unitNumber;
    state.playingAya = unitNumber;
    state.started = true;
    updateAyaUI(false);
    setAudioSource(activeRecordingObjectUrl);
    await audio.play();
  } catch (error) {
    toast('Could not play your recording: ' + (error.message || 'unknown error'));
  }
}

function hasOpening(sura) { return sura !== 1 && sura !== 9; }

// Canonical shareable reader URL: #/surah/{surahNumber}/ayah/{ayahNumber}.
function getAyahElementId(sura, aya) { return 'ayah-' + Number(sura) + '-' + Number(aya); }
function isCollectionReading() { return !!(state.activeCollection && state.activeReading); }
function getCurrentReading() { return isCollectionReading() ? state.activeReading : SURA_BY_NUM[state.sura]; }
function getCurrentReaderElementId(aya) {
  return isCollectionReading() ? 'reading-section-' + Number(aya) : getAyahElementId(state.sura, aya);
}
function writeCollectionHash(collection, readingId, section) {
  const route = '#/' + (collection === 'ziyarats' ? 'ziyarat' : 'dua') + '/' + encodeURIComponent(readingId) + '/line/' + Number(section);
  try { localStorage.setItem('quranPlayer.lastCollectionRoute.' + collection, JSON.stringify({ id: String(readingId), section: Number(section) })); } catch (_) {}
  if (window.location.hash === route) return;
  window.history.replaceState(null, '', window.location.pathname + window.location.search + route);
}

function parseQuranHash(hash) {
  const match = String(hash || '').match(/^#\/(?:surah|sura)\/(\d+)(?:\/(?:ayah|aya)\/(\d+))?\/?$/i);
  if (!match) return null;
  const sura = Number(match[1]);
  const aya = Number(match[2] || 1);
  if (!Number.isSafeInteger(sura) || !Number.isSafeInteger(aya) || sura < 1 || sura > 114 || aya < 1) return null;
  return { sura, aya };
}

function readLastQuranPosition() {
  try {
    const saved = JSON.parse(localStorage.getItem(LAST_QURAN_POSITION_KEY) || 'null');
    const sura = Number(saved && saved.sura);
    const aya = Number(saved && saved.aya);
    const metadata = SURA_BY_NUM[sura];
    if (!metadata || !Number.isSafeInteger(aya) || aya < 1 || aya > metadata.ayaCount) return null;
    return { sura, aya };
  } catch (_) { return null; }
}

function writeQuranHash(sura, aya) {
  const nextHash = '#/surah/' + sura + '/ayah/' + aya;
  try { localStorage.setItem(LAST_QURAN_POSITION_KEY, JSON.stringify({ sura: Number(sura), aya: Number(aya) })); } catch (_) {}
  if (window.location.hash === nextHash) return;
  const nextUrl = window.location.pathname + window.location.search + nextHash;
  window.history.replaceState(null, '', nextUrl);
}

function activateReaderView() {
  document.body.classList.add('reader-active');
  const home = document.getElementById('homePage');
  if (home) home.setAttribute('aria-hidden', 'true');
}

function focusSharedAya(aya) {
  const card = document.getElementById(getAyahElementId(state.sura, aya));
  if (!card) return;
  card.setAttribute('aria-current', 'location');
  card.classList.add('active');
  scrollAyaCardIntoView(card);
}

function scheduleSharedAyaFocus(aya) {
  // Wait for the reader to become visible and for the Surah DOM to finish layout.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => focusSharedAya(aya));
  });
}

async function handleQuranHashChange() {
  const route = parseQuranHash(window.location.hash);
  if (!route) return;
  const sura = SURA_BY_NUM[route.sura];
  if (!sura || route.aya > sura.ayaCount) return;
  activateReaderView();
  await loadSura(route.sura, { aya: route.aya, play: false });
  scheduleSharedAyaFocus(route.aya);
}

async function loadSura(num, opts) {
  opts = opts || {};
  ayaNavigationRequestId++;
  const s = SURA_BY_NUM[num];
  if (!s) return;
  if (activePlaylist && !opts.playlistNavigation) {
    stopAll();
    activePlaylist = null;
    activePlaylistIndex = 0;
    playlistRepeatCount = 0;
  }
  const wasCollection = Boolean(state.activeCollection);
  if (isCollectionReading()) stopAll();
  try {
    await ensureSuraLoaded(s, opts.aya || 1, false);
  } catch (error) {
    toast(error.message || 'Could not load this Surah.');
    return;
  }
  if (activeRecorder && activeRecordingKey && (activeRecordingKey.collection || activeRecordingKey.sura !== num)) {
    activeRecorder.stop();
    toast('Recording stopped and will be saved before changing reading.');
  }
  const aya = Math.max(1, Math.min(opts.aya || 1, s.ayaCount));
  const suraChanged = wasCollection || state.sura !== num;
  state.activeCollection = null;
  state.activeReading = null;
  state.collectionCatalog = null;
  document.body.classList.remove('collection-active', 'collection-reading');
  if (wasCollection) buildSidebar();
  state.sura = num;
  state.aya = aya;
  if (suraChanged || !el.reader.querySelector('.aya[data-aya="' + aya + '"]')) {
    renderSura();
    syncRangeInputs();
    resetCounters();
  }
  renderAyaList(num);
  updateAyaUI(true);
  requestAnimationFrame(loadAdjacentReaderChunk);
  if (document.body.classList.contains('reader-active') && !opts.suppressRoute) writeQuranHash(state.sura, state.aya);
  if (isMobile()) setDrawerTab('aya');
  if (opts.play) goToAya(state.aya, { play: true, opening: opts.opening !== false && state.aya === 1 });
}

async function ensureCollectionSectionLoaded(reading, section) {
  const chunk = (reading.chunks || []).find(item => section >= item.start && section <= item.end);
  if (!chunk) throw new Error('No storage chunk contains passage ' + section + '.');
  if (reading.loadedChunks.has(chunk.file)) return;
  if (reading.loadingChunks.has(chunk.file)) return reading.loadingChunks.get(chunk.file);
  const load = (async () => {
    const url = new URL('data/' + reading.collection + '/' + reading.id + '/' + chunk.file, document.baseURI);
    const response = await fetch(url.href);
    if (!response.ok) throw new Error('Could not load recitation lines (' + response.status + ').');
    const records = await response.json();
    if (!Array.isArray(records) || records.length !== chunk.end - chunk.start + 1) throw new Error('Reading chunk is incomplete or has an invalid record count.');
    records.forEach((record, index) => {
      if (!record || typeof record.arabic_text !== 'string' || !record.arabic_text.trim()) throw new Error('Line ' + (chunk.start + index) + ' is missing Arabic text.');
      reading.ayas[chunk.start + index - 1] = { ...record, ayaNum: chunk.start + index };
    });
    reading.loadedChunks.add(chunk.file);
  })();
  reading.loadingChunks.set(chunk.file, load);
  try { await load; }
  finally { reading.loadingChunks.delete(chunk.file); }
}

async function openCollectionReading(collection, readingId, section, textMeta, catalog, manifest) {
  if (!['duas', 'ziyarats'].includes(collection)) throw new Error('Unknown reading collection.');
  if (!manifest || !Number.isInteger(Number(manifest.recordCount)) || !Array.isArray(manifest.chunks)) throw new Error('Reading manifest is invalid.');
  const requestId = ++ayaNavigationRequestId;
  const target = clampInt(section || 1, 1, Number(manifest.recordCount));
  const identity = { collection, readingId, section: target };
  if (activeRecorder && activeRecordingKey && recordingIdentityKey(activeRecordingKey) !== recordingIdentityKey(identity)) {
    activeRecorder.stop();
    toast('Recording stopped and will be saved before changing reading.');
  }
  if (activePlaylist) closeQuranPlaylist();
  stopAll();
  const title = textMeta && textMeta.title ? textMeta.title : manifest.title || readingId;
  const arabicTitle = textMeta && textMeta.arabicTitle ? textMeta.arabicTitle : '';
  state.activeCollection = collection;
  state.collectionCatalog = catalog || null;
  state.activeReading = {
    ...manifest,
    id: readingId,
    collection,
    title,
    englishName: title,
    arabicTitle,
    arabicName: arabicTitle,
    attribution: textMeta && textMeta.attribution ? textMeta.attribution : '',
    source: textMeta && textMeta.source ? textMeta.source : null,
    sourceStatus: textMeta && textMeta.sourceStatus ? textMeta.sourceStatus : 'imported-review-required',
    ayaCount: Number(manifest.recordCount),
    ayas: new Array(Number(manifest.recordCount)),
    loadedChunks: new Set(),
    loadingChunks: new Map()
  };
  state.aya = target;
  state.playingAya = null;
  state.ayaInner = 0;
  document.body.classList.add('collection-active', 'collection-reading');
  activateReaderView();
  renderCollectionSidebar();
  await ensureCollectionSectionLoaded(state.activeReading, target);
  if (requestId !== ayaNavigationRequestId) return;
  renderSura();
  renderAyaList(state.sura);
  syncRangeInputs();
  resetCounters();
  updateAyaUI(true);
  applyDisplayClasses();
  if (isMobile()) setDrawerTab('aya');
}

async function exitCollectionReading() {
  if (state.activeCollection) {
    const last = readLastQuranPosition();
    return loadSura(last ? last.sura : state.sura, { aya: last ? last.aya : 1, play: false });
  }
  stopAll();
}

async function goToCollectionSection(aya, opts) {
  opts = opts || {};
  const reading = state.activeReading;
  if (!reading) return;
  const n = clampInt(aya, 1, reading.ayaCount);
  const identity = { collection: state.activeCollection, readingId: reading.id, section: n };
  if (activeRecorder && activeRecordingKey && recordingIdentityKey(activeRecordingKey) !== recordingIdentityKey(identity)) {
    activeRecorder.stop();
    toast('Recording stopped and will be saved before changing line.');
  }
  const requestId = ++ayaNavigationRequestId;
  state.aya = n;
  state.ayaInner = 0;
  try {
    await ensureCollectionSectionLoaded(reading, n);
    if (requestId !== ayaNavigationRequestId || state.activeReading !== reading) return;
    if (!document.getElementById(getCurrentReaderElementId(n))) renderSura();
    renderAyaList(state.sura);
    updateAyaUI(true);
    if (document.body.classList.contains('reader-active')) writeCollectionHash(state.activeCollection, reading.id, n);
    if (opts.play) playTrack(state.sura, n);
  } catch (error) {
    if (requestId === ayaNavigationRequestId) toast(error.message || 'Could not load this line.');
  }
}

function goToAya(aya, opts) {
  opts = opts || {};
  if (isCollectionReading()) {
    goToCollectionSection(aya, opts);
    return;
  }
  const s = SURA_BY_NUM[state.sura];
  if (!s) return;
  const n = Math.max(1, Math.min(aya, s.ayaCount));
  const requestId = ++ayaNavigationRequestId;
  state.aya = n;
  state.ayaInner = 0;
  ensureSuraLoaded(s, n, false).then(() => {
    if (requestId !== ayaNavigationRequestId || state.sura !== s.number || isCollectionReading()) return;
    if (!document.getElementById(getAyahElementId(state.sura, n))) renderSura();
    renderAyaList(state.sura);
    updateAyaUI(true);
    if (document.body.classList.contains('reader-active')) writeQuranHash(state.sura, state.aya);
    const chunk = s.chunkManifest && s.chunkManifest.chunks.find(item => n >= item.start && n <= item.end);
    if (chunk && n >= chunk.end - 2 && chunk.end < s.ayaCount) {
      ensureSuraLoaded(s, chunk.end + 1, false).catch(error => console.warn('Next Quran chunk prefetch failed.', error));
    }
    if (opts.play) {
      if (opts.opening && n === 1 && state.playBismillah && hasOpening(state.sura)) playTrack(state.sura, 0);
      else playTrack(state.sura, n);
    }
  }).catch(error => {
    if (requestId === ayaNavigationRequestId && state.sura === s.number) toast(error.message || 'Could not load this Ayah.');
  });
}

async function playCollectionTrack(section) {
  const identity = getCurrentRecordingIdentity(section);
  const requestId = ++playbackRequestId;
  playbackMode = 'sequence';
  setNativePlaybackActive(true);
  state.playingAya = section;
  state.started = true;
  setPlayIcon(true);
  updateAyaUI(false);
  updateNativeMediaMetadata(true);
  try {
    const custom = await getUserRecording(identity);
    if (requestId !== playbackRequestId) return;
    if (!custom || !custom.blob) {
      playbackMode = 'idle';
      state.started = false;
      state.playingAya = null;
      setNativePlaybackActive(false);
      setPlayIcon(false);
      toast('Record this line first to create a replay.');
      return;
    }
    if (activeRecordingObjectUrl) URL.revokeObjectURL(activeRecordingObjectUrl);
    activeRecordingObjectUrl = URL.createObjectURL(custom.blob);
    setAudioSource(activeRecordingObjectUrl);
    await audio.play();
  } catch (error) {
    if (requestId !== playbackRequestId) return;
    playbackMode = 'idle';
    state.started = false;
    setNativePlaybackActive(false);
    toast('Could not play this line recording: ' + (error.message || 'unknown error'));
  }
}

async function playTrack(sura, aya, options) {
  // Collection playlists use an explicit Qur’an adapter. Do not let stale
  // Dua/Ziyarat reader state redirect a saved Qur’an Ayah into line-recording
  // playback.
  const forceQuran = Boolean(options && options.forceQuran);
  if (!forceQuran && isCollectionReading()) return playCollectionTrack(aya);
  audio.pause();
  if (activeRecordingObjectUrl) { URL.revokeObjectURL(activeRecordingObjectUrl); activeRecordingObjectUrl = null; }
  if (activeRecitationObjectUrl) { URL.revokeObjectURL(activeRecitationObjectUrl); activeRecitationObjectUrl = null; }
  const requestId = ++playbackRequestId;
  playbackMode = 'sequence';
  setNativePlaybackActive(true);
  state.playingAya = aya;
  state.started = true;
  updateNativeMediaMetadata(true);
  if (aya > 0 && !(options && options.forceUstad)) {
    try {
      const custom = await getUserRecording(sura, aya);
      if (requestId !== playbackRequestId) return false;
      if (custom && custom.blob) {
        activeRecordingObjectUrl = URL.createObjectURL(custom.blob);
        setAudioSource(activeRecordingObjectUrl);
        try { await audio.play(); return true; }
        catch (playError) { if (requestId !== playbackRequestId) return false; }
      }
    } catch (error) {
      // Fall back to the selected reciter if local storage is unavailable.
    }
  }
  if (requestId !== playbackRequestId) return false;
  if (aya > 0) {
    try {
      const cached = await getCachedRecitation(sura, aya);
      if (requestId !== playbackRequestId) return false;
      if (cached && cached.blob instanceof Blob && cached.blob.size > 0) {
        if (activeRecitationObjectUrl) URL.revokeObjectURL(activeRecitationObjectUrl);
        activeRecitationObjectUrl = URL.createObjectURL(cached.blob);
        setAudioSource(activeRecitationObjectUrl);
        try { await audio.play(); return true; }
        catch (cachedPlayError) {
          if (requestId !== playbackRequestId) return false;
          URL.revokeObjectURL(activeRecitationObjectUrl);
          activeRecitationObjectUrl = null;
        }
      }
    } catch (cacheError) { console.warn('Could not read offline recitation; streaming instead.', cacheError); }
  }
  if (requestId !== playbackRequestId) return false;
  try {
    setAudioSource(trackUrl(sura, aya));
    await audio.play();
    return true;
  } catch (error) {
    if (requestId !== playbackRequestId) return false;
    playbackMode = 'idle';
    state.started = false;
    setNativePlaybackActive(false);
    setPlayIcon(false);
    toast(error && error.name === 'NotAllowedError'
      ? 'Playback was blocked. Press Play to try again.'
      : 'Could not play this Qur’an passage: ' + (error.message || 'audio unavailable'));
    return false;
  }
}

function replayCurrent() {
  try { audio.currentTime = 0; } catch (e) {}
  audio.play().catch(() => {});
}

function stopAll() {
  ++playbackRequestId;
  playbackMode = 'idle';
  state.started = false;
  setNativePlaybackActive(false);
  stopNativeMediaSession();
  audio.pause();
  try { audio.currentTime = 0; } catch (e) {}
  if (activeRecitationObjectUrl) { URL.revokeObjectURL(activeRecitationObjectUrl); activeRecitationObjectUrl = null; }
  if (activeRecordingObjectUrl) { URL.revokeObjectURL(activeRecordingObjectUrl); activeRecordingObjectUrl = null; }
  resetCounters();
  updateStatus();
}

function startPlayback() {
  configDirty = false;
  if (activePlaylist && activePlaylist.items.length) {
    const item = activePlaylist.items[activePlaylistIndex];
    if (!item) { activePlaylistIndex = 0; }
    const current = activePlaylist.items[activePlaylistIndex];
    const position = current.type === 'quran-ayah-range' ? state.aya : activePlaylistLine;
    playPlaylistPosition(activePlaylistIndex, position, true);
    return;
  }
  if (state.repeatMode === 'range') {
    const s = getCurrentReading();
    const total = s ? s.ayaCount : 1;
    state.rangeFrom = clampInt(state.rangeFrom, 1, total);
    state.rangeTo   = clampInt(state.rangeTo, 1, total);
    if (state.rangeFrom > state.rangeTo) {
      toast('Range “From” must be less than or equal to “To”.');
      return;
    }
    syncRangeInputs();
    state.aya = state.rangeFrom;
    updateAyaUI(true);
  }
  resetCounters();
  goToAya(state.aya, { play: true, opening: state.aya === 1 });
}

async function playCollectionPlaylistLine(item, line, shouldPlay) {
  const resolver = window.QuranMemorizerCollections;
  if (!resolver || typeof resolver.resolveRecordingIdentity !== 'function') return false;
  let identity;
  try { identity = await resolver.resolveRecordingIdentity(item.collection, item.readingId, line); }
  catch (error) { toast('Could not verify this Dua/Ziyarat reference: ' + (error.message || 'data unavailable')); return false; }
  if (!identity) { toast('This Dua or Ziyarat reference is no longer available.'); return false; }
  audio.pause();
  if (activeRecordingObjectUrl) { URL.revokeObjectURL(activeRecordingObjectUrl); activeRecordingObjectUrl = null; }
  activePlaylistLine = line;
  state.playingAya = line;
  state.started = false;
  updateNativeMediaMetadata(false);
  if (!shouldPlay) return true;
  const requestId = ++playbackRequestId;
  playbackMode = 'sequence';
  setNativePlaybackActive(true);
  try {
    const recording = await getUserRecording(identity);
    if (requestId !== playbackRequestId || !activePlaylist) return false;
    if (!recording || !recording.blob) {
      playbackMode = 'idle';
      state.started = false;
      state.playingAya = null;
      setNativePlaybackActive(false);
      setPlayIcon(false);
      toast('No personal recording is saved for this Dua/Ziyarat line yet. The collection is still open.');
      return false;
    }
    if (activeRecordingObjectUrl) URL.revokeObjectURL(activeRecordingObjectUrl);
    activeRecordingObjectUrl = URL.createObjectURL(recording.blob);
    setAudioSource(activeRecordingObjectUrl);
    state.started = true;
    await audio.play();
    return true;
  } catch (error) {
    if (requestId !== playbackRequestId) return false;
    playbackMode = 'idle';
    state.started = false;
    setNativePlaybackActive(false);
    toast('Could not play this saved line: ' + (error.message || 'unknown error'));
    return false;
  }
}

async function playPlaylistPosition(index, position, shouldPlay) {
  if (!activePlaylist || !activePlaylist.items.length) return false;
  const item = activePlaylist.items[index];
  if (!item) return false;
  activePlaylistIndex = index;
  let target;
  if (item.type === 'quran-ayah-range') {
    if (!SURA_BY_NUM[item.surah]) return false;
    target = Math.max(item.startAyah, Math.min(item.endAyah, Number(position) || item.startAyah));
    // Resolve and play through the Qur’an adapter without navigating or rendering
    // the Qur’an reader. The collection remains the visible presentation.
    state.sura = item.surah;
    state.aya = target;
    state.playingAya = null;
    state.started = false;
    if (shouldPlay) {
      const started = await playTrack(item.surah, target, { forceQuran: true });
      if (!started) return false;
    } else updateNativeMediaMetadata(false);
  } else {
    target = Math.max(item.startLine, Math.min(item.endLine, Number(position) || item.startLine));
    const ok = await playCollectionPlaylistLine(item, target, shouldPlay);
    if (!ok) return false;
  }
  if (!activePlaylist || activePlaylist.items[index] !== item) return false;
  if (typeof activePlaylist.onPosition === 'function') {
    try { activePlaylist.onPosition({ index, position: target, item: { ...item }, playlist: { id: activePlaylist.id, name: activePlaylist.name } }); }
    catch (error) { console.warn('Could not update the collection playback card.', error); }
  }
  return true;
}

async function advancePlaylist() {
  if (!activePlaylist || !activePlaylist.items.length) return;
  const item = activePlaylist.items[activePlaylistIndex];
  const isQuran = item.type === 'quran-ayah-range';
  const current = isQuran ? state.aya : activePlaylistLine;
  const end = isQuran ? item.endAyah : item.endLine;
  if (current < end) {
    const ok = await playPlaylistPosition(activePlaylistIndex, current + 1, true);
    if (!ok) toast('This saved passage could not be played. The collection queue is still available.');
    return;
  }
  if (activePlaylistIndex + 1 < activePlaylist.items.length) {
    const ok = await playPlaylistPosition(activePlaylistIndex + 1, null, true);
    if (!ok) toast('The next saved passage has no available audio. Use Next to continue.');
    return;
  }
  if (activePlaylist.repeat) {
    playlistRepeatCount++;
    const ok = await playPlaylistPosition(0, null, true);
    if (!ok) toast('The first saved passage could not be played.');
    return;
  }
  stopAll();
  const first = activePlaylist.items[0];
  activePlaylistIndex = 0;
  activePlaylistLine = first.startLine || 1;
  if (typeof activePlaylist.onPosition === 'function') {
    try { activePlaylist.onPosition({ index: 0, position: first.startLine || first.startAyah, item: { ...first }, playlist: { id: activePlaylist.id, name: activePlaylist.name }, finished: true }); }
    catch (error) { console.warn('Could not reset the collection playback card.', error); }
  }
  toast('Collection finished.');
}

async function retreatPlaylist() {
  if (!activePlaylist || !activePlaylist.items.length) return;
  if (audio.currentTime > 3) { replayCurrent(); return; }
  const item = activePlaylist.items[activePlaylistIndex];
  const isQuran = item.type === 'quran-ayah-range';
  const current = isQuran ? state.aya : activePlaylistLine;
  const start = isQuran ? item.startAyah : item.startLine;
  if (current > start) {
    await playPlaylistPosition(activePlaylistIndex, current - 1, true);
    return;
  }
  if (activePlaylistIndex > 0) {
    const previous = activePlaylist.items[activePlaylistIndex - 1];
    await playPlaylistPosition(activePlaylistIndex - 1, previous.endLine || previous.endAyah, true);
  } else replayCurrent();
}

async function openQuranPlaylist(playlist) {
  await appReady;
  if (!playlist || !Array.isArray(playlist.items)) return false;
  const items = [];
  for (const source of playlist.items) {
    if (!source || typeof source !== 'object') continue;
    if (source.type === 'quran-ayah-range') {
      const item = { type: source.type, surah: Number(source.surah), startAyah: Number(source.startAyah), endAyah: Number(source.endAyah), title: source.title || '' };
      const surah = SURA_BY_NUM[item.surah];
      if (surah && Number.isInteger(item.startAyah) && Number.isInteger(item.endAyah) && item.startAyah >= 1 && item.endAyah >= item.startAyah && item.endAyah <= surah.ayaCount) items.push(item);
    } else if (source.type === 'dua-line-range' || source.type === 'ziyarat-line-range') {
      const collection = source.type === 'dua-line-range' ? 'duas' : 'ziyarats';
      const startLine = Number(source.startLine), endLine = Number(source.endLine);
      const resolver = window.QuranMemorizerCollections;
      if (source.collection !== collection || !source.readingId || !Number.isInteger(startLine) || !Number.isInteger(endLine) || startLine < 1 || endLine < startLine || !resolver?.resolveRecordingIdentity) continue;
      try {
        const first = await resolver.resolveRecordingIdentity(collection, source.readingId, startLine);
        const last = await resolver.resolveRecordingIdentity(collection, source.readingId, endLine);
        if (first && last) items.push({ type: source.type, collection, readingId: source.readingId, startLine, endLine, title: String(source.title || source.readingId) });
      } catch (error) {
        console.warn('Could not validate a saved Dua/Ziyarat reference.', error);
      }
    }
  }
  if (!items.length) { toast('This collection has no valid playable passages.'); return false; }
  stopAll();
  const startIndex = Math.max(0, Math.min(items.length - 1, Number(playlist.startIndex) || 0));
  activePlaylist = {
    id: String(playlist.id || ''), name: String(playlist.name || 'My Collection'), items,
    repeat: Boolean(playlist.repeat), presentation: playlist.presentation === 'collections' ? 'collections' : 'reader',
    onPosition: typeof playlist.onPosition === 'function' ? playlist.onPosition : null
  };
  if (activePlaylist.presentation === 'collections') {
    document.body.classList.remove('collection-active', 'collection-reading');
    document.body.classList.add('reader-active', 'my-collections-active', 'collection-playback-active');
    if (el.nowPlaying) el.nowPlaying.textContent = activePlaylist.name;
  } else document.body.classList.remove('collection-playback-active');
  activePlaylistIndex = startIndex;
  activePlaylistLine = items[startIndex].startLine || 1;
  playlistRepeatCount = 0;
  if (activePlaylist.presentation !== 'collections') activateReaderView();
  // A Play / Play all action is an explicit user request: start the selected
  // passage immediately instead of merely preparing a paused queue.
  const ready = await playPlaylistPosition(startIndex, Number(playlist.startPosition) || items[startIndex].startLine || items[startIndex].startAyah, true);
  if (!ready) {
    setPlayIcon(false);
    updateNativeMediaMetadata(false);
    if (el.nowPlaying) el.nowPlaying.textContent = activePlaylist.name + ' · audio unavailable';
    return false;
  }
  if (el.nowPlaying) el.nowPlaying.textContent = activePlaylist.name;
  toast('Ready to play ' + activePlaylist.name + ' · ' + items.length + ' saved passage(s).');
  return true;
}

function closeQuranPlaylist() {
  activePlaylist = null;
  activePlaylistIndex = 0;
  playlistRepeatCount = 0;
  document.body.classList.remove('collection-playback-active');
  stopAll();
}

function handleEnded() {
  if (activePlaylist) {
    advancePlaylist().catch(error => {
      console.error('Collection playback could not advance.', error);
      closeQuranPlaylist();
      toast('Collection playback stopped because the next passage could not be started.');
    });
    return;
  }
  const s = getCurrentReading();
  if (!s) return;
  const total = s.ayaCount;

  if (state.repeatMode === 'single') {
    state.singleCounter++;
    if (state.singleCount === 0 || state.singleCounter < state.singleCount) {
      updateStatus();
      replayCurrent();
      return;
    }
    state.singleCounter = 0;
    updateStatus();
    if (state.aya < total) goToAya(state.aya + 1, { play: true });
    else stopAll();
    return;
  }

  if (state.repeatMode === 'range') {
    if (state.repeatEach) {
      state.ayaInner++;
      if (state.ayaInner < state.repeatEachCount) {
        updateStatus();
        replayCurrent();
        return;
      }
    }
    if (state.aya < state.rangeTo) {
      goToAya(state.aya + 1, { play: true });
      return;
    }
    state.rangeLoops++;
    if (state.rangeCount === 0 || state.rangeLoops < state.rangeCount) {
      updateStatus();
      goToAya(state.rangeFrom, { play: true });
      return;
    }
    state.rangeLoops = 0;
    updateStatus();
    stopAll();
    toast('Range finished — ' + state.rangeCount + ' loop(s) done.');
    return;
  }

  if (state.aya < total) goToAya(state.aya + 1, { play: true });
  else stopAll();
}

/* ==================================================================
   15. AUDIO EVENTS
   ================================================================== */
audio.addEventListener('ended', () => {
  // A personal recording is a one-shot preview, never part of continuous playback.
  if (playbackMode === 'preview') {
    playbackMode = 'idle';
    state.started = false;
    setNativePlaybackActive(false);
    setPlayIcon(false);
    return;
  }
  if (playbackMode !== 'sequence') return;
  if (state.playingAya === 0) {
    goToAya(1, { play: true, opening: false });
    return;
  }
  handleEnded();
});

audio.addEventListener('play', () => {
  applyPlaybackSpeed();
  setPlayIcon(true);
  if (playbackMode === 'sequence') updateNativeMediaMetadata(true);
});
audio.addEventListener('pause', () => {
  setPlayIcon(false);
  if (playbackMode === 'sequence') updateNativeMediaMetadata(false);
});

function setPlayIcon(playing) {
  el.iconPlay.innerHTML = playing
    ? '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>'
    : '<path d="M8 5v14l11-7z"/>';
}

audio.addEventListener('timeupdate', () => {
  const d = audio.duration || 0;
  const c = audio.currentTime || 0;
  el.progressFill.style.width = d ? (c / d * 100) + '%' : '0%';
  el.curTime.textContent = fmtTime(c);
  el.durTime.textContent = fmtTime(d);
});

audio.addEventListener('loadedmetadata', () => {
  applyPlaybackSpeed();
  el.durTime.textContent = fmtTime(audio.duration);
});

audio.addEventListener('error', () => {
  if (activeRecitationObjectUrl && audio.src === activeRecitationObjectUrl) {
    URL.revokeObjectURL(activeRecitationObjectUrl);
    activeRecitationObjectUrl = null;
    toast('Downloaded audio could not be played. Trying the online copy.');
    setAudioSource(trackUrl(state.sura, state.playingAya));
    audio.play().catch(() => stopAll());
    return;
  }
  if (state.playingAya === 0) {
    goToAya(1, { play: true, opening: false });
    return;
  }
  if (activeRecordingObjectUrl && audio.src === activeRecordingObjectUrl) {
    URL.revokeObjectURL(activeRecordingObjectUrl);
    activeRecordingObjectUrl = null;
    if (isCollectionReading() || (activePlaylist && activePlaylist.items[activePlaylistIndex] && activePlaylist.items[activePlaylistIndex].type !== 'quran-ayah-range')) {
      toast('This saved line recording could not be played on this device.');
      stopAll();
      return;
    }
    toast('Your recording could not be played. Trying Minshawi instead.');
    setAudioSource(trackUrl(state.sura, state.playingAya));
    audio.play().catch(() => stopAll());
    return;
  }
  const src = audio.src || '';
  toast('Audio file not found: ' + src.split('/').pop());
  stopAll();
});

/* ==================================================================
   16. INPUT HELPERS
   ================================================================== */
function wireNumberInput(inputEl, key, min, max, onUpdate) {
  const commit = () => {
    const prev = state[key];
    const n = parseInt(inputEl.value, 10);
    state[key] = isNaN(n) ? prev : clampInt(n, min, max);
    inputEl.value = state[key];
    configDirty = true;
    resetCounters();
    if (onUpdate) onUpdate();
    updateStatus();
  };
  inputEl.addEventListener('change', commit);
  inputEl.addEventListener('blur',   commit);
  inputEl.addEventListener('input', () => {
    const n = parseInt(inputEl.value, 10);
    if (!isNaN(n)) {
      state[key] = Math.max(min, Math.min(max, n));
      configDirty = true;
      resetCounters();
      if (onUpdate) onUpdate();
      updateStatus();
    }
  });
}

/* ==================================================================
   17. DRAWER / SETTINGS
   ================================================================== */
function openDrawer() {
  el.sidebar.classList.add('open');
  el.drawerBackdrop.classList.add('show');
  document.body.style.overflow = 'hidden';

  if (el.sidebarBody.dataset.tab === 'aya') {
    setTimeout(() => {
      const active = el.ayaList.querySelector('.aya-btn.active');
      if (active) active.scrollIntoView({ block: 'center', behavior: 'auto' });
    }, 320);
  }
}
function closeDrawer() {
  el.sidebar.classList.remove('open');
  el.drawerBackdrop.classList.remove('show');
  document.body.style.overflow = '';
}
function setDrawerTab(name) {
  el.sidebarBody.dataset.tab = name;
  el.drawerTabs.querySelectorAll('.drawer-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === name);
  });
}
function openSettings() {
  el.settingsSheet.classList.add('open');
  el.settingsBackdrop.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeSettings() {
  saveDisplayPrefs();
  el.settingsSheet.classList.remove('open');
  el.settingsBackdrop.classList.remove('show');
  document.body.style.overflow = '';
}

/* ==================================================================
   18. REPEAT BLOCK EVENTS (wired once, elements never replaced)
   ================================================================== */
function bindRepeatEvents() {
  const r = repeatEls;

  r.repeatMode.addEventListener('change', () => {
    state.repeatMode = r.repeatMode.value;
    configDirty = true;
    resetCounters();

    if (state.repeatMode === 'range') {
      const s = SURA_BY_NUM[state.sura];
      const total = s ? s.ayaCount : 1;
      if (state.aya < state.rangeFrom || state.aya > state.rangeTo) {
        state.rangeFrom = state.aya;
        state.rangeTo = Math.min(state.aya, total);
      }
      syncRangeInputs();
    }
    updateOpts();
    updateStatus();
  });

  wireNumberInput(r.singleCount, 'singleCount', 0, 9999);

  wireNumberInput(r.rangeFrom, 'rangeFrom', 1, 9999, () => {
    const total = (SURA_BY_NUM[state.sura] || { ayaCount: 0 }).ayaCount || 1;
    state.rangeFrom = clampInt(state.rangeFrom, 1, total);
    syncRangeInputs();
  });

  wireNumberInput(r.rangeTo, 'rangeTo', 1, 9999, () => {
    const total = (SURA_BY_NUM[state.sura] || { ayaCount: 0 }).ayaCount || 1;
    state.rangeTo = clampInt(state.rangeTo, 1, total);
    syncRangeInputs();
  });

  wireNumberInput(r.rangeCount, 'rangeCount', 0, 9999);
  wireNumberInput(r.repeatEachCount, 'repeatEachCount', 1, 9999);

  r.repeatEachAyah.addEventListener('change', () => {
    state.repeatEach = r.repeatEachAyah.checked;
    configDirty = true;
    resetCounters();
    updateOpts();
    updateStatus();
  });
}

/* ==================================================================
   19. EVENTS
   ================================================================== */
async function loadAdjacentReaderChunk() {
  if ((state.activeCollection && !state.activeReading) || readerChunkLoadPending) return;
  if (isCollectionReading()) {
    const reading = state.activeReading;
    const loaded = reading.chunks.filter(chunk => reading.loadedChunks.has(chunk.file));
    if (!loaded.length) return;
    const minChunk = loaded.reduce((a, b) => a.start < b.start ? a : b);
    const maxChunk = loaded.reduce((a, b) => a.end > b.end ? a : b);
    let adjacent = null;
    let direction = null;
    if (el.reader.scrollTop < 220 && minChunk.start > 1) {
      adjacent = reading.chunks.filter(chunk => chunk.end < minChunk.start).slice(-1)[0] || null;
      direction = 'previous';
    } else if (el.reader.scrollTop + el.reader.clientHeight >= el.reader.scrollHeight - 480 && maxChunk.end < reading.ayaCount) {
      adjacent = reading.chunks.find(chunk => chunk.start > maxChunk.start) || null;
      direction = 'next';
    }
    if (!adjacent || !direction) return;
    readerChunkLoadPending = true;
    const oldTop = el.reader.scrollTop;
    const oldHeight = el.reader.scrollHeight;
    try {
      await ensureCollectionSectionLoaded(reading, adjacent.start);
      if (state.activeReading !== reading) return;
      if (direction === 'previous') {
        renderSura(0);
        el.reader.scrollTop = oldTop + Math.max(0, el.reader.scrollHeight - oldHeight);
      } else renderSura(oldTop);
      renderAyaList(state.sura);
    } catch (error) {
      console.warn('Adjacent collection chunk could not be loaded.', error);
    } finally {
      readerChunkLoadPending = false;
    }
    return;
  }
  const sura = SURA_BY_NUM[state.sura];
  if (!sura || !sura.chunkManifest || !sura.loadedChunks.size) return;

  const loadedStarts = Array.from(sura.loadedChunks).map(key => Number(key.split(':')[1]));
  const minStart = Math.min(...loadedStarts);
  const maxStart = Math.max(...loadedStarts);
  const minChunk = sura.chunkManifest.chunks.find(chunk => chunk.start === minStart);
  const maxChunk = sura.chunkManifest.chunks.find(chunk => chunk.start === maxStart);
  if (!minChunk || !maxChunk) return;

  let adjacent = null;
  let direction = null;
  if (el.reader.scrollTop < 220 && minChunk.start > 1) {
    adjacent = sura.chunkManifest.chunks.filter(chunk => chunk.end < minChunk.start).slice(-1)[0] || null;
    direction = 'previous';
  } else if (el.reader.scrollTop + el.reader.clientHeight >= el.reader.scrollHeight - 480 && maxChunk.end < sura.ayaCount) {
    adjacent = sura.chunkManifest.chunks.find(chunk => chunk.start > maxChunk.start) || null;
    direction = 'next';
  }
  if (!adjacent || !direction) return;

  readerChunkLoadPending = true;
  const oldTop = el.reader.scrollTop;
  const oldHeight = el.reader.scrollHeight;
  try {
    await ensureSuraLoaded(sura, adjacent.start, false);
    if (state.sura !== sura.number) return;
    if (direction === 'previous') {
      renderSura(0);
      el.reader.scrollTop = oldTop + Math.max(0, el.reader.scrollHeight - oldHeight);
    } else {
      renderSura(oldTop);
    }
    renderAyaList(sura.number);
  } catch (error) {
    console.warn('Adjacent Quran chunk could not be loaded.', error);
  } finally {
    readerChunkLoadPending = false;
  }
}

function bindEvents() {
  el.reader.addEventListener('scroll', loadAdjacentReaderChunk, { passive: true });

  /* --- homepage Surah picker --- */
  if (el.homeSuraList) {
    el.homeSuraList.addEventListener('click', e => {
      const item = e.target.closest('.home-sura-item');
      if (!item) return;
      const num = Number(item.dataset.sura);
      if (!SURA_BY_NUM[num]) return;
      activateReaderView();
      loadSura(num, { aya: 1, play: false });
    });
  }
  if (el.homeSuraSearch) {
    el.homeSuraSearch.addEventListener('input', () => {
      const q = el.homeSuraSearch.value.trim().toLowerCase();
      let visible = 0;
      el.homeSuraList.querySelectorAll('.home-sura-item').forEach(item => {
        const hit = !q || item.dataset.search.includes(q);
        item.hidden = !hit;
        if (hit) visible++;
      });
      if (el.homeSuraEmpty) el.homeSuraEmpty.hidden = visible !== 0;
    });
  }

  /* --- sura column --- */
  el.suraList.addEventListener('click', e => {
    const item = e.target.closest('.sura-item');
    if (!item) return;
    if (item.dataset.collectionTextId && state.activeCollection) {
      if (window.QuranMemorizerCollections) window.QuranMemorizerCollections.writeRoute(state.activeCollection, item.dataset.collectionTextId, 1);
    } else if (item.dataset.sura) {
      loadSura(+item.dataset.sura, { aya: 1, play: true, opening: true });
    }
    if (isMobile()) setTimeout(closeDrawer, 140);
  });

  /* --- aya column --- */
  el.ayaList.addEventListener('click', e => {
    const btn = e.target.closest('.aya-btn');
    if (!btn) return;
    const n = +btn.dataset.aya;
    goToAya(n, { play: true, opening: n === 1 });
    if (isMobile()) setTimeout(closeDrawer, 140);
  });

  /* --- sura search --- */
  el.suraSearch.addEventListener('input', () => {
    const q = el.suraSearch.value.trim().toLowerCase();
    el.suraList.querySelectorAll('.sura-item').forEach(item => {
      const hit = !q || item.dataset.search.indexOf(q) !== -1;
      item.style.display = hit ? '' : 'none';
    });
  });

  /* --- reader click --- */
  el.reader.addEventListener('click', e => {
    const readingDownloadButton = e.target.closest('[data-download-reading]');
    if (readingDownloadButton) {
      e.preventDefault();
      e.stopPropagation();
      downloadCollectionText(state.activeReading, readingDownloadButton);
      return;
    }
    const downloadButton = e.target.closest('[data-download-sura]');
    if (downloadButton) {
      e.preventDefault();
      e.stopPropagation();
      downloadSurahAudio(Number(downloadButton.dataset.downloadSura), downloadButton);
      return;
    }
    const ustadButton = e.target.closest('[data-play-ustad]');
    const compareButton = e.target.closest('[data-compare-aya]');
    if (ustadButton || compareButton) {
      e.preventDefault();
      e.stopPropagation();
      const aya = Number((ustadButton || compareButton).dataset[ustadButton ? 'playUstad' : 'compareAya']);
      if (ustadButton) playTrack(state.sura, aya, { forceUstad: true });
      else window.QuranMemorizerTamreen && window.QuranMemorizerTamreen.open(state.sura, aya);
      return;
    }
    const recordButton = e.target.closest('[data-record-aya]');
    const playRecordingButton = e.target.closest('[data-play-recording]');
    const deleteRecordingButton = e.target.closest('[data-delete-recording]');
    if (recordButton || playRecordingButton || deleteRecordingButton) {
      e.preventDefault();
      e.stopPropagation();
      const aya = Number((recordButton || playRecordingButton || deleteRecordingButton).dataset[
        recordButton ? 'recordAya' : playRecordingButton ? 'playRecording' : 'deleteRecording'
      ]);
      const identity = getCurrentRecordingIdentity(aya);
      const identityKey = recordingIdentityKey(identity);
      if (recordButton) {
        if (activeRecorder && activeRecordingKey && recordingIdentityKey(activeRecordingKey) === identityKey) {
          activeRecorder.stop();
          setRecordingActionButton(recordButton, 'stop', 'Saving recording…');
        } else {
          startUserRecording(identity, null, recordButton);
        }
      } else if (playRecordingButton) {
        playUserRecording(identity);
      } else {
        deleteUserRecording(identity).then(() => {
          refreshRecordingControls(getCurrentRecordingIdentity());
          toast('Saved recording deleted.');
        }).catch(error => toast('Could not delete recording: ' + error.message));
      }
      return;
    }
    const card = e.target.closest('.aya');
    if (!card) return;
    if (e.target.closest('.aya-recording')) return;
    const sel = window.getSelection && String(window.getSelection());
    if (sel && sel.length > 0) return;
    const n = +card.dataset.aya;
    goToAya(n, { play: true, opening: n === 1 });
  });

  /* --- transport --- */
  el.btnPlay.addEventListener('click', () => {
    if (activeRecorder) return;
    if (!audio.paused) {
      audio.pause();
      setNativePlaybackActive(false);
      return;
    }
    if (configDirty || !state.started || !audio.src) startPlayback();
    else {
      setNativePlaybackActive(playbackMode === 'sequence');
      audio.play().catch(() => setNativePlaybackActive(false));
    }
  });

  el.btnNext.addEventListener('click', () => {
    if (activePlaylist) { advancePlaylist(true); return; }
    const s = getCurrentReading();
    if (!s) return;
    if (state.aya < s.ayaCount) goToAya(state.aya + 1, { play: true });
    else stopAll();
  });

  el.btnPrev.addEventListener('click', () => {
    if (activePlaylist) { retreatPlaylist(); return; }
    if (audio.currentTime > 3 && state.playingAya !== null) { replayCurrent(); return; }
    if (state.aya > 1) goToAya(state.aya - 1, { play: true });
    else replayCurrent();
  });

  el.btnStop.addEventListener('click', stopAll);

  /* --- mobile repeat icon button : opens settings sheet --- */
  el.btnRepeatSettings.addEventListener('click', () => {
    openSettings();
    // give the sheet a moment to open, then scroll the repeat section into view
    setTimeout(() => {
      const section = el.settingsSheet.querySelector('.repeat-section');
      if (section) section.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 320);
  });

  /* --- progress seek --- */
  el.progress.addEventListener('click', e => {
    if (!audio.duration) return;
    const rect = el.progress.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.currentTime = pct * audio.duration;
  });

  /* --- display toggles --- */
  el.toggleTranslit.addEventListener('change', () => {
    state.showTranslit = el.toggleTranslit.checked;
    applyDisplayClasses();
    saveDisplayPrefs();
  });
  el.toggleEnglish.addEventListener('change', () => {
    state.showEnglish = el.toggleEnglish.checked;
    applyDisplayClasses();
    saveDisplayPrefs();
  });
  el.toggleUrdu.addEventListener('change', () => {
    state.showUrdu = el.toggleUrdu.checked;
    applyDisplayClasses();
    saveDisplayPrefs();
  });
  el.togglePersian.addEventListener('change', () => {
    state.showPersian = el.togglePersian.checked;
    applyDisplayClasses();
    saveDisplayPrefs();
  });

  const fontSizeControls = [
    ['arabic', el.fontSizeArabic, el.fontSizeArabicValue],
    ['transliteration', el.fontSizeTransliteration, el.fontSizeTransliterationValue],
    ['english', el.fontSizeEnglish, el.fontSizeEnglishValue],
    ['urdu', el.fontSizeUrdu, el.fontSizeUrduValue],
    ['persian', el.fontSizePersian, el.fontSizePersianValue]
  ];
  for (const [key, input, output] of fontSizeControls) {
    if (!input || !output) continue;
    const applyControlValue = () => {
      const limits = FONT_SIZE_LIMITS[key];
      const value = Number(input.value);
      if (!Number.isFinite(value)) return;
      state.fontSizes[key] = Math.round(Math.max(limits.min, Math.min(limits.max, value)));
      input.value = String(state.fontSizes[key]);
      output.textContent = state.fontSizes[key] + ' px';
      applyFontSizes();
      saveDisplayPrefs();
    };
    // `input` gives live feedback; `change` is a reliable final commit on
    // Android WebView and touch browsers that coalesce range-input events.
    input.addEventListener('input', applyControlValue);
    input.addEventListener('change', applyControlValue);
  }
  el.mobileToggleBismillah.addEventListener('change', () => {
    state.playBismillah = el.mobileToggleBismillah.checked;
    saveDisplayPrefs();
  });
  el.playbackSpeed.addEventListener('input', () => {
    const speed = Number(el.playbackSpeed.value);
    if (!Number.isFinite(speed)) return;
    state.playbackSpeed = Math.max(0.5, Math.min(1.5, speed));
    applyPlaybackSpeed();
    el.playbackSpeedValue.textContent = Number(state.playbackSpeed.toFixed(2)).toString() + '×';
    saveDisplayPrefs();
  });
  el.resetPlaybackSpeed.addEventListener('click', () => {
    state.playbackSpeed = 1;
    el.playbackSpeed.value = '1';
    applyPlaybackSpeed();
    el.playbackSpeedValue.textContent = '1×';
    saveDisplayPrefs();
  });

  /* --- reciter selects --- */
  el.mobileReciterSelect.addEventListener('change', () => setReciter(el.mobileReciterSelect.value));

  /* --- drawer --- */
  el.btnOpenDrawer.addEventListener('click', openDrawer);
  el.btnCloseDrawer.addEventListener('click', closeDrawer);
  el.drawerBackdrop.addEventListener('click', closeDrawer);
  el.drawerTabs.addEventListener('click', e => {
    const t = e.target.closest('.drawer-tab');
    if (!t) return;
    setDrawerTab(t.dataset.tab);
  });

  /* --- settings sheet --- */
  if (el.themeSelect) el.themeSelect.addEventListener('change', () => {
    if (!['system', 'light', 'dark-green'].includes(el.themeSelect.value)) return;
    state.theme = el.themeSelect.value;
    applyTheme();
    saveDisplayPrefs();
  });
  el.btnOpenSettings.addEventListener('click', openSettings);
  el.btnOpenSettingsDesktop.addEventListener('click', openSettings);
  el.settingsBackdrop.addEventListener('click', closeSettings);
  el.sheetDone.addEventListener('click', closeSettings);
  if (el.btnSaveSettings) el.btnSaveSettings.addEventListener('click', () => {
    const saved = saveDisplayPrefs();
    closeSettings();
    toast(saved ? 'Settings saved' : 'Could not save settings on this device.');
  });
  if (el.btnConnectRecordingFolder) el.btnConnectRecordingFolder.addEventListener('click', connectRecordingFolder);
  if (el.btnUseBrowserStorage) el.btnUseBrowserStorage.addEventListener('click', useBrowserRecordingStorage);
  if (el.btnExportRecordings) el.btnExportRecordings.addEventListener('click', exportRecordingsArchive);
  if (el.btnImportRecordings && el.recordingArchiveInput) {
    el.btnImportRecordings.addEventListener('click', () => el.recordingArchiveInput.click());
    el.recordingArchiveInput.addEventListener('change', () => importRecordingsArchive(el.recordingArchiveInput.files && el.recordingArchiveInput.files[0]));
  }

  /* --- edge swipe to open drawer --- */
  let swipeTracking = false;
  let sx = 0, sy = 0, st = 0;

  document.addEventListener('touchstart', e => {
    if (!isMobile()) { swipeTracking = false; return; }
    if (e.touches.length !== 1) { swipeTracking = false; return; }
    const t = e.touches[0];
    if (t.clientX <= 16 &&
        !el.sidebar.classList.contains('open') &&
        !el.settingsSheet.classList.contains('open')) {
      swipeTracking = true;
      sx = t.clientX; sy = t.clientY; st = Date.now();
    } else {
      swipeTracking = false;
    }
  }, { passive: true });

  document.addEventListener('touchend', e => {
    if (!swipeTracking) return;
    swipeTracking = false;
    if (!isMobile()) return;

    const t = e.changedTouches[0];
    const dx = t.clientX - sx;
    const dy = t.clientY - sy;
    const dt = Date.now() - st;

    if (dx >= 80 && dt <= 350 && Math.abs(dy) <= 25 && dx > 0) {
      openDrawer();
    }
  }, { passive: true });

  /* --- keyboard --- */
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

    if (e.code === 'Escape') {
      if (el.sidebar.classList.contains('open')) { closeDrawer(); return; }
      if (el.settingsSheet.classList.contains('open')) { closeSettings(); return; }
    }
    if (e.code === 'Space')           { e.preventDefault(); el.btnPlay.click(); }
    else if (e.code === 'ArrowRight')  { e.preventDefault(); el.btnNext.click(); }
    else if (e.code === 'ArrowLeft')   { e.preventDefault(); el.btnPrev.click(); }
  });

  /* --- viewport sync --- */
  const syncViewport = () => {
    el.btnCloseDrawer.style.display = isMobile() ? 'flex' : 'none';
    positionRepeatBlock();
    if (!isMobile()) closeDrawer();
  };
  syncViewport();
  window.addEventListener('resize', syncViewport);
  window.addEventListener('orientationchange', () => setTimeout(syncViewport, 120));
  window.addEventListener('hashchange', handleQuranHashChange);
  if (navigator.mediaSession && typeof navigator.mediaSession.setActionHandler === 'function') {
    try {
      navigator.mediaSession.setActionHandler('play', () => { if (audio.paused) el.btnPlay.click(); });
      navigator.mediaSession.setActionHandler('pause', () => { if (!audio.paused) el.btnPlay.click(); });
      navigator.mediaSession.setActionHandler('nexttrack', () => el.btnNext.click());
      navigator.mediaSession.setActionHandler('previoustrack', () => el.btnPrev.click());
      navigator.mediaSession.setActionHandler('stop', () => el.btnStop.click());
    } catch (error) { console.warn('Some media-session actions are unavailable.', error); }
  }
}

function setReciter(id) {
  if (isCollectionReading()) { toast('Reciter selection applies to Qur’an audio. Dua and Ziyarat lines use your saved recordings.'); return; }
  if (!RECITERS.some(reciter => reciter.id === id)) return;
  const activeItem = activePlaylist && activePlaylist.items[activePlaylistIndex];
  const playingNonQuranItem = Boolean(activeItem && activeItem.type !== 'quran-ayah-range');
  state.reciter = id;
  saveDisplayPrefs();
  configDirty = true;
  syncReciterUI();
  if (!playingNonQuranItem && state.playingAya !== null && state.started) {
    const wasPlaying = !audio.paused;
    const aya = state.playingAya;
    playTrack(state.sura, aya).then(() => { if (!wasPlaying) audio.pause(); });
  }
  toast(playingNonQuranItem
    ? 'Reciter: ' + currentReciter().name + ' · applies to Qur’an items in this collection'
    : 'Reciter: ' + currentReciter().name);
}

/* ==================================================================
   20. TOAST
   ================================================================== */
let toastTimer = null;
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), 3500);
}

/* ==================================================================
   HOME PAGE
   ================================================================== */
/* The inline homepage handler in index.html opens the Surah chooser.
   Do not add reader-active here: that hides the homepage immediately. */

/* ==================================================================
   21. GO
   ================================================================== */
updateOpts();
window.QuranMemorizerReader = Object.freeze({
  ready: appReady,
  async restoreSidebar() {
    await appReady;
    if (!SURAS.length || state.activeCollection) return false;
    el.sidebar.classList.remove('my-collections-sidebar');
    buildSidebar();
    renderAyaList(state.sura);
    markCurrentSura();
    return true;
  },
  openCollection: (...args) => appReady.then(() => openCollectionReading(...args)),
  openPlaylist: async playlist => {
    try {
      return await openQuranPlaylist(playlist);
    } catch (error) {
      console.error('Collection playback could not be started.', error);
      closeQuranPlaylist();
      toast('Could not start this collection. Please try again.');
      return false;
    }
  },
  closePlaylist: () => closeQuranPlaylist(),
  getPlaylistState: () => activePlaylist ? ({ id: activePlaylist.id, name: activePlaylist.name, index: activePlaylistIndex, count: activePlaylist.items.length }) : null,
  exitCollection: () => exitCollectionReading(),
  goToCollectionSection: (section, opts) => goToCollectionSection(section, opts),
  isCollectionReading,
  isRecording: () => Boolean(activeRecorder),
  async getTamreenRecording(sura, aya) {
    const record = await getUserRecording(Number(sura), Number(aya));
    return record && record.blob ? record.blob : null;
  },
  getTamreenUstadUrl(sura, aya) { return trackUrl(Number(sura), Number(aya)); },
  async saveTamreenRecording(sura, aya, blob) {
    const saved = await saveUserRecording(Number(sura), Number(aya), blob);
    refreshRecordingControls(getCurrentRecordingIdentity());
    return saved;
  },
  notify: message => toast(message),
  stopPlayback: () => stopAll(),
  getActiveReading: () => state.activeReading,
  getState: () => ({ collection: state.activeCollection, readingId: state.activeReading && state.activeReading.id, section: state.aya }),
  searchSurahs(query) {
    const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u064B-\u065F\u0670]/g, '').toLowerCase();
    const q = normalize(query).trim();
    if (!q) return [];
    return SURAS.filter(s => normalize(s.number + ' ' + s.englishName + ' ' + s.arabicName).includes(q))
      .slice(0, 6).map(s => ({ number: s.number, title: s.englishName, arabicTitle: s.arabicName, detail: s.ayaCount + ' ayat' }));
  },
  async openSurah(sura, aya) {
    await appReady;
    const number = Number(sura);
    if (!SURA_BY_NUM[number]) return false;
    activateReaderView();
    await loadSura(number, { aya: Number(aya) || 1, play: false });
    return true;
  },
  getAyahCount(sura) { const entry = SURA_BY_NUM[Number(sura)]; return entry ? entry.ayaCount : 0; },
  async resumeQuran() {
    await appReady;
    const last = readLastQuranPosition();
    if (!last) return false;
    activateReaderView();
    await loadSura(last.sura, { aya: last.aya, play: false });
    return true;
  },
  showCollectionCatalog(collection, catalog) {
    if (activePlaylist) closeQuranPlaylist();
    else stopAll();
    state.activeCollection = collection;
    state.activeReading = null;
    state.collectionCatalog = catalog || null;
    document.body.classList.add('collection-active');
    document.body.classList.remove('collection-reading');
    renderCollectionSidebar();
    if (el.ayaColHead) el.ayaColHead.textContent = 'Lines';
    if (el.ayaList) el.ayaList.innerHTML = '<div class="collection-empty-state">Choose a reading to see its recitation lines.</div>';
    setDrawerTab('sura');
  }
});

init();
ensureRecordingStorageInitialized().catch(error => {
  console.warn('Could not initialize local recording storage.', error);
  updateRecordingStorageUI();
});

})();