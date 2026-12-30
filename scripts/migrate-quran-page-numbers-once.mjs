import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// One-time data migration. Run from the repository root with:
// node scripts/migrate-quran-page-numbers-once.mjs
const allSurasPath = 'data/quran/all_suras.json';
const pagesPath = 'data/quran/al_quran_pages.json';
const chunkRoot = 'data/quran/chunked';
const allSuras = JSON.parse(readFileSync(allSurasPath, 'utf8'));
const pages = JSON.parse(readFileSync(pagesPath, 'utf8'));
const chapters = Object.entries(allSuras).map(([key, records]) => {
  const match = key.match(/سورة\\s+(\\d+)/);
  return { key, number: match ? Number(match[1]) : NaN, records };
}).sort((a, b) => a.number - b.number);

assert.equal(chapters.length, 114, 'Expected exactly 114 Surahs.');
assert.equal(pages.length, 604, 'Expected exactly 604 Qur’an pages.');
const ayahs = [];
for (const chapter of chapters) {
  assert.ok(Number.isInteger(chapter.number) && chapter.number >= 1 && chapter.number <= 114, 'Invalid Surah key: ' + chapter.key);
  assert.ok(Array.isArray(chapter.records) && chapter.records.length > 0, 'Missing Ayah records for Surah ' + chapter.number);
  chapter.records.forEach((record, index) => {
    assert.equal(Number(record.verse_number), index + 1, 'Non-contiguous Ayah numbering in Surah ' + chapter.number);
    ayahs.push({ chapter: chapter.number, verse: index + 1, record });
  });
}
assert.equal(ayahs.length, 6236, 'Expected exactly 6,236 canonical Ayahs.');
assert.equal(pages.reduce((sum, page) => sum + Number(page.verse_count || 0), 0), ayahs.length, 'Page verse counts must cover all Ayahs exactly.');

const pageByAyah = new Map();
let cursor = 0;
for (let index = 0; index < pages.length; index++) {
  const page = pages[index];
  assert.equal(page.id, index + 1, 'Page IDs must be sequential and one-based.');
  assert.ok(Number.isInteger(page.verse_count) && page.verse_count > 0, 'Invalid verse_count on page ' + page.id);
  const firstAyah = ayahs[cursor];
  assert.ok(firstAyah, 'Page ' + page.id + ' starts beyond the Quran.');
  assert.equal(firstAyah.chapter, page.chapter_id, 'Page ' + page.id + ' chapter_id does not match its first Ayah.');
  for (let offset = 0; offset < page.verse_count; offset++) {
    const ayah = ayahs[cursor + offset];
    assert.ok(ayah, 'Page ' + page.id + ' extends beyond the Quran.');
    const key = ayah.chapter + ':' + ayah.verse;
    assert.ok(!pageByAyah.has(key), 'Duplicate page assignment for ' + key);
    pageByAyah.set(key, page.id);
    ayah.record.page_num = page.id;
  }
  cursor += page.verse_count;
}
assert.equal(cursor, ayahs.length, 'Page mapping did not finish at the final Ayah.');
assert.equal(pageByAyah.size, 6236, 'Every Ayah must receive exactly one page number.');

// Validate every existing generated chunk against the canonical source before writing anything.
const changedChunks = [];
for (const chapter of chapters) {
  const chapterDir = join(chunkRoot, 'chapter_' + chapter.number);
  const files = readdirSync(chapterDir)
    .filter(name => /^ayat_\\d{3}_\\d{3}\\.json$/.test(name))
    .sort((a, b) => Number(a.match(/ayat_(\\d+)/)[1]) - Number(b.match(/ayat_(\\d+)/)[1]));
  assert.ok(files.length > 0, 'No chunk files found for Surah ' + chapter.number);
  const chunkRecords = [];
  for (const filename of files) {
    const records = JSON.parse(readFileSync(join(chapterDir, filename), 'utf8'));
    assert.ok(Array.isArray(records), 'Chunk is not an array: ' + filename);
    for (const record of records) {
      const verse = Number(record.verse_number);
      const source = chapter.records[verse - 1];
      assert.ok(source, 'Chunk contains an unknown Ayah: ' + chapter.number + ':' + verse);
      assert.deepEqual({ ...record, page_num: source.page_num }, source, 'Chunk differs from canonical Ayah ' + chapter.number + ':' + verse);
      record.page_num = source.page_num;
      chunkRecords.push(record);
    }
    changedChunks.push({ path: join(chapterDir, filename), records });
  }
  assert.deepEqual(chunkRecords, chapter.records, 'Chunk coverage/order differs from all_suras for Surah ' + chapter.number);
}
assert.equal(changedChunks.length, 671, 'Expected exactly 671 Ayah chunk files.');
assert.equal(changedChunks.reduce((sum, chunk) => sum + chunk.records.length, 0), 6236, 'Chunk files must cover all 6,236 Ayahs.');

for (const chunk of changedChunks) writeFileSync(chunk.path, JSON.stringify(chunk.records));
writeFileSync(allSurasPath, JSON.stringify(allSuras, null, 4) + '\\n');
console.log('Page metadata migration passed: 604 pages, 114 Surahs, 6,236 Ayahs, 671 chunk files.');
