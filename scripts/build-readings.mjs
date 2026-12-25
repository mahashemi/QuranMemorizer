import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chunkRecords, createContentManifest } from './content-chunks.mjs';

const COLLECTIONS = ['duas', 'ziyarats'];
const SAFE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_STORAGE_CHUNK_SIZE = 30;

const ARABIC_CONJUNCTION = /^وَ(?=[\u0621-\u064A\u0671])/u;
const ARABIC_PAUSE = /[،؛.!؟…:]$/u;

/**
 * Split a source phrase into short, natural Arabic recitation lines.
 * Transliteration and translations stay with the original phrase group;
 * they are never split by guessing word alignment.
 */
export function splitArabicRecitationLines(arabicText) {
  const tokens = String(arabicText || '').trim().split(/\s+/u).filter(Boolean);
  if (!tokens.length) return [];
  const lines = [];
  let current = [];
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    const remaining = tokens.length - index;
    const conjunctionBoundary = current.length >= 3 && remaining >= 2 &&
      (token === 'وَ' || token === 'و' || ARABIC_CONJUNCTION.test(token));
    if (conjunctionBoundary) {
      lines.push(current.join(' '));
      current = [];
    }
    current.push(token);
    const punctuationBoundary = ARABIC_PAUSE.test(token) && current.length >= 2 && remaining >= 2;
    if (punctuationBoundary) {
      lines.push(current.join(' '));
      current = [];
    }
  }
  if (current.length) lines.push(current.join(' '));
  // Avoid tiny closing fragments: merge a one- or two-token tail into its predecessor.
  if (lines.length > 1) {
    const tailLength = lines.at(-1).split(/\s+/u).length;
    if (tailLength < 2) lines.splice(-2, 2, lines.slice(-2).join(' '));
  }
  return lines;
}

export function buildRecitationLines(sourceRecords, { preserveSourceGroups = false } = {}) {
  const output = [];
  sourceRecords.forEach((sourceRecord, sourceIndex) => {
    const lines = (preserveSourceGroups || sourceRecord.preserve_source_line_breaks)
      ? [String(sourceRecord.arabic_text || '').trim()].filter(Boolean)
      : splitArabicRecitationLines(sourceRecord.arabic_text);
    if (!lines.length) throw new Error('Source record has no Arabic recitation text: ' + sourceRecord.id);
    const groupId = sourceRecord.id || 'source-' + String(sourceIndex + 1).padStart(3, '0');
    const groupStart = output.length + 1;
    lines.forEach((arabicText, lineIndex) => {
      const sequence = output.length + 1;
      const number = String(sequence).padStart(4, '0');
      const isGroupStart = lineIndex === 0;
      output.push({
        id: 'line-' + number,
        sequence,
        arabic_text: arabicText,
        ...(isGroupStart ? {
          transliteration: sourceRecord.transliteration || '',
          english_text: sourceRecord.english_text || '',
          urdu_text: sourceRecord.urdu_text || '',
          persian_text: sourceRecord.persian_text || '',
          meaning: sourceRecord.meaning,
          word_meanings: sourceRecord.word_meanings
        } : {}),
        source_pair_start: sourceRecord.source_pair_start,
        source_pair_end: sourceRecord.source_pair_end,
        source_record_id: groupId,
        source_record_sequence: sourceRecord.sequence ?? sourceIndex + 1,
        translation_group_id: groupId,
        translation_group_start: isGroupStart,
        translation_group_end: lineIndex === lines.length - 1,
        translation_group_line_index: lineIndex + 1,
        translation_group_line_count: lines.length,
        translation_group: {
          id: groupId,
          transliteration: sourceRecord.transliteration || '',
          english_text: sourceRecord.english_text || '',
          urdu_text: sourceRecord.urdu_text || '',
          persian_text: sourceRecord.persian_text || '',
          meaning: sourceRecord.meaning,
          word_meanings: sourceRecord.word_meanings,
          line_count: lines.length
        },
        recitation_segment: {
          ...(sourceRecord.recitation_segment || {}),
          id: 'segment-' + number,
          title: 'Recitation line ' + sequence,
          repeatable: true,
          suggested_repetitions: sourceRecord.recitation_segment?.suggested_repetitions ?? 3,
          pause_after: true
        }
      });
    });
    sourceRecord.__generatedLineStart = groupStart;
    sourceRecord.__generatedLineEnd = output.length;
  });
  return output;
}

function validateReadingSource(source, sourceName) {
  if (!source || !SAFE_ID.test(source.id || '') || !source.title ||
      !Array.isArray(source.records) || source.records.length === 0) {
    throw new Error('Invalid reading source in ' + sourceName);
  }
  const size = source.storageChunkSize ?? DEFAULT_STORAGE_CHUNK_SIZE;
  if (!Number.isInteger(size) || size < 1 || size > 250) {
    throw new Error('storageChunkSize must be an integer between 1 and 250: ' + source.id);
  }
  for (const [index, record] of source.records.entries()) {
    if (!record || typeof record !== 'object' || !record.id ||
        typeof record.arabic_text !== 'string' || !record.arabic_text.trim()) {
      throw new Error('Record ' + (index + 1) + ' in ' + source.id + ' needs an id and Arabic text');
    }
    if (record.recitation_segment && (typeof record.recitation_segment !== 'object' ||
        !record.recitation_segment.id)) {
      throw new Error('Invalid recitation_segment metadata in ' + source.id + ' record ' + (index + 1));
    }
  }
  return source;
}

