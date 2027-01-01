(function () {
'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const body = document.body;
const drawer = $('#globalNavDrawer');
const backdrop = $('#globalNavBackdrop');
const trigger = $('#btnOpenGlobalNav');
const closeButton = $('#btnCloseGlobalNav');
const home = $('#homePage');
const welcome = $('#homeWelcome');
const picker = $('#homeSuraPicker');
const pickerTitle = $('#homeSuraPickerTitle');
if (!drawer || !backdrop || !trigger || !home) return;

let returnFocus = null;
const reader = () => window.QuranMemorizerReader;

function setMode(mode) {
  const normalized = mode === 'quran' ? 'reading' : mode;
  const learningMode = normalized === 'duas' || normalized === 'ziyarats' ? 'reading' : normalized;
  body.dataset.learningMode = learningMode;
  try { localStorage.setItem('quranPlayer.learningMode.v1', learningMode); } catch (_) {}
  const activeAction = normalized === 'reading' ? 'quran' : normalized;
  body.dataset.navigationMode = normalized;
  if (normalized === 'collections') {
    const headerTitle = $('#mobHdrSura');
    const headerSub = $('#mobHdrSub');
    if (headerTitle) headerTitle.textContent = 'My Collections';
    if (headerSub) { headerSub.hidden = false; headerSub.textContent = 'Your saved reading'; }
  } else if (normalized === 'duas' || normalized === 'ziyarats') {
    const headerTitle = $('#mobHdrSura');
    const headerSub = $('#mobHdrSub');
    if (headerTitle) headerTitle.textContent = normalized === 'duas' ? 'Duas' : 'Ziyarats';
    if (headerSub) { headerSub.hidden = false; headerSub.textContent = 'Reading library'; }
  } else if (normalized === 'home') {
    const headerTitle = $('#mobHdrSura');
    const headerSub = $('#mobHdrSub');
    if (headerTitle) headerTitle.textContent = 'Qur’an Memorizer';
    if (headerSub) { headerSub.hidden = false; headerSub.textContent = 'Read · Practise · Memorise'; }
  }
  document.querySelectorAll('[data-nav-action]').forEach(button => {
    const active = button.dataset.navAction === activeAction;
    button.classList.remove('active');
    button.removeAttribute('aria-current');
    if (active) {
      button.classList.add('active');
      button.setAttribute('aria-current', 'page');
    }
  });
}
function closeNavigation() {
  drawer.classList.remove('open');
  backdrop.classList.remove('show');
  backdrop.hidden = true;
  drawer.setAttribute('aria-hidden', 'true');
  drawer.inert = true;
  trigger.setAttribute('aria-expanded', 'false');
  body.classList.remove('global-nav-open');
  if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
}
function openNavigation() {
  returnFocus = document.activeElement;
  drawer.classList.add('open');
  backdrop.hidden = false;
  requestAnimationFrame(() => backdrop.classList.add('show'));
  drawer.setAttribute('aria-hidden', 'false');
  drawer.inert = false;
  trigger.setAttribute('aria-expanded', 'true');
  body.classList.add('global-nav-open');
  const first = drawer.querySelector('button:not(:disabled)');
  if (first) first.focus();
}
function showPicker(mode) {
  setMode(mode);
  body.classList.remove('reader-active', 'collection-active', 'collection-reading');
  if (home) home.removeAttribute('aria-hidden');
  if (welcome) welcome.hidden = true;
  if (picker) picker.hidden = false;
  if (pickerTitle) pickerTitle.textContent = 'Choose a Surah';
  const headerTitle = $('#mobHdrSura');
  const headerSub = $('#mobHdrSub');
  if (headerTitle) headerTitle.textContent = 'Qur’an';
  if (headerSub) { headerSub.hidden = false; headerSub.textContent = 'Choose a Surah to read'; }
  const search = $('#homeSuraSearch');
  if (search) search.focus({ preventScroll: true });
  home.scrollTo({ top: 0, behavior: 'auto' });
}
async function openLearningMode(mode) {
  closeNavigation();
  const api = reader();
  api?.closePlaylist?.();
  setMode(mode);
  if (api && typeof api.resumeQuran === 'function') {
    try {
      if (await api.resumeQuran()) { await api.restoreSidebar?.(); return; }
    } catch (error) {
      console.warn('Could not resume the last Qur’an position.', error);
    }
  }
  if (api && typeof api.getState === 'function' && api.getState()?.collection) {
    try { await api.exitCollection(); } catch (error) { console.warn('Could not leave the active reading library.', error); }
  }
  if (api && typeof api.stopPlayback === 'function') api.stopPlayback();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  showPicker(mode);
}
async function openHome() {
  closeNavigation();
  const api = reader();
  api?.closePlaylist?.();
  if (api && typeof api.stopPlayback === 'function') api.stopPlayback();
  if (api && typeof api.getState === 'function' && api.getState()?.collection) {
    try { await api.exitCollection(); } catch (error) { console.warn('Could not close the current reading library.', error); }
  }
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  await api?.restoreSidebar?.();
  setMode('home');
  body.classList.remove('reader-active', 'collection-active', 'collection-reading');
  if (home) home.removeAttribute('aria-hidden');
  if (welcome) welcome.hidden = false;
  if (picker) picker.hidden = true;
  const headerTitle = $('#mobHdrSura');
  const headerSub = $('#mobHdrSub');
  if (headerTitle) headerTitle.textContent = 'Qur’an Memorizer';
  if (headerSub) { headerSub.hidden = false; headerSub.textContent = 'Read · Practise · Memorise'; }
  home.scrollTo({ top: 0, behavior: 'auto' });
}
function openLibrary(domain) {
  closeNavigation();
  reader()?.closePlaylist?.();
  setMode(domain);
  const collections = window.QuranMemorizerCollections;
  if (collections && typeof collections.openLibrary === 'function') collections.openLibrary(domain);
  else location.hash = '#/' + domain;
}
function openSettings() {
  closeNavigation();
  const settings = $('#btnOpenSettings');
  if (settings) settings.click();
}

trigger.addEventListener('click', () => {
  if (drawer.classList.contains('open')) closeNavigation();
  else openNavigation();
});
closeButton?.addEventListener('click', closeNavigation);
backdrop.addEventListener('click', closeNavigation);
function handleNavigationClick(event) {
  const button = event.target.closest('[data-nav-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.navAction;
  if (action === 'home') { openHome(); return; }
  if (action === 'quran' || action === 'reading') { openLearningMode('reading'); return; }
  if (action === 'duas' || action === 'ziyarats') { openLibrary(action); return; }
  if (action === 'collections') { closeNavigation(); setMode('collections'); window.QuranMemorizerCollections?.open(); return; }
  if (action === 'settings') openSettings();
}
drawer.addEventListener('click', handleNavigationClick);
$('#desktopPrimaryNav')?.addEventListener('click', handleNavigationClick);
document.addEventListener('click', event => {
  const modeButton = event.target.closest('[data-open-mode]');
  if (modeButton && !modeButton.disabled && modeButton.dataset.openMode === 'reading') {
    openLearningMode('reading');
    return;
  }
  const domainButton = event.target.closest('[data-open-domain]');
  if (domainButton) openLibrary(domainButton.dataset.openDomain);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && drawer.classList.contains('open')) {
    closeNavigation();
    return;
  }
  if (event.key !== 'Tab' || !drawer.classList.contains('open')) return;
  const items = Array.from(drawer.querySelectorAll('button:not(:disabled)'));
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
window.addEventListener('hashchange', () => {
  if (/^#\/(?:dua|duas)\b/i.test(location.hash)) setMode('duas');
  else if (/^#\/(?:ziyarat|ziyarats)\b/i.test(location.hash)) setMode('ziyarats');
  else if (location.hash === '#/collections') setMode('collections');
  else if (/^#\/(?:surah|sura)\//i.test(location.hash)) setMode('reading');
  else if (!location.hash) setMode('home');
});

let initialMode = 'home';
try {
  const savedMode = localStorage.getItem('quranPlayer.learningMode.v1');
  // The explicit route is authoritative; reader-active is a shared shell class.
  if (location.hash === '#/collections') initialMode = 'collections';
  else if (/^#\/(?:dua|duas)(?:\/|$)/i.test(location.hash)) initialMode = 'duas';
  else if (/^#\/(?:ziyarat|ziyarats)(?:\/|$)/i.test(location.hash)) initialMode = 'ziyarats';
  else if (/^#\/(?:surah|sura)\//i.test(location.hash)) initialMode = 'reading';
  else if (body.classList.contains('reader-active')) initialMode = 'reading';
} catch (_) {}
drawer.inert = true;
setMode(initialMode);
})();
