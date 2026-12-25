import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const routes = readFileSync(new URL('../static/js/reading-collections.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const dataLoader = readFileSync(new URL('../static/js/collection-data.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../static/css/sanctuary-theme.css', import.meta.url), 'utf8');

test('Dua and Ziyarat catalogues have stable, shareable routes', () => {
  assert.match(routes, /const catalog = hash\.match\(/);
  assert.match(routes, /if \(route\.catalog\) \{\s*await openCatalog\(route\.collection\)/);
  assert.ok(routes.includes("const next = rememberedCollectionRoute(domain) || '#/' + domain;"));
});
test('opening a catalogue does not overwrite its route with a Qur’an route', () => {
  const openCatalog = routes.slice(routes.indexOf('async function openCatalog'), routes.indexOf('async function openText'));
  assert.doesNotMatch(openCatalog, /history\.replaceState/);
  assert.doesNotMatch(openCatalog, /QuranMemorizerReader\.exitCollection\(\)/);
  assert.match(openCatalog, /showCatalog\(collection, manifest\)/);
});
test('Back-to-catalog and Back-to-home participate in browser history', () => {
  assert.ok(routes.includes("if (event.target.closest('[data-back-catalog]'))"));
  assert.ok(routes.includes("if (event.target.closest('[data-back-home]'))"));
  assert.match(routes, /classList\.remove\('reader-active', 'collection-active', 'collection-reading'\)/);
});
test('legacy section routes remain supported alongside line routes', () => {
  assert.ok(routes.includes('(section|line)'));
  assert.ok(routes.includes("legacy: match[3].toLowerCase() === 'section'"));
  assert.ok(routes.includes('route.legacy'));
});
test('asynchronous Back and mode transitions ignore stale route completions', () => {
  assert.ok(routes.includes('const token = ++requestToken;'));
  assert.ok(routes.includes('if (token !== requestToken) return;'));
  assert.ok(routes.includes('if (location.hash && !/^#\\\\/(?:surah|sura)'));
  assert.ok(routes.includes('if (token !== requestToken) return;'));
});
test('collection data loader is loaded before the navigation adapter', () => {
  const loaderTag = '<script src="static/js/collection-data.js" defer></script>';
  const adapterTag = '<script src="static/js/reading-collections.js" defer></script>';
  assert.ok(html.indexOf(loaderTag) >= 0);
  assert.ok(html.indexOf(adapterTag) > html.indexOf(loaderTag));
  assert.ok(routes.includes('window.QuranMemorizerData.fetchJson'));
  assert.ok(dataLoader.includes('root.QuranMemorizerData = Object.freeze({ fetchJson })'));
});
test('collection loader restricts requests to app-root data assets', () => {
  assert.ok(dataLoader.includes("new URL('../../', scriptUrl)"));
  assert.ok(dataLoader.includes("relativePath.startsWith('data/')"));
  assert.ok(dataLoader.includes("HTTP ' + response.status"));
});
test('library switching resumes the last Dua or Ziyarat reading and line', () => {
  assert.ok(routes.includes('LAST_COLLECTION_ROUTE_PREFIX'));
  assert.ok(routes.includes('function rememberCollectionRoute'));
  assert.ok(routes.includes('function rememberedCollectionRoute'));
  assert.ok(routes.includes('rememberCollectionRoute(collection, id, targetLine)'));
  assert.ok(app.includes("localStorage.setItem('quranPlayer.lastCollectionRoute.' + collection"));
});
test('landing-page search searches all libraries and opens results directly', () => {
  assert.ok(html.includes('id="homeGlobalSearch"'));
  assert.ok(html.includes('id="homeGlobalSearchResults"'));
  assert.ok(routes.includes('async function loadSearchCatalogs()'));
  assert.ok(routes.includes('window.QuranMemorizerReader.searchSurahs(query)'));
  assert.ok(routes.includes('data-global-search-result'));
  assert.ok(routes.includes('openSurah(searchResult.dataset.sura, 1)'));
  assert.ok(routes.includes('writeRoute(domain, searchResult.dataset.readingId, 1)'));
});
test('Qur’an category resumes its last Surah and Ayah', () => {
  assert.ok(app.includes('LAST_QURAN_POSITION_KEY'));
  assert.ok(app.includes('function readLastQuranPosition'));
  assert.ok(app.includes('async resumeQuran()'));
  assert.ok(app.includes('last ? last.aya : 1'));
});
test('rejected corner SVG ornament is removed', () => {
  for (const corner of ['tl', 'tr', 'bl', 'br']) assert.ok(!theme.includes('persian-corner-' + corner + '.svg'));
});
