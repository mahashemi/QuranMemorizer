import assert from 'node:assert/strict';
import test from 'node:test';
import {
  collectionKind,
  createReadingHash,
  parseReadingHash,
  validateCollectionManifest,
  validateReadingManifest
} from '../scripts/content-catalog.mjs';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildReadingCollection, buildRecitationLines, splitArabicRecitationLines } from '../scripts/build-readings.mjs';


test('phrase-level Arabic segmentation preserves every token and keeps translations grouped', () => {
  const arabic = 'بِسْمِ اللهِ الرَّحْمنِ الرَّحيمِ وَالْحَمْدُ للهِ رَبِّ الْعالَمينَ وَصَلَّى اللهُ عَلى مُحَمَّدٍ وَآلِهِ وَسَلَّمَ تَسْليماً';
  const lines = splitArabicRecitationLines(arabic);
  assert.ok(lines.length > 1);
  assert.deepEqual(lines.join(' ').split(/\s+/u), arabic.split(/\s+/u));
  assert.ok(lines.every(line => line.split(/\s+/u).length >= 2));
  const source = [{
    id: 'passage-001', sequence: 1, arabic_text: arabic,
    transliteration: 'complete source transliteration',
    english_text: 'complete source translation',
    source_pair_start: 1, source_pair_end: 2,
    recitation_segment: { id: 'segment-001', suggested_repetitions: 4 }
  }];
  const output = buildRecitationLines(source);
  assert.equal(output.length, lines.length);
  assert.equal(output[0].translation_group_start, true);
  assert.equal(output.at(-1).translation_group_end, true);
  assert.ok(output.slice(1).every(line => line.translation_group_start === false));
  assert.equal(output[0].transliteration, 'complete source transliteration');
  assert.equal(output[0].english_text, 'complete source translation');
  assert.ok(output.slice(1).every(line => !Object.hasOwn(line, 'english_text')));
  assert.deepEqual(output.map(line => line.arabic_text).join(' ').split(/\s+/u), arabic.split(/\s+/u));
  assert.equal(output[0].translation_group_line_count, output.length);
  assert.ok(output.every(line => line.translation_group.english_text === 'complete source translation'));
  assert.ok(output.every(line => line.translation_group.transliteration === 'complete source transliteration'));
  assert.ok(output.every(line => line.recitation_segment.repeatable));
});

test('collection and reading manifests validate stable IDs and contiguous chunks', () => {
  const collection = { version: 1, collection: 'duas', texts: [
    { id: 'dua-kumayl', title: 'Dua Kumayl', manifest: 'dua-kumayl/manifest.json' }
  ] };
  assert.equal(validateCollectionManifest('duas', collection), collection);
  const reading = { version: 1, id: 'dua-kumayl', kind: 'dua', recordCount: 12, chunkSize: 10, chunks: [
    { start: 1, end: 10, file: 'segments_001_010.json' },
    { start: 11, end: 12, file: 'segments_011_012.json' }
  ] };
  assert.equal(validateReadingManifest(reading, 'dua-kumayl', 'dua'), reading);
  assert.throws(() => validateCollectionManifest('duas', {
    version: 1, collection: 'duas', texts: [
      { id: '../escape', title: 'Bad', manifest: '../manifest.json' }
    ]
  }), /invalid or duplicate text id/);
  assert.throws(() => validateReadingManifest({
    ...reading, chunks: [{ start: 2, end: 12, file: 'segments_002_012.json' }]
  }, 'dua-kumayl', 'dua'), /non-contiguous/);
});

test('Dua and Ziyarat routes are canonical and keep their collection identity', () => {
  assert.equal(collectionKind('duas'), 'dua');
  assert.equal(collectionKind('ziyarats'), 'ziyarat');
  assert.deepEqual(parseReadingHash('#/dua/dua-kumayl/section/12'), {
    collection: 'duas', kind: 'dua', id: 'dua-kumayl', section: 12, legacy: true
  });
  assert.deepEqual(parseReadingHash('#/ziyarat/ziyarat-ashura/line/4'), {
    collection: 'ziyarats', kind: 'ziyarat', id: 'ziyarat-ashura', section: 4, legacy: false
  });
  assert.equal(createReadingHash('duas', 'dua-kumayl', 12), '#/dua/dua-kumayl/line/12');
  assert.equal(parseReadingHash('#/dua/../section/2'), null);
  assert.equal(parseReadingHash('#/dua/dua-kumayl/section/0'), null);
});

