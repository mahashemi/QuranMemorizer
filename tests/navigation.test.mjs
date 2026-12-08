import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const routes = readFileSync(new URL('../static/js/reading-collections.js', import.meta.url), 'utf8');

test('Dua and Ziyarat catalogues have stable, shareable routes', () => {
  assert.match(routes, /const catalog = hash\.match\(\/\^#\\\/\(duas\|ziyarats\)/);
  assert.match(routes, /if \(route\.catalog\) \{\s*await openCatalog\(route\.collection\)/);
  assert.match(routes, /const next = '#\/' \+ button\.dataset\.domain;[\s\S]*?location\.hash = next/);
  assert.match(routes, /const next = '#\/' \+ homeButton\.dataset\.openDomain;[\s\S]*?location\.hash = next/);
});

test('opening a catalogue does not overwrite its route with a Qur’an route', () => {
  const openCatalog = routes.slice(routes.indexOf('async function openCatalog'), routes.indexOf('async function openText'));
  assert.doesNotMatch(openCatalog, /history\.replaceState/);
  assert.doesNotMatch(openCatalog, /QuranMemorizerReader\.exitCollection\(\)/);
  assert.match(openCatalog, /showCatalog\(collection, manifest\)/);
});

test('Back-to-catalog and Back-to-home participate in browser history', () => {
  assert.match(routes, /if \(event\.target\.closest\('\[data-back-catalog\]'\)\) \{\s*const next = '#\/' \+ \(activeCollection \|\| 'duas'\);[\s\S]*?location\.hash = next/);
  assert.match(routes, /if \(event\.target\.closest\('\[data-back-home\]'\)\) \{\s*if \(location\.hash\) location\.hash = ''/);
  assert.match(routes, /if \(!location\.hash\) \{[\s\S]*?classList\.remove\('reader-active', 'collection-active', 'collection-reading'\)/);
});

test('legacy section routes remain supported alongside line routes', () => {
  assert.ok(routes.includes('(section|line)'));
  assert.match(routes, /legacy: match\[3\]\.toLowerCase\(\) === 'section'/);
  assert.match(routes, /route\.legacy/);
});

test('asynchronous Back and mode transitions ignore stale route completions', () => {
  assert.match(routes, /const token = \+\+requestToken;[\s\S]*?await window\.QuranMemorizerReader\.exitCollection\(\);[\s\S]*?token !== requestToken \|\| location\.hash/);
  assert.match(routes, /const token = \+\+requestToken;\s*await window\.QuranMemorizerReader\.exitCollection\(\);\s*if \(token !== requestToken\) return;/);
});
