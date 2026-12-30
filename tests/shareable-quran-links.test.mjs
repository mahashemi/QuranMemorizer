import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const app = await readFile(new URL('../static/js/app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const styles = await readFile(new URL('../static/css/styles.css', import.meta.url), 'utf8');
const workflow = await readFile(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');

test('shared Quran links accept canonical Surah/Ayah routes', () => {
  assert.ok(app.includes('function parseQuranHash(hash)'));
  assert.ok(app.includes('surah|sura'));
  assert.ok(app.includes('ayah|aya'));
});

test('initial deep link activates the reader and loads the requested ayah', () => {
  assert.match(app, /const initialRoute = parseQuranHash\(window\.location\.hash\)/);
  assert.match(app, /if \(initialRoute \|\| initialCollectionRoute\) activateReaderView\(\)/);
  assert.ok(app.includes('await loadSura(initialRoute.sura, { aya: initialRoute.aya, play: false })'));
  assert.ok(app.includes('scheduleSharedAyaFocus(initialRoute.aya)'));
});

test('shared ayah focus uses the same header-aware reader scrolling path', () => {
  assert.match(app, /function scheduleSharedAyaFocus\(aya\)[\s\S]*?requestAnimationFrame\(\(\) => \{\s*requestAnimationFrame\(\(\) => focusSharedAya\(aya\)\)/);
  assert.match(app, /function focusSharedAya\(aya\)[\s\S]*?scrollAyaCardIntoView\(card\)/);
  assert.match(app, /function scrollAyaCardIntoView\(card\)[\s\S]*?el\.reader\.scrollTo\(/);
  assert.match(app, /card\.setAttribute\('aria-current', 'location'\)/);
  const focusFunction = app.match(/function focusSharedAya\(aya\) \{[\s\S]*?\n\}/);
  assert.ok(focusFunction, 'shared Ayah focus helper should exist');
  assert.doesNotMatch(focusFunction[0], /scrollIntoView/);
});

test('GitHub Pages workflow publishes the app and its Quran data from main', () => {
  assert.match(workflow, /branches: \["main"\]/);
  assert.match(workflow, /npm run build/);
  assert.match(workflow, /path: www/);
  assert.match(workflow, /data\/duas\/\*\*/);
  assert.match(workflow, /data\/ziyarats\/\*\*/);
  assert.match(workflow, /www\/data\/duas\/manifest\.json/);
  assert.match(workflow, /www\/data\/ziyarats\/manifest\.json/);
  assert.match(workflow, /actions\/upload-pages-artifact@v3/);
  assert.match(workflow, /actions\/deploy-pages@v4/);
});

test('Quran data URL is resolved relative to the deployed app script', () => {
  assert.ok(app.includes("new URL('../../data/quran/chunked/manifest.json', APP_SCRIPT_URL)"));
  assert.ok(app.includes("new URL('../../data/quran/chunked/chapter_' + sura.number + '/manifest.json', APP_SCRIPT_URL)"));
  assert.ok(app.includes("new URL('../../data/quran/chunked/chapter_' + sura.number + '/' + chunk.file, APP_SCRIPT_URL)"));
  assert.ok(app.includes('async function ensureSuraLoaded(sura, aya, loadAll)'));
  assert.ok(app.includes('indexedDB.open(QURAN_CACHE_DB, 1)'));
  assert.ok(app.includes('await writeCachedChunk(key, records)'));
  assert.ok(app.includes('const chunks = loadAll'));
  assert.ok(app.includes('ensureSuraLoaded(s, chunk.end + 1, false)'));
  assert.ok(app.includes('ayas: new Array(Number(item.ayaCount))'));
});


test('reader renders only loaded Ayahs while retaining full Surah navigation counts', () => {
  assert.match(app, /for \(const v of s\.ayas\) \{\s*if \(!v\) continue;/);
  assert.match(app, /for \(let number = 1; number <= s\.ayaCount; number\+\+\)/);
  assert.match(app, /await ensureSuraLoaded\(surah, 1, true\)/);
});


test('reader lazily fetches adjacent chunks while scrolling and prefetches near boundaries', () => {
  assert.ok(app.includes('async function loadAdjacentReaderChunk()'));
  assert.ok(app.includes("el.reader.addEventListener('scroll', loadAdjacentReaderChunk, { passive: true })"));
  assert.ok(app.includes('ensureSuraLoaded(s, chunk.end + 1, false)'));
  assert.ok(app.includes('readerChunkLoadPending'));
});


test('same-Surah deep-link navigation renders a newly fetched Ayah chunk', () => {
  assert.ok(app.includes('if (suraChanged || !el.reader.querySelector('));
  assert.ok(app.includes("'.aya[data-aya=\"' + aya + '\"]'"));
});


test('Ayah picker is a number-only navigation index on desktop and mobile', () => {
  assert.match(app, /function renderAyaList\(num\)[\s\S]*?data-aya=.*?aria-label="Go to ' \+ unit \+ ' ' \+ number/);
  assert.doesNotMatch(app, /aya-btn-text|aya-btn-unloaded/);
  assert.match(app, /const btn = el\.ayaList\.querySelector\('\.aya-btn\[data-aya=/);
  assert.match(app, /btn\.classList\.add\('active'\)/);
  assert.match(styles, /Compact Ayah-number index: no text previews/);
  assert.match(styles, /\.aya-list\s*\{[^}]*display:\s*flex/);
  assert.match(styles, /flex-direction:\s*column/);
  assert.match(styles, /\.aya-btn\s*\{[^}]*width:\s*100%/);
  assert.doesNotMatch(styles, /aya-btn-text\s*\{\s*display:\s*block/);
});


test('recitation speed is a persistent global preference applied to every audio source', () => {
  assert.match(app, /playbackSpeed: 1/);
  assert.match(app, /typeof saved\.playbackSpeed === 'number'/);
  assert.match(app, /function applyPlaybackSpeed\(\)/);
  assert.match(app, /audio\.defaultPlaybackRate = speed/);
  assert.match(app, /audio\.playbackRate = speed/);
  assert.match(app, /function setAudioSource\(source\)[\s\S]*?audio\.src = source;[\s\S]*?applyPlaybackSpeed\(\)/);
  assert.match(app, /audio\.addEventListener\('loadedmetadata', \(\) => \{\s*applyPlaybackSpeed\(\)/);
  assert.match(app, /audio\.addEventListener\('play', \(\) => \{\s*applyPlaybackSpeed\(\)/);
  assert.match(app, /el\.playbackSpeed\.addEventListener\('input'/);
  assert.match(app, /el\.resetPlaybackSpeed\.addEventListener\('click'/);
  assert.match(html, /id="playbackSpeed" type="range" min="0\.5" max="1\.5" step="0\.05"/);
  assert.match(html, /id="playbackSpeedValue"/);
  assert.match(html, /id="resetPlaybackSpeed"/);
  assert.match(styles, /\.playback-speed-control/);
  assert.match(styles, /\.playback-speed-reset/);
});
