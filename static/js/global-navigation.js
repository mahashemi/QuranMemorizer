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
const banner = $('#tamreenPracticeBanner');
if (!drawer || !backdrop || !trigger || !home) return;

let returnFocus = null;
const reader = () => window.QuranMemorizerReader;

function setMode(mode) {
  const library = mode === 'duas' || mode === 'ziyarats';
  const learningMode = library ? 'reading' : mode;
  body.dataset.learningMode = learningMode;
  body.classList.toggle('tamreen-mode', learningMode === 'tamreen');
  if (banner) banner.hidden = learningMode !== 'tamreen';
  try { localStorage.setItem('quranPlayer.learningMode.v1', learningMode); } catch (_) {}
  drawer.querySelectorAll('[data-nav-action]').forEach(button => {
    const active = button.dataset.navAction === mode;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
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
  if (pickerTitle) pickerTitle.textContent = mode === 'tamreen' ? 'Choose a Surah to practise' : 'Choose a Surah';
  const headerTitle = $('#mobHdrSura');
  const headerSub = $('#mobHdrSub');
  if (headerTitle) headerTitle.textContent = mode === 'tamreen' ? 'Tamreen' : 'Reading';
  if (headerSub) headerSub.textContent = mode === 'tamreen' ? 'Choose a Surah to practise' : 'Choose a Surah to read';
  const search = $('#homeSuraSearch');
  if (search) search.focus({ preventScroll: true });
  home.scrollTo({ top: 0, behavior: 'auto' });
}
async function openLearningMode(mode) {
  closeNavigation();
  const api = reader();
  setMode(mode);
  if (api && typeof api.resumeQuran === 'function') {
    try {
      if (await api.resumeQuran()) return;
    } catch (error) {
      console.warn('Could not resume the last Qur’an position.', error);
    }
  }
  if (api && typeof api.isCollectionReading === 'function' && api.isCollectionReading()) {
    try { await api.exitCollection(); } catch (error) { console.warn('Could not leave the collection reader.', error); }
  }
  if (api && typeof api.stopPlayback === 'function') api.stopPlayback();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  showPicker(mode);
}
async function openHome() {
  closeNavigation();
  const api = reader();
  if (api && typeof api.stopPlayback === 'function') api.stopPlayback();
  if (api && typeof api.isCollectionReading === 'function' && api.isCollectionReading()) {
    try { await api.exitCollection(); } catch (error) { console.warn('Could not close the current reading.', error); }
  }
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  setMode('home');
  body.classList.remove('reader-active', 'collection-active', 'collection-reading');
  if (home) home.removeAttribute('aria-hidden');
  if (welcome) welcome.hidden = false;
  if (picker) picker.hidden = true;
  const headerTitle = $('#mobHdrSura');
  const headerSub = $('#mobHdrSub');
  if (headerTitle) headerTitle.textContent = 'Qur’an Memorizer';
  if (headerSub) headerSub.textContent = 'Read · Practise · Memorise';
  home.scrollTo({ top: 0, behavior: 'auto' });
}
function openLibrary(domain) {
  closeNavigation();
  setMode(domain);
  const button = $('.reading-domain-nav [data-domain="' + domain + '"]');
  if (button) {
    button.click();
    return;
  }
  location.hash = '#/' + domain;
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
drawer.addEventListener('click', event => {
  const button = event.target.closest('[data-nav-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.navAction;
  if (action === 'home') { openHome(); return; }
  if (action === 'quran' || action === 'reading') { openLearningMode('reading'); return; }
  if (action === 'tamreen') { openLearningMode('tamreen'); return; }
  if (action === 'duas' || action === 'ziyarats') { openLibrary(action); return; }
  if (action === 'hadith') { openHome().then(() => $('#dailyHadithCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); return; }
  if (action === 'settings') openSettings();
});
document.addEventListener('click', event => {
  const modeButton = event.target.closest('[data-open-mode]');
  if (!modeButton || modeButton.disabled) return;
  const mode = modeButton.dataset.openMode;
  if (mode === 'reading' || mode === 'tamreen') openLearningMode(mode);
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
});

let initialMode = 'home';
try {
  const savedMode = localStorage.getItem('quranPlayer.learningMode.v1');
  if (body.classList.contains('reader-active')) initialMode = savedMode === 'tamreen' ? 'tamreen' : 'reading';
  else if (/^#\/(?:dua|duas)\b/i.test(location.hash)) initialMode = 'duas';
  else if (/^#\/(?:ziyarat|ziyarats)\b/i.test(location.hash)) initialMode = 'ziyarats';
  else if (/^#\/(?:surah|sura)\//i.test(location.hash)) initialMode = savedMode === 'tamreen' ? 'tamreen' : 'reading';
} catch (_) {}
drawer.inert = true;
setMode(initialMode);
})();
