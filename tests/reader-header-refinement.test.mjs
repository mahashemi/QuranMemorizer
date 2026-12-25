import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
const collections = readFileSync(new URL('../static/js/reading-collections.js', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../static/css/sanctuary-theme.css', import.meta.url), 'utf8');

test('reciter selection is available in Settings, not duplicated in the reader topbar', () => {
  assert.doesNotMatch(html, /id="reciterSelect"/);
  assert.match(html, /id="mobileReciterSelect"/);
  assert.match(html, /<div class="sheet-section-title">Reciter<\/div>/);
  assert.doesNotMatch(app, /el\.reciterSelect|el\.reciterSub/);
});

test('the sidebar brand is a home link with a stable product subtitle', () => {
  assert.match(html, /<a class="brand" href="\.\/" aria-label="Quran Memorizer home">/);
  assert.match(html, /Qur’an Memorizer/);
  assert.match(html, /A Sanctuary for Recitation/);
  assert.doesNotMatch(collections, /title\.textContent = domainTitle/);
});

test('shared Quran, Dua, and Ziyarat headers use one selected-language title row', () => {
  assert.match(app, /function getReadingHeaderTitle\(reading\)/);
  assert.match(app, /const title = getReadingHeaderTitle\(s\)/);
  assert.match(app, /class="reader-heading-row"><h1>/);
  assert.match(app, /getReadingHeaderTitle\(s\)/);
  assert.doesNotMatch(app, /s\.number \+ '\. ' \+ esc\(title\)/);
  assert.doesNotMatch(app, /class="ar-name"/);
});

test('Surah offline download remains an accessible icon action with live status', () => {
  assert.match(app, /class="sura-download-btn" data-download-sura=/);
  assert.match(app, /aria-label="Download Surah audio for offline playback"/);
  assert.match(app, /data-download-status=/);
  assert.match(app, /downloadSurahAudio/);
});


test('Dua and Ziyarat download icons export every recitation line as UTF-8 text', () => {
  assert.match(app, /data-download-reading/);
  assert.match(app, /async function downloadCollectionText\(reading, button\)/);
  assert.match(app, /await ensureCollectionSectionLoaded\(reading, chunk\.start\)/);
  assert.match(app, /anchor\.download = reading\.id \+ '\.txt'/);
  assert.match(app, /data-reading-download-status/);
});

test('Sanctuary header ornamentation and compact mobile controls are responsive and accessible', () => {
  for (const selector of ['.reader-heading-row', '.sura-heading::after', '.mobile-header::after', '.sidebar-top::after', '.brand:focus-visible']) {
    assert.ok(theme.includes(selector), 'missing ' + selector);
  }
  assert.match(theme, /@media \(max-width: 900px\)/);
  assert.match(theme, /@media \(max-width: 380px\)/);
  assert.match(theme, /@media \(prefers-reduced-motion: reduce\)/);
});
