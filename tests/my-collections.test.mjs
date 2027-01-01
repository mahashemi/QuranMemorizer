import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const moduleSource = readFileSync(new URL('../static/js/my-collections.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const navigation = readFileSync(new URL('../static/js/global-navigation.js', import.meta.url), 'utf8');

test('My Collections uses a versioned local store and stable Ayah-range references', () => {
  assert.match(moduleSource, /quranMemorizer\.myCollections\.v1/);
  assert.match(moduleSource, /quran-ayah-range/);
  assert.match(moduleSource, /startAyah/);
  assert.match(moduleSource, /endAyah/);
  assert.match(moduleSource, /localStorage/);
});
test('Collections supports independent named groups and multi-collection membership', () => {
  assert.match(moduleSource, /data\.collections\.push/);
  assert.match(moduleSource, /selected\.includes\(c\.id\)/);
  assert.match(moduleSource, /data-rename-collection/);
  assert.match(moduleSource, /data-delete-collection/);
});
test('Reader offers one collection control and defaults new saves to Favourites', () => {
  assert.doesNotMatch(moduleSource, /data-favourite-ayah/);
  assert.match(moduleSource, /data-add-to-collection/);
  assert.match(moduleSource, /selected\.add\('favourites'\)/);
  assert.match(moduleSource, /my-collections-trigger/);
});
test('My Collections is reachable from global navigation and loaded by the app', () => {
  assert.match(html, /static\/js\/my-collections\.js/);
  assert.match(html, /data-nav-action="collections"/);
  assert.match(navigation, /action === 'collections'/);
  assert.doesNotMatch(html, /data-nav-action="tamreen"/);
  assert.match(html, /data-nav-action="quran"/);
});
test('All primary content surfaces preserve vertical touch scrolling', () => {
  const block=styles.slice(styles.lastIndexOf('/* Cross-platform vertical scrolling contract'));
  for(const selector of ['.home-page','.reader','.scroll','.global-nav-drawer','.settings-sheet']) assert.ok(block.includes(selector));
  assert.match(block,/touch-action:\s*pan-y/);
  assert.match(block,/overflow-y:\s*auto/);
});

test('Reader decoration cannot retrigger its own observer indefinitely', () => {
  assert.doesNotMatch(moduleSource, /tools\.innerHTML\s*!==\s*markup/);
  assert.match(moduleSource, /new MutationObserver\(decorateReader\)\.observe\(reader,\{childList:true\}\)/);
  assert.doesNotMatch(moduleSource, /dataset\.favouriteAyah/);
});

test('Add to collection is an icon-only control with an accessible name', () => {
  assert.match(moduleSource, /add\.innerHTML='<svg/);
  assert.doesNotMatch(moduleSource, /<span>Add to collection<\/span>/);
  assert.match(moduleSource, /add\.setAttribute\('aria-label',label\)/);
});

test('each saved passage has an individual Play control that queues only that passage', () => {
  assert.match(moduleSource, /data-play-saved-one/);
  assert.match(moduleSource, /items:\[item\],repeat:false,startIndex:0/);
  assert.match(moduleSource, /aria-label="Play only this saved passage"/);
});

test('Collections route replaces the Qur’an sidebar with collection and saved-passage navigation', () => {
  assert.match(moduleSource, /function renderCollectionsSidebar\(\)/);
  assert.match(moduleSource, /data-sidebar-collection/);
  assert.match(moduleSource, /data-sidebar-item/);
  assert.match(moduleSource, /my-collections-sidebar/);
  assert.match(moduleSource, /restoreQuranSidebar/);
});


test('leaving Collections restores the reader sidebar content, not only its styling', () => {
  assert.match(moduleSource, /function restoreQuranSidebar\(\)[\s\S]*?api\.restoreSidebar\(\)/);
  assert.match(moduleSource, /restoreQuranSidebar\(\);/);
});


test('collection sidebar search supplies the reader search contract', () => {
  assert.match(moduleSource, /data-search="'\+esc\(c\.name\.toLowerCase\(\)\)/);
  assert.match(moduleSource, /search\.oninput=\(\)=>/);
});


test('collections route handler leaves Dua and Ziyarat sidebar ownership to the shared reader', () => {
  assert.ok(moduleSource.includes('if (/^#\\/(?:dua|duas|ziyarat|ziyarats)(?:\\/|$)/i.test'));
  assert.match(moduleSource, /restoreQuranSidebar\(\);/);
});


test('collection playback stays on the cards and marks the passage currently playing', () => {
  assert.match(moduleSource, /presentation:'collections',onPosition:position=>renderPage\(position\.finished\?null:position\.index,position\.finished\?null:c\.id\)/);
  assert.match(moduleSource, /data-playlist-index=/);
  assert.match(moduleSource, /class="'\+\(c\.id===playbackCollectionId&&index===playbackIndex\?'is-playing':''\)\+'/);
});

test('Collections preserve typed Dua and Ziyarat references and display the current library header', () => {
  assert.match(moduleSource, /dua-line-range/);
  assert.match(moduleSource, /ziyarat-line-range/);
  assert.match(moduleSource, /data-collection/);
  assert.match(moduleSource, /article\.dataset\.readingId/);
  assert.match(moduleSource, /mobileTitle\.textContent='My Collections'/);
  assert.match(moduleSource, /my-collection-cover/);
});

test('Leaving collections or a library clears its active playlist before changing destinations', () => {
  assert.match(navigation, /api\?\.closePlaylist\?\.\(\)/);
  assert.match(navigation, /reader\(\)\?\.closePlaylist\?\.\(\)/);
  assert.match(navigation, /api\.getState\(\)\?\.collection/);
});

test('The collection save action is delegated for Qur’an, Dua and Ziyarat reading cards', () => {
  assert.match(moduleSource, /add\.closest\('\.aya\[data-aya\]'\)/);
  assert.match(moduleSource, /article\.dataset\.collection&&article\.dataset\.readingId/);
  assert.match(moduleSource, /savedInAny=data\.collections\.some\(c=>c\.items\.some\(x=>isReadingLine/);
});

test('Back to Home leaves the collection shell instead of only clearing its hash', () => {
  assert.match(moduleSource, /const homeNav=document\.querySelector\('\[data-nav-action="home"\]'\)/);
  assert.match(moduleSource, /if \(!location\.hash && document\.body\.classList\.contains\('my-collections-active'\)\)/);
});

test('Refreshing the collections route renders the collection page immediately', () => {
  assert.match(moduleSource, /if\(location\.hash==='#\/collections'\)renderPage\(\)/);
});

test('My Collections extends rather than replaces the shared Dua and Ziyarat catalogue API', () => {
  assert.match(moduleSource, /\.\.\.window\.QuranMemorizerCollections/);
  assert.match(moduleSource, /open:openPage/);
  assert.match(navigation, /collections\.openLibrary\(domain\)/);
});

test('Collections owns the active drawer selection and scopes the sidebar to the selected saved list', () => {
  assert.match(moduleSource, /function syncCollectionsNavigation\(\)/);
  assert.match(moduleSource, /button\.dataset\.navAction==='collections'/);
  assert.match(moduleSource, /if\(playbackCollectionId&&data\.collections\.some/);
  assert.match(moduleSource, /items\.innerHTML=selected&&selected\.items\.length\?/);
  assert.match(moduleSource, /data-sidebar-item/);
});
test('The mobile header identifies Collections, Duas and Ziyarats as distinct destinations', () => {
  assert.match(navigation, /headerTitle\.textContent = 'My Collections'/);
  assert.match(navigation, /headerTitle\.textContent = 'Dua'/);
  assert.match(navigation, /headerTitle\.textContent = 'Ziyarat'/);
  assert.match(navigation, /headerSub\.hidden = true/);
  assert.match(navigation, /body\.dataset\.navigationMode = normalized/);
});

test('A direct Collections route waits for the shared reader to finish initializing before replacing its sidebar', () => {
  assert.match(moduleSource, /Promise\.resolve\(window\.QuranMemorizerReader\?\.ready\)/);
  assert.match(moduleSource, /if\(location\.hash==='#\/collections'\)renderPage\(\)/);
});

test('The drawer never hard-codes Qur’an as active; only the selected navigation action is highlighted', () => {
  assert.doesNotMatch(styles, /\.global-nav-list \[data-nav-action="quran"\] \{/);
  assert.match(styles, /\.global-nav-list button\.active/);
});

test('The Collections route prevents a delayed Qur’an sidebar render from replacing saved passages', () => {
  const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /function renderAyaList\(num\)[\s\S]*?if \(window\.location\.hash === '#\/collections'\) return/);
});

test('Collection sidebar rows use structured labels, content types and compact range metadata', () => {
  assert.match(moduleSource, /collection-sidebar-item-icon/);
  assert.match(moduleSource, /collection-sidebar-item-copy/);
  assert.match(moduleSource, /aria-label="Go to /);
  assert.match(styles, /\.collection-sidebar-item-icon/);
  assert.match(styles, /\.collection-sidebar-count/);
});

test('Saved collection passage tiles use compact Q/D/Z monograms and canonical references', () => {
  assert.match(moduleSource, /const symbol=isQuran\?'Q':x\.collection==='ziyarats'\?'Z':'D'/);
  assert.match(moduleSource, /Surah '\+x\.surah\+'\:'\+x\.startAyah/);
  assert.match(moduleSource, /collection-sidebar-item-'\+\(isQuran/);
  assert.match(styles, /\.collection-sidebar-item-quran/);
  assert.match(styles, /\.my-collections-sidebar \.collection-sidebar-item-icon/);
  assert.match(styles, /@media\(max-width:900px\)[\s\S]*?\.my-collections-sidebar \.collection-sidebar-item/);
});
