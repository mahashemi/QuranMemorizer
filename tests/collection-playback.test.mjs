import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
const collections = readFileSync(new URL('../static/js/my-collections.js', import.meta.url), 'utf8');
const android = readFileSync(new URL('../scripts/prepare-android.mjs', import.meta.url), 'utf8');
const artwork = readFileSync(new URL('../static/images/quran-player-artwork.svg', import.meta.url), 'utf8');
const css = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');

test('A saved collection opens as an ordered playlist rather than a single Surah', () => {
  assert.match(collections, /data-play-collection/);
  assert.match(collections, /data-play-saved/);
  assert.match(collections, /api\.openPlaylist\(\{id:c\.id,name:c\.name,items:c\.items,repeat:Boolean\(c\.repeat\),startIndex:/);
  assert.match(app, /openPlaylist: playlist => openQuranPlaylist\(playlist\)/);
  assert.match(app, /activePlaylist = \{\s*id: String\(playlist\.id/);
});

test('Collections can persist a repeat preference and pass it into playlist playback', () => {
  assert.match(collections, /repeat:Boolean\(c\.repeat\)/);
  assert.match(collections, /data-repeat-collection/);
  assert.match(collections, /repeat:Boolean\(c\.repeat\),startIndex:/);
  assert.match(app, /repeat: Boolean\(playlist\.repeat\)/);
  assert.match(app, /if \(activePlaylist\.repeat\)/);
});

test('Collection playback advances through Ayah ranges and across Surah boundaries', () => {
  assert.match(app, /async function advancePlaylist\(\)/);
  assert.match(app, /if \(item && state\.aya < item\.endAyah\)/);
  assert.match(app, /playPlaylistPosition\(activePlaylistIndex \+ 1, null, true\)/);
  assert.match(app, /await loadSura\(item\.surah, \{ aya: target, play: false, playlistNavigation: true, suppressRoute: activePlaylist\.presentation === 'collections' \}\)/);
  assert.match(app, /async function retreatPlaylist\(\)/);
  assert.match(app, /playPlaylistPosition\(activePlaylistIndex - 1, previous\.endAyah, true\)/);
});

test('Playlist transport is wired to the app player and Media Session actions', () => {
  assert.match(app, /if \(activePlaylist\) \{ advancePlaylist\(true\); return; \}/);
  assert.match(app, /if \(activePlaylist\) \{ retreatPlaylist\(\); return; \}/);
  assert.match(app, /setActionHandler\('nexttrack'/);
  assert.match(app, /setActionHandler\('previoustrack'/);
  assert.match(app, /setActionHandler\('play'/);
  assert.match(app, /setActionHandler\('pause'/);
});

test('Media metadata follows the active Ayah and selected reciter and includes artwork', () => {
  assert.match(app, /navigator\.mediaSession\.metadata = new MediaMetadata/);
  assert.match(app, /artist,/);
  assert.match(app, /album,/);
  assert.match(app, /sizes: '512x512'/);
  assert.match(app, /quran-player-artwork\.svg/);
  assert.match(artwork, /viewBox="0 0 512 512"/);
  assert.match(artwork, /#071f18/);
});

test('Generated Android service includes its own graphics imports for offline artwork', () => {
  const service = android.match(/const serviceSource = `([\s\S]*?)`;/);
  assert.ok(service, 'Android playback service template should exist');
  for (const type of ['Bitmap', 'Canvas', 'Color', 'Paint', 'Path', 'RectF']) {
    assert.ok(service[1].includes('import android.graphics.' + type + ';'), type + ' import should be in the service source');
  }
});

test('Android notification and lock-screen metadata expose the same collection artwork and controls', () => {
  assert.match(android, /updateMediaMetadata\(String title, String artist, boolean playing, String album\)/);
  assert.match(android, /putBitmap\(MediaMetadata\.METADATA_KEY_ART, getArtworkBitmap\(\)\)/);
  assert.match(android, /setLargeIcon\(getArtworkBitmap\(\)\)/);
  assert.match(android, /setSubText\(album\)/);
  assert.match(android, /ACTION_SKIP_TO_NEXT/);
  assert.match(android, /ACTION_SKIP_TO_PREVIOUS/);
});


test('collection playlists retain their presentation and do not switch to the Qur’an route', () => {
  assert.match(app, /presentation: playlist\.presentation === 'collections' \? 'collections' : 'reader'/);
  assert.match(app, /if \(activePlaylist\.presentation !== 'collections'\) activateReaderView\(\)/);
  assert.match(app, /!opts\.suppressRoute\) writeQuranHash/);
  assert.match(app, /activePlaylist\.onPosition\(\{ index, item: \{ \.\.\.item \}/);
});

test('Collection queue accepts canonical Dua and Ziyarat line references alongside Qur’an ranges', () => {
  assert.match(collections, /dua-line-range/);
  assert.match(collections, /ziyarat-line-range/);
  assert.match(collections, /readingId/);
  assert.match(app, /source\.type === 'dua-line-range' \|\| source\.type === 'ziyarat-line-range'/);
  assert.match(app, /resolveRecordingIdentity\(collection, source\.readingId, startLine\)/);
});

test('Mixed collection playback uses one audio element and never loads the Qur’an reader for a playlist item', () => {
  assert.match(app, /async function playCollectionPlaylistLine/);
  assert.match(app, /getUserRecording\(identity\)/);
  assert.match(app, /playTrack\(item\.surah, target\)/);
  assert.doesNotMatch(app, /await loadSura\(item\.surah/);
});

test('Saving a Dua or Ziyarat line keeps a canonical reference rather than copying content or audio', () => {
  assert.match(collections, /article\.dataset\.collection && article\.dataset\.readingId/);
  assert.match(collections, /type: collection === 'ziyarats' \? 'ziyarat-line-range' : 'dua-line-range'/);
  assert.match(collections, /startLine: Number\(start\)/);
  assert.match(app, /No personal recording is saved for this Dua\/Ziyarat line yet/);
});

test('Collection cards have default cover artwork and mixed-content labels in the drawer', () => {
  assert.match(collections, /my-collection-cover/);
  assert.match(collections, /Ziyarat.*Dua/);
  assert.match(css, /\.my-collection-cover/);
});
