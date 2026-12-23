import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const loaderSource = readFileSync(new URL('../static/js/collection-data.js', import.meta.url), 'utf8');

function createLoader(fetchImpl) {
  const window = {};
  vm.runInNewContext(loaderSource, {
    window,
    document: {
      currentScript: { src: 'https://example.test/QuranMemorizer/static/js/collection-data.js' },
      baseURI: 'https://example.test/QuranMemorizer/'
    },
    URL,
    fetch: fetchImpl
  });
  return window.QuranMemorizerData.fetchJson;
}

test('collection JSON paths resolve relative to the app data root', async () => {
  let requestedUrl;
  const fetchJson = createLoader(async (url, options) => {
    requestedUrl = String(url);
    assert.equal(options.cache, 'no-cache');
    return { ok: true, json: async () => ({ collection: 'duas', texts: [] }) };
  });
  const data = await fetchJson('data/duas/manifest.json');
  assert.equal(data.collection, 'duas');
  assert.equal(new URL(requestedUrl).pathname, '/QuranMemorizer/data/duas/manifest.json');
});

test('collection JSON loader reports HTTP failures clearly', async () => {
  const fetchJson = createLoader(async () => ({ ok: false, status: 404 }));
  await assert.rejects(fetchJson('data/ziyarats/manifest.json'), /HTTP 404/);
});

test('collection JSON loader reports malformed JSON clearly', async () => {
  const fetchJson = createLoader(async () => ({ ok: true, json: async () => { throw new SyntaxError('bad json'); } }));
  await assert.rejects(fetchJson('data/duas/manifest.json'), /not valid JSON/);
});

test('collection JSON loader reports network failures clearly', async () => {
  const fetchJson = createLoader(async () => { throw new Error('offline'); });
  await assert.rejects(fetchJson('data/duas/manifest.json'), /Could not reach/);
});

test('collection JSON loader rejects absolute and traversal paths before fetching', async () => {
  let called = false;
  const fetchJson = createLoader(async () => { called = true; throw new Error('should not fetch'); });
  await assert.rejects(fetchJson('/data/duas/manifest.json'), /relative data path/);
  await assert.rejects(fetchJson('data/../private.json'), /invalid segment/);
  assert.equal(called, false);
});


test('collection adapter loads and renders each library through the shared JSON loader', async () => {
  const adapterSource = readFileSync(new URL('../static/js/reading-collections.js', import.meta.url), 'utf8');

  async function runCollection(collection, kind, readingId, title) {
    const reader = { innerHTML: '' };
    const home = { setAttribute() {}, removeAttribute() {} };
    const topbar = { insertBefore() {}, querySelector() { return null; } };
    const calls = [];
    const body = {
      dataset: {},
      classList: { toggle() {}, add() {}, remove() {} }
    };
    const document = {
      body,
      title: '',
      currentScript: { src: 'https://example.test/QuranMemorizer/static/js/collection-data.js' },
      baseURI: 'https://example.test/QuranMemorizer/',
      querySelector(selector) {
        if (selector === '#reader') return reader;
        if (selector === '.topbar') return topbar;
        if (selector === '#homePage') return home;
        return null;
      },
      createElement() {
        return { className: '', setAttribute() {}, addEventListener() {}, querySelectorAll() { return []; } };
      },
      addEventListener() {}
    };
    const window = {
      addEventListener() {},
      QuranMemorizerReader: {
        ready: Promise.resolve(),
        isRecording: () => false,
        showCollectionCatalog(name, manifest) { calls.push(['catalog', name, manifest.texts.length]); },
        openCollection(name, id) { calls.push(['reading', name, id]); }
      }
    };
    const fetchImpl = async url => {
      const parsed = new URL(String(url));
      if (parsed.pathname.endsWith('/manifest.json') && !parsed.pathname.includes('/' + readingId + '/')) {
        return {
          ok: true,
          json: async () => ({
            version: 1,
            collection,
            texts: [{ id: readingId, title, manifest: readingId + '/manifest.json' }]
          })
        };
      }
      return {
        ok: true,
        json: async () => ({
          version: 1,
          id: readingId,
          kind,
          recordCount: 1,
          chunks: [{ start: 1, end: 1, file: 'segments_001_001.json' }]
        })
      };
    };
    const context = { window, document, URL, fetch: fetchImpl, location: { hash: '' }, history: {}, console };
    vm.runInNewContext(loaderSource, context);
    vm.runInNewContext(adapterSource, context);
    await window.QuranMemorizerCollections.openCatalog(collection);
    assert.match(reader.innerHTML, new RegExp(title));
    assert.deepEqual(calls[0], ['catalog', collection, 1]);
    await window.QuranMemorizerCollections.openText(collection, readingId);
    assert.deepEqual(calls[1], ['reading', collection, readingId]);
  }

  await runCollection('duas', 'dua', 'dua-test', 'Test Dua');
  await runCollection('ziyarats', 'ziyarat', 'ziyarat-test', 'Test Ziyarat');
});
