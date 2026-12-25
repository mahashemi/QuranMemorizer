import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildRecitationLines } from '../scripts/build-readings.mjs';

const readJson = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const cases = [
  { collection: 'duas', id: 'dua-alqama', kind: 'dua', sourceUrl: 'https://www.duas.org/alqama.htm', minimumSourceRecords: 191, expectedSourceRecords: 191 },
  { collection: 'duas', id: 'dua-nudba', kind: 'dua', sourceUrl: 'https://thaqalayn.com/duas/dua-nudba', minimumSourceRecords: 222, expectedSourceRecords: 222, expectedLineCount: 222, preserveSourceGroups: true },
  { collection: 'duas', id: 'dua-tawassul', kind: 'dua', sourceUrl: 'https://www.duas.org/tawassul.htm', minimumSourceRecords: 150, expectedSourceRecords: 169 },
  { collection: 'duas', id: 'hadith-al-kisa', kind: 'dua', sourceUrl: 'https://www.duas.org/hadis-e-kisa.html', minimumSourceRecords: 80, expectedSourceRecords: 114 },
  { collection: 'ziyarats', id: 'ziyarat-alqama', kind: 'ziyarat', sourceUrl: 'https://thaqalayn.net/duas/ziyarat-ashura', editorialReference: 'https://www.duas.org/ziyarat-imam-hussain-ashura.html', minimumSourceRecords: 74, expectedSourceRecords: 74, expectedLineCount: 74, preserveSourceGroups: true }
];

for (const item of cases) {
  test(item.id + ' is registered and its offline chunks are complete', () => {
    const catalogue = readJson('data/' + item.collection + '/manifest.json');
    const entry = catalogue.texts.find(x => x.id === item.id);
    assert.ok(entry, item.id + ' must be discoverable in ' + item.collection);
    assert.equal(entry.sourceStatus, 'imported-review-required');
    assert.ok(entry.source?.url, 'source attribution URL is required');
    if (item.sourceUrl) assert.equal(entry.source.url, item.sourceUrl);
    if (item.editorialReference) assert.equal(entry.source.editorialReference, item.editorialReference);

    const manifest = readJson('data/' + item.collection + '/' + item.id + '/manifest.json');
    assert.equal(manifest.id, item.id);
    assert.equal(manifest.kind, item.kind);
    const source = readJson('data/' + item.collection + '/source/' + item.id + '.json');
    assert.ok(source.records.length >= item.minimumSourceRecords, 'canonical source phrase count is below the expected minimum');
    if (item.expectedSourceRecords) assert.equal(source.records.length, item.expectedSourceRecords, 'reviewed source record count changed; inspect the source before updating the expectation');
    assert.ok(source.records.every(record => record.arabic_text && record.transliteration && record.english_text), 'every source phrase must have aligned Arabic, transliteration and English');
    if (item.id === 'hadith-al-kisa') {
      assert.match(source.records[0].transliteration, /^[a-z]/, 'Kisa transliteration must not contain the English meaning');
      assert.match(source.records[0].english_text, /^[A-Z]/, 'Kisa English meaning must not contain transliteration');
    }
    const phraseAligned = source.records.every(record => record.preserve_source_line_breaks === true);
    if (item.preserveSourceGroups) assert.equal(source.source?.provider, 'Thaqalayn public pages');
    else assert.ok(phraseAligned, 'Duas.org phrase rows must preserve their source boundaries');
    if (phraseAligned || item.preserveSourceGroups) assert.equal(manifest.recordCount, source.records.length);
    else assert.ok(manifest.recordCount >= source.records.length);
    if (item.expectedLineCount) assert.equal(manifest.recordCount, item.expectedLineCount);
    const importedPhraseRows = source.records.every(record => record.preserve_source_line_breaks === true);
    if (importedPhraseRows) {
      assert.ok(manifest.recordCount >= item.minimumSourceRecords, item.id + ' should preserve the Duas.org phrase-level line count');
      assert.ok(source.records.every(record => record.transliteration && record.english_text), 'each Arabic source phrase must retain its matching transliteration and English meaning');
    }

    const records = manifest.chunks.flatMap(chunk => {
      const chunkRecords = readJson('data/' + item.collection + '/' + item.id + '/' + chunk.file);
      assert.equal(chunkRecords.length, chunk.end - chunk.start + 1);
      return chunkRecords;
    });
    assert.equal(records.length, manifest.recordCount);
    assert.ok(records.every(record => record.arabic_text && /[\u0600-\u06FF]/u.test(record.arabic_text)));
    assert.ok(records.every(record => record.recitation_segment?.id), 'every line needs a stable recording identity');
    assert.ok(records.every(record => record.translation_group_id), 'every line must retain source phrase-group identity');
    assert.ok(records.some(record => record.english_text), 'English translation must be available');
  });
}