test('reading collection builder preserves complete records and emits shared chunks', () => {
  const root = mkdtempSync(join(tmpdir(), 'reading-collection-'));
  try {
    const sourceDir = join(root, 'data', 'duas', 'source');
    mkdirSync(sourceDir, { recursive: true });
    const records = Array.from({ length: 12 }, (_, index) => ({
      id: 'passage-' + String(index + 1).padStart(3, '0'),
      section: index + 1,
      arabic_text: 'نص ' + (index + 1),
      english_text: 'Passage ' + (index + 1),
      persian_text: 'ترجمه ' + (index + 1)
    }));
    writeFileSync(join(sourceDir, 'dua-kumayl.json'), JSON.stringify({
      id: 'dua-kumayl',
      title: 'Dua Kumayl',
      arabicTitle: 'دعاء كميل',
      attribution: 'Attributed to Imam Ali (a)',
      storageChunkSize: 10,
      source: { title: 'Verified source', url: 'https://example.org/source' },
      records
    }));
    const manifest = buildReadingCollection(root, 'duas');
    assert.equal(manifest.texts.length, 1);
    assert.equal(manifest.texts[0].id, 'dua-kumayl');
    const textDir = join(root, 'data', 'duas', 'dua-kumayl');
    const textManifest = JSON.parse(readFileSync(join(textDir, 'manifest.json'), 'utf8'));
    assert.deepEqual(textManifest.chunks.map(({ start, end }) => [start, end]), [[1, 10], [11, 12]]);
    const firstChunk = JSON.parse(readFileSync(join(textDir, 'segments_001_010.json'), 'utf8'));
    const secondChunk = JSON.parse(readFileSync(join(textDir, 'segments_011_012.json'), 'utf8'));
    assert.deepEqual(firstChunk.map(item => item.arabic_text), records.slice(0, 10).map(item => item.arabic_text));
    assert.deepEqual(secondChunk.map(item => item.arabic_text), records.slice(10).map(item => item.arabic_text));
    assert.equal(firstChunk[0].translation_group_start, true);
    assert.equal(firstChunk[0].english_text, 'Passage 1');
    assert.ok(firstChunk.every(item => item.source_record_id));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('reading storage defaults to 30 records and preserves independent recitation metadata', () => {
  const root = mkdtempSync(join(tmpdir(), 'reading-default-chunks-'));
  try {
    const sourceDir = join(root, 'data', 'ziyarats', 'source');
    mkdirSync(sourceDir, { recursive: true });
    const records = Array.from({ length: 31 }, (_, index) => ({
      id: 'phrase-' + String(index + 1).padStart(3, '0'),
      section: index + 1,
      arabic_text: 'عِبَارَةٌ ' + (index + 1),
      recitation_segment: index === 0
        ? { id: 'opening', title: 'Opening', repeatable: true, suggested_repetitions: 3 }
        : undefined
    }));
    writeFileSync(join(sourceDir, 'ziyarat-example.json'), JSON.stringify({
      id: 'ziyarat-example',
      title: 'Example Ziyarat',
      records
    }));
    buildReadingCollection(root, 'ziyarats');
    const outputDir = join(root, 'data', 'ziyarats', 'ziyarat-example');
    const manifest = JSON.parse(readFileSync(join(outputDir, 'manifest.json'), 'utf8'));
    assert.equal(manifest.chunkSize, 30);
    assert.deepEqual(manifest.chunks.map(({ start, end }) => [start, end]), [[1, 30], [31, 31]]);
    const firstChunk = JSON.parse(readFileSync(join(outputDir, 'segments_001_030.json'), 'utf8'));
    assert.equal(firstChunk[0].recitation_segment.id, 'segment-0001');
    assert.equal(firstChunk[0].recitation_segment.title, 'Recitation line 1');
    assert.equal(firstChunk[0].recitation_segment.repeatable, true);
    assert.equal(firstChunk[0].recitation_segment.suggested_repetitions, 3);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});


test('source bundles expand into individually named readings with group and order metadata', () => {
  const root = mkdtempSync(join(tmpdir(), 'reading-source-bundle-'));
  try {
    const sourceDir = join(root, 'data', 'duas', 'source');
    mkdirSync(sourceDir, { recursive: true });
    const makeReading = (id, title, order) => ({
      id, title, group: 'Sahifa Sajjadiya', order,
      records: [{ id: 'passage-001', arabic_text: 'نَصٌّ', english_text: 'Text' }]
    });
    writeFileSync(join(sourceDir, 'sahifa-bundle-01.json'), JSON.stringify({
      id: 'sahifa-bundle-01',
      source: { label: 'CC0 source', license: 'CC0-1.0' },
      readings: [
        makeReading('sahifa-dua-01', 'Supplication 1', 101),
        makeReading('sahifa-dua-02', 'Supplication 2', 102)
      ]
    }));
    const manifest = buildReadingCollection(root, 'duas');
    assert.deepEqual(manifest.texts.map(item => item.id), ['sahifa-dua-01', 'sahifa-dua-02']);
    assert.deepEqual(manifest.texts.map(item => item.order), [101, 102]);
    assert.ok(manifest.texts.every(item => item.group === 'Sahifa Sajjadiya'));
    for (const id of ['sahifa-dua-01', 'sahifa-dua-02']) {
      const outputDir = join(root, 'data', 'duas', id);
      assert.ok(readFileSync(join(outputDir, 'manifest.json'), 'utf8').includes(id));
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});


test('reading builder preserves existing catalogue metadata and order when sources omit it', () => {
  const root = mkdtempSync(join(tmpdir(), 'reading-catalogue-preserve-'));
  try {
    const collectionDir = join(root, 'data', 'duas');
    const sourceDir = join(collectionDir, 'source');
    mkdirSync(sourceDir, { recursive: true });
    writeFileSync(join(collectionDir, 'manifest.json'), JSON.stringify({
      version: 1,
      collection: 'duas',
      texts: [
        { id: 'dua-second', title: 'Second', occasion: 'Friday', group: 'Core', order: 20, canonicalNumber: 2, description: 'Keep this description' },
        { id: 'dua-first', title: 'First', occasion: 'Thursday', group: 'Core', order: 10, canonicalNumber: 1 }
      ]
    }));
    const makeSource = (id, title) => ({
      id,
      title,
      records: [{ id: 'passage-001', arabic_text: 'نَصٌّ', english_text: 'Text' }]
    });
    writeFileSync(join(sourceDir, 'dua-first.json'), JSON.stringify(makeSource('dua-first', 'First')));
    writeFileSync(join(sourceDir, 'dua-second.json'), JSON.stringify(makeSource('dua-second', 'Second')));
    writeFileSync(join(sourceDir, 'dua-third.json'), JSON.stringify({ ...makeSource('dua-third', 'Third'), order: 30 }));
    const manifest = buildReadingCollection(root, 'duas');
    assert.deepEqual(manifest.texts.map(item => item.id), ['dua-second', 'dua-first', 'dua-third']);
    assert.equal(manifest.texts[0].occasion, 'Friday');
    assert.equal(manifest.texts[0].group, 'Core');
    assert.equal(manifest.texts[0].order, 20);
    assert.equal(manifest.texts[0].canonicalNumber, 2);
    assert.equal(manifest.texts[0].description, 'Keep this description');
    assert.equal(manifest.texts[1].occasion, 'Thursday');
    assert.equal(manifest.texts[1].order, 10);
    assert.equal(manifest.texts[2].order, 30);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
