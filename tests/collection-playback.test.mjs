import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
const collections = readFileSync(new URL('../static/js/my-collections.js', import.meta.url), 'utf8');
const android = readFileSync(new URL('../scripts/prepare-android.mjs', import.meta.url), 'utf8');
const artwork = readFileSync(new URL('../static/images/quran-player-artwork.svg', import.meta.url), 'utf8');
const css = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');

test('A saved collection opens as an ordered playlist', () => {
  assert.match(collections, /data-play-collection/);
  assert.match(collections, /data-play-saved/);
  assert.match(collections, /api\.openPlaylist\(\{id:c\.id,name:c\.name,items:c\.items,repeat:Boolean\(c\.repeat\),startIndex:/);
  assert.match(app, /openPlaylist: async playlist =>/);
  assert.match(app, /return await openQuranPlaylist\(playlist\)/);
  assert.match(app, /activePlaylist = \{/);
});

test('Collections persist repeat preference and pass it to playback', () => {
  assert.match(collections, /repeat:Boolean\(c\.repeat\)/);
  assert.match(collections, /data-repeat-collection/);
  assert.match(app, /repeat: Boolean\(playlist\.repeat\)/);
  assert.match(app, /if \(activePlaylist\.repeat\)/);
});

test('Collection playback advances through Ayah and line ranges without changing the visible reader', () => {
  assert.match(app, /async function advancePlaylist\(\)/);
  assert.match(app, /const current = isQuran \? state\.aya : activePlaylistLine/);
  assert.match(app, /if \(current < end\)/);
  assert.match(app, /playPlaylistPosition\(activePlaylistIndex \+ 1, null, true\)/);
  assert.doesNotMatch(app, /await loadSura\(item\.surah/);
  assert.match(app, /async function retreatPlaylist\(\)/);
  assert.match(app, /previous\.endLine \|\| previous\.endAyah/);
});

test('The shared player and Media Session control collection playback', () => {
  assert.match(app, /if \(activePlaylist\) \{ advancePlaylist\(true\); return; \}/);
  assert.match(app, /if \(activePlaylist\) \{ retreatPlaylist\(\); return; \}/);
  assert.match(app, /setActionHandler\('nexttrack'/);
  assert.match(app, /setActionHandler\('previoustrack'/);
  assert.match(app, /setActionHandler\('play'/);
  assert.match(app, /setActionHandler\('pause'/);
});

test('Media metadata follows the active playlist item and includes artwork', () => {
  assert.match(app, /navigator\.mediaSession\.metadata = new MediaMetadata/);
  assert.match(app, /playlistLineItem/);
  assert.match(app, /artist,/);
  assert.match(app, /album,/);
  assert.match(app, /sizes: '512x512'/);
  assert.match(app, /quran-player-artwork\.svg/);
  assert.match(artwork, /viewBox="0 0 512 512"/);
});

test('Generated Android playback service includes graphics imports for offline artwork', () => {
  const service = android.match(/const serviceSource = `([\s\S]*?)`;/);
  assert.ok(service, 'Android playback service template should exist');
  for (const type of ['Bitmap', 'Canvas', 'Color', 'Paint', 'Path', 'RectF']) {
    assert.ok(service[1].includes('import android.graphics.' + type + ';'), type + ' import should be in the service source');
  }
});

test('Android notification and lock-screen metadata expose artwork and transport controls', () => {
  assert.match(android, /updateMediaMetadata\(String title, String artist, boolean playing, String album\)/);
  assert.match(android, /putBitmap\(MediaMetadata\.METADATA_KEY_ART, getArtworkBitmap\(\)\)/);
  assert.match(android, /setLargeIcon\(getArtworkBitmap\(\)\)/);
  assert.match(android, /setSubText\(album\)/);
  assert.match(android, /ACTION_SKIP_TO_NEXT/);
  assert.match(android, /ACTION_SKIP_TO_PREVIOUS/);
});

test('Mixed collection queue validates canonical Dua and Ziyarat line references', () => {
  assert.match(collections, /dua-line-range/);
  assert.match(collections, /ziyarat-line-range/);
  assert.match(app, /source\.type === 'dua-line-range' \|\| source\.type === 'ziyarat-line-range'/);
  assert.match(app, /resolveRecordingIdentity\(collection, source\.readingId, startLine\)/);
});

test('Dua and Ziyarat adapters use saved recordings without copying text or audio into collections', () => {
  assert.match(app, /async function playCollectionPlaylistLine/);
  assert.match(app, /getUserRecording\(identity\)/);
  assert.match(app, /No personal recording is saved for this Dua\/Ziyarat line yet/);
  assert.match(collections, /type: collection === 'ziyarats' \? 'ziyarat-line-range' : 'dua-line-range'/);
  assert.match(collections, /startLine: Number\(start\)/);
});

test('Collection cards show default cover artwork and mixed-content drawer labels', () => {
  assert.match(collections, /my-collection-cover/);
  assert.match(collections, /Ziyarat.*Dua/);
  assert.match(css, /\.my-collection-cover/);
  assert.match(artwork, /#071f18/);
});

test('Collection Play actions start playback immediately and report startup failures safely', () => {
  assert.match(app, /playPlaylistPosition\(startIndex,[^;]+, true\)/);
  assert.match(app, /Collection playback could not be started/);
  assert.match(app, /Could not start this collection/);
  assert.match(collections, /const started=await api\.openPlaylist/);
  assert.match(collections, /Collection playback failed/);
  assert.match(collections, /Saved passage playback failed/);
});

test('Collection Qur’an items use the explicit Qur’an playback adapter, not stale Dua/Ziyarat reader state', () => {
  assert.match(app, /async function playTrack\(sura, aya, options\)/);
  assert.match(app, /const forceQuran = Boolean\(options && options\.forceQuran\)/);
  assert.match(app, /playTrack\(item\.surah, target, \{ forceQuran: true \}\)/);
  assert.match(app, /Could not play this Qur’an passage/);
});

test('Collection playback contains asynchronous failures and stops cleanly instead of leaking rejected promises', () => {
  assert.match(app, /advancePlaylist\(\)\.catch\(error =>/);
  assert.match(app, /Collection playback stopped because the next passage could not be started/);
  assert.match(app, /if \(!started\) return false/);
});

test('Collection playback owns an explicit session while keeping the shared bottom player active', () => {
  assert.match(app, /collection-playback-active/);
  assert.match(app, /my-collections-active/);
  assert.match(app, /if \(!ready\) \{[\s\S]*?activePlaylist\.name \+ ' · audio unavailable'/);
  assert.match(app, /function closeQuranPlaylist\(\)[\s\S]*?classList\.remove\('collection-playback-active'\)/);
  assert.match(styles, /body\.collection-playback-active \.player[\s\S]*?pointer-events:auto/);
});

test('A missing personal Dua/Ziyarat recording does not destroy the collection playback session', () => {
  assert.match(app, /No personal recording is saved for this Dua\/Ziyarat line yet\. The collection is still open/);
  assert.doesNotMatch(app, /if \(!ready\) \{ closeQuranPlaylist\(\); return false; \}/);
});
