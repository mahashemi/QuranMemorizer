import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchJson } from '../static/js/collection-data.js';

test('collection JSON paths resolve relative to the app data root', async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  globalThis.fetch = async (url, options) => {
    requestedUrl = String(url);
    assert.equal(options.cache, 'no-cache');
    return { ok: true, json: async () => ({ collection: 'duas', texts: [] }) };
  };
  try {
    const data = await fetchJson('duas/manifest.json');
    assert.equal(data.collection, 'duas');
    assert.match(new URL(requestedUrl).pathname, /\/data\/duas\/manifest\.json$/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('collection JSON loader reports HTTP failures clearly', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 404 });
  try {
    await assert.rejects(fetchJson('ziyarats/manifest.json'), /HTTP 404/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('collection JSON loader distinguishes invalid JSON from network failures', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => { throw new SyntaxError('bad json'); } });
  try {
    await assert.rejects(fetchJson('duas/manifest.json'), /not valid JSON/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('collection JSON loader rejects absolute and traversal paths before fetching', async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('should not fetch'); };
  try {
    await assert.rejects(fetchJson('/data/duas/manifest.json'), /relative data path/);
    await assert.rejects(fetchJson('../private.json'), /invalid segment/);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