test('Hadith al-Kisa is an intentional Dua-library exception, not a separate library', () => {
  const duas = readJson('data/duas/manifest.json');
  assert.ok(duas.texts.some(x => x.id === 'hadith-al-kisa'));
  assert.ok(!duas.texts.some(x => x.id === 'hadith'));
});

test('Dua Alqama (Safwan) and Ziyarat Alqama retain separate source identities', () => {
  const duas = readJson('data/duas/manifest.json');
  const ziyarats = readJson('data/ziyarats/manifest.json');
  const duaAlqama = duas.texts.find(x => x.id === 'dua-alqama');
  const ziyaratAlqama = ziyarats.texts.find(x => x.id === 'ziyarat-alqama');
  assert.ok(duaAlqama && /Safwan/.test(duaAlqama.title));
  assert.ok(ziyaratAlqama && /Alqama/.test(ziyaratAlqama.title));
  assert.equal(duaAlqama.source.url, 'https://www.duas.org/alqama.htm');
  assert.equal(ziyaratAlqama.source.editorialReference, 'https://www.duas.org/ziyarat-imam-hussain-ashura.html');
  const source = readJson('data/duas/source/dua-alqama.json');
  const manifest = readJson('data/duas/dua-alqama/manifest.json');
  assert.equal(source.records.length, 191);
  assert.equal(manifest.recordCount, 191);
  assert.equal(source.records[0].source_pair_start, 1);
  assert.equal(source.records.at(-1).source_pair_end, 191);
});


test('offline recitation chunks exactly match the shared line-generation pipeline', () => {
  for (const item of cases) {
    const source = readJson('data/' + item.collection + '/source/' + item.id + '.json');
    const manifest = readJson('data/' + item.collection + '/' + item.id + '/manifest.json');
    const expected = JSON.parse(JSON.stringify(buildRecitationLines(source.records, { preserveSourceGroups: item.preserveSourceGroups === true })));
    const actual = manifest.chunks.flatMap(chunk =>
      readJson('data/' + item.collection + '/' + item.id + '/' + chunk.file)
    );
    assert.deepEqual(actual, expected, item.id + ' generated chunks diverge from the shared builder');
  }
});


test('source-defined Arabic phrase boundaries are not re-split by the recitation builder', () => {
  const phrase = 'اَللَّهُمَّ إِنِّي أَسْأَلُكَ وَأَتَوَجَّهُ إِلَيْكَ';
  const lines = buildRecitationLines([{
    id: 'source-phrase-001',
    sequence: 1,
    arabic_text: phrase,
    transliteration: 'allahumma inni as aluka wa atawajjahu ilayka',
    english_text: 'O Allah, I beseech You and turn towards You.',
    preserve_source_line_breaks: true
  }]);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].arabic_text, phrase);
  assert.equal(lines[0].translation_group_line_count, 1);
});


test('Thaqalayn and Duas.org readings retain the most granular source-defined groups', () => {
  for (const collection of ['duas', 'ziyarats']) {
    const catalogue = readJson('data/' + collection + '/manifest.json');
    for (const entry of catalogue.texts.filter(item => /^(Thaqalayn public pages|Duas\.org)/u.test(item.source?.provider || item.source?.label || ''))) {
      assert.equal(entry.recitationLineCount, entry.sourceRecordCount, entry.id + ' must preserve the selected Thaqalayn source groups');
    }
  }
});
