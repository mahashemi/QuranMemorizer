(function () {
'use strict';
const fetchJson = (...args) => window.QuranMemorizerData.fetchJson(...args);

const COLLECTIONS = {
  duas: { kind: 'dua', title: 'Duas', subtitle: 'Supplications narrated in the teachings of Ahl al-Bayt (عليهم السلام)' },
  ziyarats: { kind: 'ziyarat', title: 'Ziyarats', subtitle: 'Visitations and salutations to the Prophet and his purified family (عليهم السلام)' }
};
const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
let activeCollection = null;
let activeText = null;
let activeManifest = null;
let activeCatalog = null;
let requestToken = 0;
const readingManifestCache = new Map();
const LAST_COLLECTION_ROUTE_PREFIX = 'quranPlayer.lastCollectionRoute.';
let searchCatalogsPromise = null;
let globalSearchRequest = 0;
function rememberCollectionRoute(collection, id, section) {
  if (!COLLECTIONS[collection] || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(String(id || '')) ||
      !Number.isSafeInteger(Number(section)) || Number(section) < 1) return;
  try { localStorage.setItem(LAST_COLLECTION_ROUTE_PREFIX + collection, JSON.stringify({ id: String(id), section: Number(section) })); } catch (_) {}
}
function rememberedCollectionRoute(collection) {
  try {
    const saved = JSON.parse(localStorage.getItem(LAST_COLLECTION_ROUTE_PREFIX + collection) || 'null');
    if (!saved || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(String(saved.id || '')) ||
        !Number.isSafeInteger(Number(saved.section)) || Number(saved.section) < 1) return null;
    return '#/' + COLLECTIONS[collection].kind + '/' + saved.id + '/line/' + Number(saved.section);
  } catch (_) { return null; }
}
async function loadSearchCatalogs() {
  if (!searchCatalogsPromise) {
    searchCatalogsPromise = Promise.all(['duas', 'ziyarats'].map(async collection =>
      [collection, validateCatalog(collection, await fetchJson('data/' + collection + '/manifest.json'))]
    )).then(entries => new Map(entries)).catch(error => {
      searchCatalogsPromise = null;
      throw error;
    });
  }
  return searchCatalogsPromise;
}
function normalizeSearch(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').toLowerCase().trim();
}

const reader = $('#reader');
const topbar = $('.topbar');
const home = $('#homePage');
if (!reader || !topbar) return;

const nav = document.createElement('nav');
nav.className = 'reading-domain-nav';
nav.setAttribute('aria-label', 'Reading mode');
nav.innerHTML =
  '<button type="button" data-domain="quran">Qur’an</button>' +
  '<button type="button" data-domain="duas">Duas</button>' +
  '<button type="button" data-domain="ziyarats">Ziyarat</button>';
const spacer = $('.spacer', topbar);
topbar.insertBefore(nav, spacer || null);
const mobileNav = $('.mobile-domain-nav');
const domainNavs = [nav, mobileNav].filter(Boolean);

function setDomain(domain) {
  document.body.classList.toggle('collection-active', domain !== 'quran');
  document.body.dataset.readingMode = domain;
  domainNavs.forEach(container => container.querySelectorAll('button').forEach(button => {
    const selected = button.dataset.domain === domain;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }));
  const domainTitle = domain === 'quran' ? 'Qur’an' : (domain === 'duas' ? 'Duas' : 'Ziyarats');
  // In catalogue view the mobile header must identify the active library,
  // rather than retaining the title of the last Quran Surah.
  if (domain !== 'quran') {
    const mobileTitle = $('#mobHdrSura');
    const mobileSubtitle = $('#mobHdrSub');
    if (mobileTitle) mobileTitle.textContent = domainTitle;
    if (mobileSubtitle) mobileSubtitle.textContent = 'Reading library';
  }
  document.title = domainTitle + ' — QuranMemorizer';
}
function showReader() {
  document.body.classList.add('reader-active');
  if (home) home.setAttribute('aria-hidden', 'true');
}
function writeRoute(collection, id, section = 1) {
  const config = COLLECTIONS[collection];
  if (!config || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(String(id || '')) ||
      !Number.isSafeInteger(Number(section)) || Number(section) < 1) return;
  const next = '#/' + config.kind + '/' + id + '/line/' + Number(section);
  if (location.hash !== next) location.hash = next;
}
function parseRoute() {
  const hash = String(location.hash || '');
  const catalog = hash.match(/^#\/(duas|ziyarats)\/?$/i);
  if (catalog) return { collection: catalog[1].toLowerCase(), catalog: true };
  const match = hash.match(/^#\/(dua|ziyarat)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(section|line)\/(\d+)\/?$/i);
  if (!match) return null;
  const section = Number(match[4]);
  if (!Number.isSafeInteger(section) || section < 1) return null;
  return { collection: match[1].toLowerCase() === 'dua' ? 'duas' : 'ziyarats', id: match[2].toLowerCase(), section, legacy: match[3].toLowerCase() === 'section', catalog: false };
}
function validateCatalog(collection, manifest) {
  if (!COLLECTIONS[collection] || !manifest || manifest.version !== 1 ||
      manifest.collection !== collection || !Array.isArray(manifest.texts)) {
    throw new Error('The ' + collection + ' catalogue is invalid.');
  }
  const seen = new Set();
  for (const item of manifest.texts) {
    if (!item || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(item.id || '') ||
        seen.has(item.id) || !item.title || item.manifest !== item.id + '/manifest.json') {
      throw new Error('The collection catalogue contains invalid or duplicate reading metadata.');
    }
    seen.add(item.id);
  }
  return manifest;
}
function validateReadingManifest(manifest, id, kind) {
  if (!manifest || manifest.version !== 1 || manifest.id !== id || manifest.kind !== kind ||
      !Number.isInteger(manifest.recordCount) || manifest.recordCount < 1 ||
      !Array.isArray(manifest.chunks) || !manifest.chunks.length) {
    throw new Error('The reading manifest is invalid.');
  }
  let next = 1;
  for (const chunk of manifest.chunks) {
    if (!chunk || chunk.start !== next || !Number.isInteger(chunk.end) ||
        chunk.end < chunk.start || chunk.end > manifest.recordCount ||
        !/^segments_\d{3,}_\d{3,}\.json$/.test(chunk.file || '')) {
      throw new Error('The reading manifest has a missing or invalid passage range.');
    }
    next = chunk.end + 1;
  }
  if (next !== manifest.recordCount + 1) throw new Error('The reading manifest does not cover every passage.');
  return manifest;
}
function orderedTexts(manifest) {
  return (manifest && manifest.texts || []).slice().sort((a, b) =>
    (Number(a.order || a.canonicalNumber || 999999) - Number(b.order || b.canonicalNumber || 999999)) ||
    String(a.title).localeCompare(String(b.title))
  );
}
function showCatalog(collection, manifest) {
  activeCollection = collection;
  activeCatalog = manifest;
  activeText = null;
  activeManifest = null;
  setDomain(collection);
  showReader();
  const config = COLLECTIONS[collection];
  const groups = new Map();
  for (const item of orderedTexts(manifest)) {
    const group = item.group || config.title;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(item);
  }
  let html =
    '<section class="collection-page">' +
      '<header class="collection-heading">' +
        '<div class="collection-kicker">READING LIBRARY</div>' +
        '<h1>' + esc(config.title) + '</h1>' +
        '<p>' + esc(config.subtitle) + '</p>' +
        '<div class="collection-count">' + manifest.texts.length + ' readings · source review status shown individually</div>' +
      '</header>';
  for (const [group, items] of groups) {
    html += '<section class="collection-group"><h2>' + esc(group) + '</h2><div class="collection-cards">';
    for (const item of items) {
      const status = item.sourceStatus === 'verified' ? 'Verified' : 'Imported · review pending';
      html +=
        '<button class="collection-card" type="button" data-text-id="' + esc(item.id) + '">' +
          '<span class="collection-card-mark">✦</span>' +
          '<span class="collection-card-copy"><strong>' + esc(item.title) + '</strong>' +
          (item.arabicTitle ? '<span class="collection-arabic" lang="ar" dir="rtl">' + esc(item.arabicTitle) + '</span>' : '') +
          (item.description ? '<span>' + esc(item.description) + '</span>' : '') +
          '<span class="collection-status">' + status + '</span></span>' +
          '<span class="collection-card-arrow">→</span>' +
        '</button>';
    }
    html += '</div></section>';
  }
  html += '<button class="collection-back" type="button" data-back-home>← Back to home</button></section>';
  reader.innerHTML = html;
  window.QuranMemorizerReader.showCollectionCatalog(collection, manifest);
}
async function openCatalog(collection) {
  const config = COLLECTIONS[collection];
  if (!config) return;
  await window.QuranMemorizerReader.ready;
  if (window.QuranMemorizerReader.isRecording()) {
    window.QuranMemorizerReader.notify('Finish the current recording before leaving this passage. Your recording is still active.');
    return;
  }
  const token = ++requestToken;
  setDomain(collection);
  showReader();
  reader.innerHTML = '<section class="collection-state"><h1>' + esc(config.title) + '</h1><p>Loading reading library…</p></section>';
  try {
    const manifest = validateCatalog(collection, await fetchJson('data/' + collection + '/manifest.json'));
    if (token !== requestToken) return;
    // The catalogue renderer clears the active reading without rewriting this
    // collection URL to a Qur’an route.
    showCatalog(collection, manifest);
  } catch (error) {
    if (token !== requestToken) return;
    reader.innerHTML = '<section class="collection-state"><h1>Unable to open ' + esc(config.title) + '</h1><p>' + esc(error.message) + '</p></section>';
  }
}
async function openText(collection, id, section = 1, legacy = false) {
  await window.QuranMemorizerReader.ready;
  const config = COLLECTIONS[collection];
  if (!config) return;
  const token = ++requestToken;
  try {
    if (!activeCatalog || activeCollection !== collection) {
      activeCatalog = validateCatalog(collection, await fetchJson('data/' + collection + '/manifest.json'));
    }
    const textMeta = activeCatalog.texts.find(item => item.id === id);
    if (!textMeta) throw new Error('This reading is not present in the current catalogue.');
    setDomain(collection);
    showReader();
    reader.innerHTML = '<section class="collection-state"><h1>' + esc(textMeta.title) + '</h1><p>Loading recitation lines…</p></section>';
    const manifest = validateReadingManifest(
      await fetchJson('data/' + collection + '/' + id + '/manifest.json'),
      id,
      config.kind
    );
    readingManifestCache.set(collection + ':' + id, manifest);
    if (token !== requestToken) return;
    activeCollection = collection;
    activeText = textMeta;
    activeManifest = manifest;
    const targetLine = legacy && Array.isArray(manifest.sourceGroups) && manifest.sourceGroups[section - 1]
      ? manifest.sourceGroups[section - 1].lineStart
      : section;
    rememberCollectionRoute(collection, id, targetLine);
    await window.QuranMemorizerReader.openCollection(collection, id, targetLine, textMeta, activeCatalog, manifest);
  } catch (error) {
    if (token !== requestToken) return;
    reader.innerHTML =
      '<section class="collection-state"><h1>' + esc(id) + '</h1><p>' + esc(error.message) + '</p>' +
      '<button class="collection-back" type="button" data-back-catalog>← Back to ' + esc(config.title) + '</button></section>';
  }
}
async function handleRoute() {
  const route = parseRoute();
  if (!route) {
    if (/^#\/(?:surah|sura)\//i.test(location.hash)) {
      requestToken++;
      setDomain('quran');
      return;
    }
    if (!location.hash) {
      const token = ++requestToken;
      if (window.QuranMemorizerReader && window.QuranMemorizerReader.isCollectionReading()) {
        await window.QuranMemorizerReader.exitCollection();
      }
      // A newer route may arrive while the reader is asynchronously exiting.
      // Exiting a collection may write the saved Qur’an route; clear that expected
      // synchronization so the explicit Back-to-home action still reaches home.
      if (token !== requestToken) return;
      if (location.hash && !/^#\/(?:surah|sura)\/\d+(?:\/(?:ayah|aya)\/\d+)?\/?$/i.test(location.hash)) return;
      document.body.classList.remove('reader-active', 'collection-active', 'collection-reading');
      if (home) home.removeAttribute('aria-hidden');
      setDomain('quran');
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    }
    return;
  }
  const config = COLLECTIONS[route.collection];
  if (!config) return;
  if (route.catalog) {
    await openCatalog(route.collection);
    return;
  }
  const current = window.QuranMemorizerReader.getActiveReading();
  const state = window.QuranMemorizerReader.getState();
  if (current && current.collection === route.collection && current.id === route.id) {
    const targetLine = route.legacy && Array.isArray(activeManifest && activeManifest.sourceGroups) && activeManifest.sourceGroups[route.section - 1]
      ? activeManifest.sourceGroups[route.section - 1].lineStart
      : route.section;
    if (state.section !== targetLine) window.QuranMemorizerReader.goToCollectionSection(targetLine, { play: false });
    return;
  }
  await openText(route.collection, route.id, route.section, route.legacy);
}
domainNavs.forEach(container => container.addEventListener('click', async event => {
  const button = event.target.closest('[data-domain]');
  if (!button) return;
  const domain = button.dataset.domain;
  if (domain === 'quran') {
    const token = ++requestToken;
    await window.QuranMemorizerReader.exitCollection();
    if (token !== requestToken) return;
    setDomain('quran');
    return;
  }
  const next = rememberedCollectionRoute(domain) || '#/' + domain;
  if (location.hash !== next) location.hash = next;
}));
document.addEventListener('click', async event => {
  const searchResult = event.target.closest('[data-global-search-result]');
  if (searchResult) {
    if (globalSearchInput) { globalSearchInput.value = ''; globalSearchInput.blur(); }
    if (globalSearchResults) globalSearchResults.hidden = true;
    const domain = searchResult.dataset.resultDomain;
    if (domain === 'quran') await window.QuranMemorizerReader.openSurah(searchResult.dataset.sura, 1);
    else writeRoute(domain, searchResult.dataset.readingId, 1);
    return;
  }
  const homeButton = event.target.closest('[data-open-domain]');
  if (homeButton) {
    if (homeButton.dataset.openDomain === 'quran') {
      if (await window.QuranMemorizerReader.resumeQuran()) return;
      const welcome = $('#homeWelcome');
      const picker = $('#homeSuraPicker');
      if (welcome) welcome.hidden = true;
      if (picker) picker.hidden = false;
      const search = $('#homeSuraSearch');
      if (search) search.focus({ preventScroll: true });
      $('#homePage')?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const domain = homeButton.dataset.openDomain;
    const next = rememberedCollectionRoute(domain) || '#/' + domain;
    if (location.hash !== next) location.hash = next;
    return;
  }
  const card = event.target.closest('[data-text-id]');
  if (card) {
    writeRoute(activeCollection, card.dataset.textId, 1);
    return;
  }
  if (event.target.closest('[data-back-catalog]')) {
    const next = '#/' + (activeCollection || 'duas');
    if (location.hash !== next) location.hash = next;
    return;
  }
  if (event.target.closest('[data-back-home]')) {
    if (location.hash) location.hash = '';
  }
});
const globalSearchInput = $('#homeGlobalSearch');
const globalSearchResults = $('#homeGlobalSearchResults');
async function renderGlobalSearch(query) {
  const token = ++globalSearchRequest;
  const q = normalizeSearch(query);
  if (!globalSearchResults) return;
  if (!q) { globalSearchResults.hidden = true; globalSearchResults.replaceChildren(); return; }
  globalSearchResults.hidden = false;
  globalSearchResults.innerHTML = '<div class="home-search-message">Searching all libraries…</div>';
  try {
    await window.QuranMemorizerReader.ready;
    if (token !== globalSearchRequest) return;
    const catalogs = await loadSearchCatalogs();
    if (token !== globalSearchRequest) return;
    const matches = [];
    window.QuranMemorizerReader.searchSurahs(query).forEach(item =>
      matches.push({ domain: 'quran', title: item.title, subtitle: item.arabicTitle + ' · ' + item.detail, number: item.number })
    );
    for (const collection of ['duas', 'ziyarats']) {
      const config = COLLECTIONS[collection];
      for (const item of orderedTexts(catalogs.get(collection))) {
        const haystack = normalizeSearch([item.title, item.arabicTitle, item.description, item.group, item.id].join(' '));
        if (haystack.includes(q)) matches.push({ domain: collection, title: item.title, subtitle: config.title.slice(0, -1) + (item.arabicTitle ? ' · ' + item.arabicTitle : ''), id: item.id });
      }
    }
    const shown = matches.slice(0, 12);
    if (!shown.length) {
      globalSearchResults.innerHTML = '<div class="home-search-message">No matching Surah, Dua, or Ziyarat found.</div>';
      return;
    }
    globalSearchResults.innerHTML = shown.map(item =>
      '<button type="button" class="home-search-result" role="option" data-global-search-result data-result-domain="' + item.domain + '" ' +
      (item.domain === 'quran' ? 'data-sura="' + item.number + '"' : 'data-reading-id="' + esc(item.id) + '"') + '>' +
      '<span class="home-search-result-main"><strong>' + esc(item.title) + '</strong><small>' + esc(item.subtitle) + '</small></span>' +
      '<span class="home-search-result-domain">' + esc(item.domain === 'quran' ? 'Qur’an' : item.domain === 'duas' ? 'Dua' : 'Ziyarat') + '</span></button>'
    ).join('');
  } catch (error) {
    if (token !== globalSearchRequest) return;
    globalSearchResults.innerHTML = '<div class="home-search-message">Search could not be loaded. Please try again.</div>';
    console.warn('Global reading search failed.', error);
  }
}
if (globalSearchInput) globalSearchInput.addEventListener('input', () => renderGlobalSearch(globalSearchInput.value));
window.addEventListener('hashchange', handleRoute);
async function resolveRecordingIdentity(collection, readingId, section) {
  const config = COLLECTIONS[collection];
  const target = Number(section);
  if (!config || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(String(readingId || '')) ||
      !Number.isSafeInteger(target) || target < 1) return null;
  const catalog = activeCatalog && activeCollection === collection
    ? activeCatalog
    : validateCatalog(collection, await fetchJson('data/' + collection + '/manifest.json'));
  if (!catalog.texts.some(item => item.id === readingId)) return null;
  const key = collection + ':' + readingId;
  let manifest = readingManifestCache.get(key);
  if (!manifest) {
    manifest = validateReadingManifest(
      await fetchJson('data/' + collection + '/' + readingId + '/manifest.json'),
      readingId,
      config.kind
    );
    readingManifestCache.set(key, manifest);
  }
  return target <= manifest.recordCount ? { collection, readingId, section: target } : null;
}

window.QuranMemorizerCollections = Object.freeze({
  writeRoute,
  openText,
  openCatalog,
  resolveRecordingIdentity,
  getCatalog: collection => collection === activeCollection ? activeCatalog : null
});
async function initialize() {
  await window.QuranMemorizerReader.ready;
  const initial = parseRoute();
  if (initial || location.hash) await handleRoute();
  else setDomain('quran');
}
initialize().catch(error => console.error('Reading collections could not be initialized.', error));
})();