function readSources(sourceDir) {
  if (!existsSync(sourceDir)) return [];
  const readings = [];
  for (const name of readdirSync(sourceDir).filter(name => name.endsWith('.json')).sort()) {
    const source = JSON.parse(readFileSync(join(sourceDir, name), 'utf8'));
    if (!source || !SAFE_ID.test(source.id || '') || name !== source.id + '.json') {
      throw new Error('Source filename must match its stable id: ' + name);
    }
    if (Array.isArray(source.readings)) {
      if (source.readings.length === 0) throw new Error('Reading bundle is empty: ' + name);
      for (const reading of source.readings) {
        readings.push(validateReadingSource({
          ...reading,
          source: reading.source || source.source || null,
          attribution: reading.attribution || source.attribution || '',
          storageChunkSize: reading.storageChunkSize ?? source.storageChunkSize ?? DEFAULT_STORAGE_CHUNK_SIZE,
          sourceStatus: reading.sourceStatus || source.sourceStatus || 'imported-review-required'
        }, name));
      }
    } else {
      readings.push(validateReadingSource(source, name));
    }
  }
  return readings;
}

export function buildReadingCollection(rootDir, collection) {
  if (!COLLECTIONS.includes(collection)) throw new Error('Unknown collection: ' + collection);
  const collectionDir = resolve(rootDir, 'data', collection);
  const sourceDir = join(collectionDir, 'source');
  const sources = readSources(sourceDir);
  const manifestPath = join(collectionDir, 'manifest.json');
  const previousManifest = existsSync(manifestPath)
    ? JSON.parse(readFileSync(manifestPath, 'utf8'))
    : null;
  const previousTexts = Array.isArray(previousManifest && previousManifest.texts) ? previousManifest.texts : [];
  const previousById = new Map(previousTexts.map((item, index) => [item.id, { item, index }]));
  const ids = new Set();
  const texts = [];

  for (const source of sources) {
    if (ids.has(source.id)) throw new Error('Duplicate reading id: ' + source.id);
    ids.add(source.id);
    const kind = collection === 'duas' ? 'dua' : 'ziyarat';
    const outputDir = join(collectionDir, source.id);
    rmSync(outputDir, { recursive: true, force: true });
    mkdirSync(outputDir, { recursive: true });
    const chunkSize = source.storageChunkSize ?? DEFAULT_STORAGE_CHUNK_SIZE;
    // Thaqalayn's structured records are already meaningful source-defined recitation groups.
    // Do not heuristically split them again; Duas.org phrase rows use their explicit preservation flag.
    const sourceProvider = source.source?.provider || source.source?.label || '';
    const preserveSourceGroups = /^(Thaqalayn public pages|Duas\\.org)/u.test(sourceProvider);
    const readerRecords = buildRecitationLines(source.records, { preserveSourceGroups });
    const sourceGroups = source.records.map((record, index) => ({
      id: record.id || 'source-' + String(index + 1).padStart(3, '0'),
      sourceSequence: record.sequence ?? index + 1,
      lineStart: record.__generatedLineStart,
      lineEnd: record.__generatedLineEnd,
      sourcePairStart: record.source_pair_start ?? null,
      sourcePairEnd: record.source_pair_end ?? null
    }));
    const chunks = chunkRecords(readerRecords, chunkSize);
    for (const chunk of chunks) {
      writeFileSync(join(outputDir, chunk.file), JSON.stringify(chunk.records) + '\n');
    }
    const manifest = createContentManifest({
      id: source.id,
      title: source.title,
      kind,
      records: readerRecords,
      chunkSize
    });
    manifest.sourceRecordCount = source.records.length;
    manifest.segmentation = 'phrase-lines-v1';
    manifest.sourceGroups = sourceGroups;
    manifest.recordCount = readerRecords.length;
    writeFileSync(join(outputDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    const previous = previousById.get(source.id)?.item || {};
    texts.push({
      ...previous,
      id: source.id,
      title: source.title,
      arabicTitle: source.arabicTitle || previous.arabicTitle || '',
      description: source.description || previous.description || '',
      occasion: source.occasion || previous.occasion || '',
      attribution: source.attribution || previous.attribution || '',
      source: source.source || previous.source || null,
      sourceStatus: source.sourceStatus || previous.sourceStatus || 'imported-review-required',
      sourcePairCount: source.sourcePairCount ?? previous.sourcePairCount ?? null,
      sourceRecordCount: source.records.length,
      recitationLineCount: readerRecords.length,
      group: source.group || previous.group || '',
      order: source.order ?? previous.order ?? null,
      canonicalNumber: source.canonicalNumber ?? previous.canonicalNumber ?? null,
      manifest: source.id + '/manifest.json'
    });
  }

  texts.sort((a, b) => {
    const previousA = previousById.get(a.id);
    const previousB = previousById.get(b.id);
    if (previousA && previousB) return previousA.index - previousB.index;
    if (previousA) return -1;
    if (previousB) return 1;
    return (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
      String(a.title).localeCompare(String(b.title));
  });
  const collectionManifest = { version: 1, collection, texts };
  writeFileSync(manifestPath, JSON.stringify(collectionManifest, null, 2) + '\n');
  return collectionManifest;
}

export function buildAllReadingCollections(rootDir = process.cwd()) {
  return Object.fromEntries(COLLECTIONS.map(collection => [
    collection,
    buildReadingCollection(rootDir, collection)
  ]));
}

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  const result = buildAllReadingCollections(resolve('.'));
  for (const [collection, manifest] of Object.entries(result)) {
    console.log('Generated ' + manifest.texts.length + ' ' + collection + ' reading(s).');
  }
}
