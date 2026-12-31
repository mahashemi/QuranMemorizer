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

test('the three learning modes are represented distinctly on the homepage', () => {
  assert.match(html, /data-open-mode="reading"/);
  assert.match(html, /data-open-mode="tamreen"/);
  assert.match(html, /data-open-mode="hifz"/);
  assert.match(html, /<button[^>]*disabled[^>]*data-open-mode="hifz"/);
  assert.match(html, /Coming later/);
});

test('global navigation exposes existing libraries and labels unfinished destinations', () => {
  for (const action of ['home', 'quran', 'tamreen', 'duas', 'ziyarats', 'hadith', 'settings']) {
    assert.ok(html.includes('data-nav-action="' + action + '"'));
  }
  assert.match(html, /data-nav-action="duas"/);
  assert.match(html, /data-nav-action="ziyarats"/);
  assert.match(html, /data-nav-action="hadith"/);
  assert.match(html, /id="dailyHadithCard"/);
  assert.match(html, /Favourites[\s\S]*?Planned/);
  assert.match(html, /My Recordings[\s\S]*?Planned/);
});

test('Tamreen entry resumes Qur’an or opens a Surah picker without a redundant guidance banner', () => {
  assert.match(navigation, /async function openLearningMode\(mode\)/);
  assert.match(navigation, /api\.resumeQuran\(\)/);
  assert.match(navigation, /Choose a Surah to practise/);
  assert.doesNotMatch(html, /tamreenPracticeBanner/);
  assert.match(navigation, /body\.classList\.toggle\('tamreen-mode'/);
});

test('Android safe-area height is reserved above the application and home content', () => {
  assert.match(theme, /--global-header-height:\s*calc\(58px \+ var\(--safe-top/);
  assert.match(theme, /height:calc\(100dvh - var\(--global-header-height, 58px\)\)/);
});

test('validation checks the new navigation script and packaged asset', () => {
  assert.match(workflow, /node --check static\/js\/global-navigation\.js/);
  assert.match(workflow, /test -f www\/static\/js\/global-navigation\.js/);
});
