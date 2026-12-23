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
