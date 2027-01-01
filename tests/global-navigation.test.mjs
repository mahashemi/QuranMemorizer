import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const navigation = readFileSync(new URL('../static/js/global-navigation.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../static/css/sanctuary-theme.css', import.meta.url), 'utf8');
const workflow = readFileSync(new URL('../.github/workflows/validate.yml', import.meta.url), 'utf8');

test('the application-wide header and navigation are present on the home and reader shell', () => {
  assert.match(html, /id="appGlobalHeader"/);
  assert.match(html, /id="btnOpenGlobalNav"/);
  assert.match(html, /id="globalNavDrawer"/);
  assert.match(html, /id="globalNavBackdrop"/);
  assert.match(styles, /\.global-nav-drawer/);
});

test('Qur’an is the single reading destination and Hifz & Revision remains a separate future destination', () => {
  assert.match(html, /data-open-mode="reading"/);
  assert.doesNotMatch(html, /data-open-mode="tamreen"/);
  assert.match(html, /data-open-mode="hifz"/);
  assert.match(html, /<button[^>]*disabled[^>]*data-open-mode="hifz"/);
  assert.match(html, /Coming later/);
});

test('global navigation exposes existing libraries and labels unfinished destinations', () => {
  for (const action of ['home', 'quran', 'duas', 'ziyarats', 'collections', 'settings']) {
    assert.ok(html.includes('data-nav-action="' + action + '"'));
  }
  assert.match(html, /data-nav-action="duas"/);
  assert.match(html, /data-nav-action="ziyarats"/);
  assert.match(html, /id="dailyHadithCard"/);
  assert.match(html, /data-nav-action="collections"/);
  assert.match(html, /My Collections/);
  assert.match(html, /My Recordings[\s\S]*?Planned/);
});

test('Qur’an entry resumes reading or opens a Surah picker; practice is not a separate destination', () => {
  assert.match(navigation, /async function openLearningMode\(mode\)/);
  assert.match(navigation, /api\.resumeQuran\(\)/);
  assert.doesNotMatch(html, /tamreenPracticeBanner/);
  assert.doesNotMatch(navigation, /tamreen-mode/);
  assert.doesNotMatch(navigation, /action === 'tamreen'/);
});

test('Android safe-area height is reserved above the application and home content', () => {
  assert.match(theme, /--global-header-height:\s*calc\(58px \+ var\(--safe-top/);
  assert.match(theme, /--safe-top:\s*max\(env\(safe-area-inset-top, 0px\), 24px\)/);
  assert.match(theme, /--safe-bottom:\s*max\(env\(safe-area-inset-bottom, 0px\), 24px\)/);
  assert.match(theme, /height: calc\(100dvh - var\(--global-header-height, 58px\)\)/);
});

test('validation checks the new navigation script and packaged asset', () => {
  assert.match(workflow, /node --check static\/js\/global-navigation\.js/);
  assert.match(workflow, /test -f www\/static\/js\/global-navigation\.js/);
});

test('the reader uses the global navigation without a duplicate library switcher', () => {
  assert.doesNotMatch(theme, /reading-domain-nav|mobile-domain-nav|desktop-subnav/);
  assert.doesNotMatch(navigation, /reading-domain-nav|mobile-domain-nav/);
  assert.match(theme, /body\.reader-active \.reader \{ padding: 10px 26px 45vh; \}/);
  assert.match(theme, /\.collection-page, \.collection-reading \{ width: min\(100%, 1320px\); \}/);
});

test('desktop navigation is a single primary row with libraries and collections', () => {
  assert.match(html, /id="desktopPrimaryNav"/);
  assert.doesNotMatch(html, /id="desktopSubnav"/);
  assert.match(html, /data-nav-action="collections"/);
  assert.match(theme, /body \{ --global-header-height: 76px; \}/);
  assert.match(theme, /\.desktop-primary-nav/);
  assert.match(navigation, /\$\('#desktopPrimaryNav'\)\?\.addEventListener/);
});
test('navigation drawer and reader sidebar no longer repeat the application brand', () => {
  assert.doesNotMatch(html, /global-nav-brand/);
  assert.doesNotMatch(html, /brand-title.*Qur’an Memorizer/);
  assert.doesNotMatch(html, /Browse Qur’an/);
  assert.match(html, /global-nav-group-label">Libraries/);
  assert.doesNotMatch(html, /global-nav-group-label">Learning/);
});

test('drawer selection closes immediately and active state follows the current route', () => {
  assert.match(navigation, /action === 'collections'\) \{ closeNavigation\(\); setMode\('collections'\)/);
  assert.match(navigation, /setMode\('reading'\)/);
  assert.match(navigation, /else if \(!location\.hash\) setMode\('home'\)/);
});
test('settings Save closes the sheet and only its content region scrolls', () => {
  assert.match(appSourceForSettings(), /closeSettings\(\);\s*toast\(saved/);
  assert.match(html, /class="sheet-scroll-content"/);
  assert.match(styles, /\.sheet-scroll-content\s*\{[\s\S]*overflow-y:\s*auto/);
  assert.match(styles, /\.settings-sheet\s*\{[\s\S]*overflow:\s*hidden/);
});
function appSourceForSettings() {
  return readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
}

test('navigation selection clears every previous destination before marking the current one', () => {
  assert.match(navigation, /button\.classList\.remove\('active'\)/);
  assert.match(navigation, /button\.removeAttribute\('aria-current'\)/);
  assert.match(navigation, /const activeAction = normalized === 'reading' \? 'quran' : normalized/);
});


test('leaving My Collections restores the real Qur’an Surah and Ayah sidebar even when navigation replaces the hash', () => {
  const app = appSourceForSettings();
  assert.match(app, /async restoreSidebar\(\)[\s\S]*?buildSidebar\(\);[\s\S]*?renderAyaList\(state\.sura\);[\s\S]*?markCurrentSura\(\)/);
  assert.match(navigation, /await api\.restoreSidebar\?\.\(\)/);
  assert.match(navigation, /await api\?\.restoreSidebar\?\.\(\)/);
});


test('collection route takes precedence over the shared reader-active shell on startup', () => {
  assert.match(navigation, /if \(location\.hash === '#\/collections'\) initialMode = 'collections';[\s\S]*?else if \(body\.classList\.contains\('reader-active'\)\) initialMode = 'reading'/);
  assert.match(navigation, /const activeAction = normalized === 'reading' \? 'quran' : normalized/);
});

test('The mobile header shows one compact current-area badge without a redundant Reading Library subtitle', () => {
  assert.match(navigation, /headerTitle\.textContent = 'Qur’an'/);
  assert.match(navigation, /headerSub\.hidden = true/);
  assert.doesNotMatch(navigation, /Reading library/);
  assert.match(styles, /global-brand-copy small#mobHdrSura/);
  assert.match(styles, /border-radius:999px/);
});
