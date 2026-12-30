import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const dataRoot = new URL('../data/quran/', import.meta.url);
const pages = JSON.parse(readFileSync(new URL('al_quran_pages.json', dataRoot), 'utf8'));
const allSuras = JSON.parse(readFileSync(new URL('all_suras.json', dataRoot), 'utf8'));
const chunkRoot = new URL('chunked/', dataRoot);
const chapters = Object.entries(allSuras).map(([key, records]) => ({
  number: Number((key.match(/سورة\\s+(\\d+)/) || [])[1]), records
})).sort((a, b) => a.number - b.number);

function flattenAyahs() {
  return chapters.flatMap(chapter => chapter.records.map(record => ({
    chapter: chapter.number,
    verse: Number(record.verse_number),
    record
  })));
}

test('all 6,236 canonical Ayahs map exactly once to the 604 sequential Quran pages', () => {
  assert.equal(chapters.length, 114);
  assert.equal(pages.length, 604);
  assert.deepEqual(pages.map(page => page.id), Array.from({ length: 604 }, (_, index) => index + 1));
  const ayahs = flattenAyahs();
  assert.equal(ayahs.length, 6236);
  assert.equal(pages.reduce((sum, page) => sum + page.verse_count, 0), 6236);
  let cursor = 0;
  for (const page of pages) {
    assert.ok(Number.isInteger(page.verse_count) && page.verse_count > 0);
    assert.equal(ayahs[cursor].chapter, page.chapter_id, 'page ' + page.id + ' starting Surah');
    for (let offset = 0; offset < page.verse_count; offset++) {
      const ayah = ayahs[cursor + offset];
      assert.equal(ayah.record.page_num, page.id, ayah.chapter + ':' + ayah.verse);
    }
    cursor += page.verse_count;
  }
  assert.equal(cursor, ayahs.length);
  assert.ok(ayahs.every(ayah => Number.isInteger(ayah.record.page_num) && ayah.record.page_num >= 1 && ayah.record.page_num <= 604));
});

test('all generated Ayah chunks preserve canonical content and page numbers', () => {
  let chunkFileCount = 0;
  let chunkAyahCount = 0;
  for (const chapter of chapters) {
    const chapterDir = new URL('chapter_' + chapter.number + '/', chunkRoot);
    const files = readdirSync(chapterDir)
      .filter(name => /^ayat_\\d{3}_\\d{3}\\.json$/.test(name))
      .sort((a, b) => Number(a.match(/ayat_(\\d+)/)[1]) - Number(b.match(/ayat_(\\d+)/)[1]));
    assert.ok(files.length > 0, 'missing chunks for Surah ' + chapter.number);
    const records = files.flatMap(filename => JSON.parse(readFileSync(join(chapterDir.pathname, filename), 'utf8')));
    assert.deepEqual(records, chapter.records, 'chunk/canonical mismatch for Surah ' + chapter.number);
    chunkFileCount += files.length;
    chunkAyahCount += records.length;
  }
  assert.equal(chunkFileCount, 671);
  assert.equal(chunkAyahCount, 6236);
});
