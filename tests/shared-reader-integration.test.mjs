import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { buildRecitationLines } from '../scripts/build-readings.mjs';

const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
const adapter = readFileSync(new URL('../static/js/reading-collections.js', import.meta.url), 'utf8');
const native = readFileSync(new URL('../static/js/native-storage-adapter.mjs', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');
const duas = JSON.parse(readFileSync(new URL('../data/duas/manifest.json', import.meta.url), 'utf8'));
const ziyarats = JSON.parse(readFileSync(new URL('../data/ziyarats/manifest.json', import.meta.url), 'utf8'));


test('collection reader presents numbered short lines with phrase-group translations', () => {
  assert.ok(app.includes('recitation lines'));
  assert.ok(app.includes("isCollectionReading() ? 'lines' : 'ayat'"));
  assert.ok(app.includes('translation_group_start !== false'));
  assert.ok(app.includes('Phrase group · lines'));
  assert.ok(app.includes("isCollectionReading() ? 'Line' : 'Ayah'"));
  assert.ok(!app.includes('tap to play line'));
  assert.ok(!app.includes("'click to play'"));
});

test('legacy numeric collection section links map to their original source phrase groups', () => {
  assert.ok(adapter.includes("'/line/' + Number(section)"));
  assert.ok(adapter.includes("match[3].toLowerCase() === 'section'"));
  assert.ok(adapter.includes('manifest.sourceGroups[section - 1].lineStart'));
  assert.ok(adapter.includes('activeManifest.sourceGroups[route.section - 1].lineStart'));
  assert.ok(app.includes("+ '/line/' + Number(section)"));
});

test('recording actions are compact icon-only controls with accessible labels', () => {
  assert.ok(app.includes('function recordingActionIcon(name)'));
  assert.ok(app.includes('function setRecordingActionButton(button, icon, label)'));
  assert.ok(app.includes('class="aya-record-btn recording-icon-btn"'));
  assert.ok(app.includes('class="aya-play-recording recording-icon-btn"'));
  assert.ok(app.includes('class="aya-delete-recording recording-icon-btn"'));
  assert.ok(app.includes("setAttribute('aria-label', label)"));
  assert.ok(styles.includes('.aya-recording button.recording-icon-btn'));
  assert.ok(styles.includes('button.recording-icon-btn:focus-visible'));
});

test('Dua and Ziyarat passages are rendered by the shared Quran reader', () => {
  assert.match(app, /window\.QuranMemorizerReader = Object\.freeze/);
  assert.match(app, /openCollectionReading\(collection, readingId, section, textMeta, catalog, manifest\)/);
  assert.match(app, /ensureCollectionSectionLoaded\(state\.activeReading, target\)/);
  assert.match(app, /function renderSura\(restoreScrollTop\)[\s\S]*?class="aya"/);
  assert.match(app, /function playCollectionTrack\(section\)/);
  assert.match(app, /async function startUserRecording\(sura, aya, button\)/);
  assert.match(app, /goToCollectionSection\(aya, opts\)/);
  assert.match(app, /async function loadAdjacentReaderChunk\(\)[\s\S]*?ensureCollectionSectionLoaded\(reading, adjacent\.start\)/);
  assert.match(adapter, /QuranMemorizerReader\.openCollection/);
  assert.match(adapter, /QuranMemorizerReader\.goToCollectionSection/);
  assert.match(adapter, /async function resolveRecordingIdentity\(collection, readingId, section\)/);
  assert.match(app, /await resolver\(identity\.collection, identity\.readingId, identity\.section\)/);
  assert.doesNotMatch(adapter, /class="collection-reading"|class="collection-record"/);
});

test('collection recordings use namespaced identities in browser and Android storage', () => {
  assert.match(app, /collection:\s*String\(sura\.collection\), readingId:\s*String\(sura\.readingId\), section:/);
  assert.match(app, /recordingIdentityKey\(sura, aya\)/);
  assert.match(native, /recordings\/collections\/' \+ identity\.collection \+ '\/' \+ identity\.readingId/);
  assert.match(native, /identity\.collection \? 'passage-' : 'ayah-'/);
  assert.match(native, /String\(number\)\.padStart\(3/);
  assert.match(app, /getCurrentRecordingIdentity\(aya\)/);
  assert.match(app, /recordings\/collections\/' \+ identity\.collection \+ '\/' \+ identity\.readingId/);
  assert.ok(app.includes("const collectionPath = /(?:^|[/])(?:QuranMemorizer[/])?recordings[/]collections[/]"));
});

test('the existing Quran sidebar, mobile header, and player remain available in collection mode', () => {
  assert.doesNotMatch(styles, /\.collection-active \.sidebar,\.collection-active \.player\s*\{\s*display:\s*none/);
  assert.doesNotMatch(styles, /\.collection-active \.mobile-header\s*\{\s*display:\s*none/);
  assert.match(app, /renderCollectionSidebar\(\)/);
  assert.match(app, /collection-empty-state/);
  assert.doesNotMatch(styles, /collection-active \.topbar \.topbar-btn\s*\{\s*display:\s*none/);
  assert.match(app, /if \(wasCollection\) buildSidebar\(\)/);
});

test('all Dua and Ziyarat source records preserve Arabic text and translation groups after line generation', () => {
  for (const collection of ['duas', 'ziyarats']) {
    const sourceDir = new URL('../data/' + collection + '/source/', import.meta.url);
    for (const filename of readdirSync(sourceDir).filter(name => name.endsWith('.json'))) {
      const bundle = JSON.parse(readFileSync(new URL(filename, sourceDir), 'utf8'));
      const readings = Array.isArray(bundle.readings) ? bundle.readings : [bundle];
      for (const reading of readings) {
        const generated = buildRecitationLines(reading.records);
        assert.ok(generated.length >= reading.records.length, reading.id + ' should not lose recitation lines');
        for (const source of reading.records) {
          const group = generated.filter(line => line.source_record_id === source.id);
          assert.ok(group.length > 0, reading.id + ' lost source phrase ' + source.id);
          assert.deepEqual(group.map(line => line.arabic_text).join(' ').split(/\s+/u), source.arabic_text.trim().split(/\s+/u));
          assert.ok(group.every(line => line.translation_group.english_text === (source.english_text || '')));
          assert.ok(group.every(line => line.translation_group.transliteration === (source.transliteration || '')));
          const sourceWordCount = source.arabic_text.trim().split(/\s+/u).length;
          if (sourceWordCount >= 2) assert.ok(group.every(line => line.arabic_text.trim().split(/\s+/u).length >= 2), reading.id + ' generated a one-word fragment');
          else assert.equal(group.length, 1, reading.id + ' split a single-word source phrase');
        }
      }
    }
  }
});

test('the Dua catalogue retains its core collections and includes the requested new readings', () => {
  assert.equal(duas.texts.length, 76);
  const sahifa = duas.texts.filter(item => item.group === 'Sahifa Sajjadiya — 54 Supplications');
  const munajat = duas.texts.filter(item => item.group === '15 Munajat');
  assert.equal(sahifa.length, 54);
  assert.deepEqual(sahifa.map(item => item.canonicalNumber).sort((a, b) => a - b), Array.from({ length: 54 }, (_, i) => i + 1));
  assert.equal(munajat.length, 15);
  assert.ok(munajat.every(item => item.id.startsWith('munajat-')));
  assert.ok(duas.texts.some(item => item.id === 'dua-ahad'));
  assert.ok(duas.texts.some(item => item.id === 'dua-jawshan-kabir'));
  assert.ok(duas.texts.some(item => item.id === 'dua-alqama'));
});

test('catalogue order keeps the major Duas and Karbala Ziyarats in a deliberate sequence', () => {
  const duaOrder = ['dua-kumayl', 'dua-nudba', 'dua-ahad', 'dua-tawassul', 'hadith-al-kisa', 'dua-jawshan-kabir', 'dua-alqama'];
  const sortedDuas = duas.texts.filter(item => duaOrder.includes(item.id)).sort((a, b) => a.order - b.order);
  assert.deepEqual(sortedDuas.map(item => item.id), duaOrder);
  assert.deepEqual(sortedDuas.map(item => item.order), [10, 20, 30, 35, 36, 40, 50]);
  const ziyaratOrder = ['ziyarat-ashura', 'ziyarat-alqama', 'ziyarat-jamia-kabira', 'ziyarat-nahiya'];
  const sortedZiyarats = ziyarats.texts.slice().sort((a, b) => a.order - b.order);
  assert.deepEqual(sortedZiyarats.map(item => item.id), ziyaratOrder);
  assert.deepEqual(sortedZiyarats.map(item => item.order), [10, 11, 20, 30]);
});

test('the current Ziyarat catalogue contains the standard readings and the Alqama-narration entry', () => {
  assert.equal(ziyarats.texts.length, 4);
  assert.deepEqual(ziyarats.texts.map(item => item.id).sort(), ['ziyarat-alqama', 'ziyarat-ashura', 'ziyarat-jamia-kabira', 'ziyarat-nahiya']);
});

test('the new Duas.org imports preserve their inspected source segmentation and attribution', () => {
  const dua = JSON.parse(readFileSync(new URL('../data/duas/source/dua-alqama.json', import.meta.url), 'utf8'));
  const ziyarat = JSON.parse(readFileSync(new URL('../data/ziyarats/source/ziyarat-nahiya.json', import.meta.url), 'utf8'));
  assert.equal(dua.records.length, 191);
  assert.equal(dua.sourcePairCount, 191);
  assert.equal(ziyarat.records.length, 481);
  assert.equal(ziyarat.sourcePairCount, 483);
  assert.equal(ziyarat.records[98].source_pair_end, 100);
  assert.equal(ziyarat.records[419].source_pair_end, 422);
  for (const reading of [dua, ziyarat]) {
    assert.equal(reading.sourceStatus, 'imported-review-required');
    if (reading.source.provider === 'Duas.org') {
      assert.ok(reading.source.terms_url.includes('about-us'));
      assert.ok(reading.attribution.includes('freely used'));
    } else {
      assert.equal(reading.source.license, 'CC0-1.0');
    }
  }
});

test('Nahiya and Alqama source ranges are continuous and recitation segments are repeatable', () => {
  const dua = JSON.parse(readFileSync(new URL('../data/duas/source/dua-alqama.json', import.meta.url), 'utf8'));
  const ziyarat = JSON.parse(readFileSync(new URL('../data/ziyarats/source/ziyarat-nahiya.json', import.meta.url), 'utf8'));
  for (const reading of [dua, ziyarat]) {
    const records = reading.records;
    assert.deepEqual(records.map(item => item.sequence), Array.from({ length: records.length }, (_, i) => i + 1));
    assert.equal(new Set(records.map(item => item.id)).size, records.length);
    assert.equal(records[0].source_pair_start, 1);
    assert.equal(records.at(-1).source_pair_end, reading.sourcePairCount);
    assert.ok(records.every(item => item.recitation_segment && item.recitation_segment.repeatable));
    for (let i = 1; i < records.length; i++) {
      assert.equal(records[i].source_pair_start, records[i - 1].source_pair_end + 1);
    }
  }
  const nahiyaManifest = JSON.parse(readFileSync(new URL('../data/ziyarats/ziyarat-nahiya/manifest.json', import.meta.url), 'utf8'));
  const alqamaManifest = JSON.parse(readFileSync(new URL('../data/duas/dua-alqama/manifest.json', import.meta.url), 'utf8'));
  assert.equal(nahiyaManifest.recordCount, 481);
  assert.equal(nahiyaManifest.chunks[0].start, 1);
  assert.equal(nahiyaManifest.chunks.at(-1).end, 481);
  assert.equal(alqamaManifest.recordCount, 191);
  assert.equal(alqamaManifest.chunks.at(-1).end, 191);
});

test('all imported source records have Arabic and English; transliteration is included only when reliably aligned', () => {
  for (const [collection, manifest] of [['duas', duas], ['ziyarats', ziyarats]]) {
    const sourceDir = new URL('../data/' + collection + '/source/', import.meta.url);
    for (const filename of readdirSync(sourceDir).filter(name => name.endsWith('.json'))) {
      const source = JSON.parse(readFileSync(new URL(filename, sourceDir), 'utf8'));
      const readings = Array.isArray(source.readings) ? source.readings : [source];
      for (const reading of readings) {
        assert.ok(manifest.texts.some(item => item.id === reading.id), collection + ' manifest missing ' + reading.id);
        assert.ok(reading.records.length > 0, reading.id + ' has no records');
        for (const [index, record] of reading.records.entries()) {
          for (const field of ['arabic_text', 'english_text']) {
            assert.equal(typeof record[field], 'string', reading.id + ' record ' + (index + 1) + ' missing ' + field);
            assert.ok(record[field].trim(), reading.id + ' record ' + (index + 1) + ' empty ' + field);
          }
          if (reading.transliterationStatus !== 'not-included-pending-aligned-source-review') {
            assert.equal(typeof record.transliteration, 'string', reading.id + ' record ' + (index + 1) + ' missing transliteration');
            assert.ok(record.transliteration.trim(), reading.id + ' record ' + (index + 1) + ' empty transliteration');
          }
        }
      }
    }
  }
});

test('no imported reading is silently promoted to verified status', () => {
  for (const item of [...duas.texts, ...ziyarats.texts]) assert.notEqual(item.sourceStatus, 'verified', item.id);
});


test('home screen offers Qur’an and Hifz destinations while practice stays within the reader', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const collections = readFileSync(new URL('../static/js/reading-collections.js', import.meta.url), 'utf8');
  const navigation = readFileSync(new URL('../static/js/global-navigation.js', import.meta.url), 'utf8');
  assert.match(html, /data-open-mode="reading"/);
  assert.doesNotMatch(html, /data-open-mode="tamreen"/);
  assert.match(html, /data-open-mode="hifz"/);
  assert.match(html, /data-open-domain="duas"/);
  assert.match(html, /data-open-domain="ziyarats"/);
  assert.match(html, /id="appGlobalHeader"/);
  assert.match(html, /id="globalNavDrawer"/);
  assert.match(html, /data-nav-action="duas"/);
  assert.match(html, /data-nav-action="ziyarats"/);
  assert.match(navigation, /function openLibrary\(domain\)/);
  assert.match(collections, /openLibrary: collection =>/);
  assert.doesNotMatch(collections, /reading-domain-nav|mobile-domain-nav|domainNavs/);
  assert.doesNotMatch(navigation, /reading-domain-nav|mobile-domain-nav/);
  assert.match(collections, /const domainTitle = domain === 'quran'/);
  assert.match(collections, /mobileTitle\.textContent = domain === 'duas' \? 'Dua' : domain === 'ziyarats' \? 'Ziyarat' : 'Qur’an'/);
  assert.match(collections, /mobileSubtitle\.hidden = true/);
  assert.doesNotMatch(collections, /title\.textContent = domainTitle/);
});

test('collection Arabic uses a text font with standard Arabic punctuation glyphs', () => {
  assert.match(styles, /\.collection-arabic, \.collection-arabic-title, \.collection-record-arabic,[\s\S]*?\.collection-active \.arabic, \.collection-active \.ar-name\s*\{[^}]*font-family:\s*var\(--arabic\)/s);
  assert.match(styles, /--arabic:\s*'UthmanicHafs'/);
  assert.doesNotMatch(styles, /\.collection-active \.brand-sub\s*\{\s*display:\s*none/);
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /class="sidebar-context"/);
  assert.doesNotMatch(html, /Browse Qur’an/);
});


test('Ustad and student Ayah playback use separate audio sources', () => {
  const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
  const tamreen = readFileSync(new URL('../static/js/tamreen-comparison.js', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');
  assert.match(app, /playTrack\(state\.sura, aya, \{ forceUstad: true \}\)/);
  assert.match(app, /aya > 0 && !\(options && options\.forceUstad\)/);
  assert.match(app, /else if \(playRecordingButton\) \{\s*playUserRecording\(identity\)/);
  assert.match(tamreen, /audio\.dataset\.ready !== 'true'/);
  assert.match(tamreen, /active && end > start/);
  assert.match(tamreen, /bothStarted/);
  assert.match(styles, /\.aya-recording \.aya-ustad-btn/);
  assert.match(styles, /\.aya-recording \.aya-play-recording/);
});


test('Tamreen comparison loads both tracks and exposes a draggable visual listening window', () => {
  const tamreen = readFileSync(new URL('../static/js/tamreen-comparison.js', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');
  assert.match(tamreen, /ustadAudio\.load\(\); studentAudio\.load\(\)/);
  assert.match(tamreen, /function updateCompareAvailability\(\)/);
  assert.match(tamreen, /const ustadPlayback = ustadAudio\.play\(\);[\s\S]*?const studentPlayback = studentAudio\.play\(\)/);
  assert.match(tamreen, /canvas\.addEventListener\('pointerdown'/);
  assert.match(tamreen, /mode==='move'/);
  assert.match(tamreen, /data-tamreen-length/);
  assert.doesNotMatch(tamreen, /data-tamreen-in type="range"|data-tamreen-out type="range"/);
  assert.match(styles, /\.tamreen-selection-readout/);
});


test('Tamreen MFCC-DTW comparison handles identical, time-stretched, different, silent, and long waveforms', () => {
  const source = readFileSync(new URL('../static/js/tamreen-comparison.js', import.meta.url), 'utf8');
  const start = source.indexOf('function mfccFrames(');
  const end = source.indexOf('function setSimilarityState(', start);
  assert.ok(start >= 0 && end > start, 'MFCC and DTW functions must be present');
  const api = runInNewContext('(() => {' + source.slice(start, end) + '; return { mfccFrames, dtwAcousticDistance }; })()');
  const sampleRate = 16000;
  const makeBuffer = (seconds, frequency, phase = 0) => {
    const samples = new Float32Array(Math.floor(seconds * sampleRate));
    for (let i = 0; i < samples.length; i++) {
      const t = i / sampleRate;
      const envelope = 0.55 + 0.25 * Math.sin(2 * Math.PI * 1.1 * t);
      samples[i] = envelope * (0.65 * Math.sin(2 * Math.PI * frequency * t + phase) + 0.2 * Math.sin(2 * Math.PI * frequency * 2.03 * t));
    }
    return { numberOfChannels: 1, length: samples.length, sampleRate, duration: seconds, getChannelData: () => samples };
  };
  const score = (a, b) => {
    const left = api.mfccFrames(a, 0, a.duration);
    const right = api.mfccFrames(b, 0, b.duration);
    assert.ok(left && right, 'non-silent example waveforms should produce MFCC frames');
    const distance = api.dtwAcousticDistance(left, right);
    assert.ok(Number.isFinite(distance), 'DTW should return a finite distance');
    return distance;
  };
  const reference = makeBuffer(7, 220);
  const same = makeBuffer(7, 220);
  const phaseShifted = makeBuffer(7, 220, 0.8);
  const different = makeBuffer(7, 730);
  const slower = makeBuffer(9, 220);
  const identicalDistance = score(reference, same);
  const shiftedDistance = score(reference, phaseShifted);
  const differentDistance = score(reference, different);
  const stretchedDistance = score(reference, slower);
  assert.ok(identicalDistance < 0.015, 'identical waveforms should be nearly identical');
  assert.ok(shiftedDistance < 0.08, 'a phase-shifted waveform with the same spectral content should remain similar');
  assert.ok(differentDistance > identicalDistance + 0.08, 'different spectral content should have a larger distance');
  assert.ok(stretchedDistance < 0.18, 'DTW should tolerate a moderate duration difference');
  const silence = { numberOfChannels: 1, length: sampleRate, sampleRate, duration: 1, getChannelData: () => new Float32Array(sampleRate) };
  assert.equal(api.mfccFrames(silence, 0, 1), null, 'silence must not produce a misleading score');
  const longA = api.mfccFrames(makeBuffer(75, 220), 0, 75);
  const longB = api.mfccFrames(makeBuffer(82, 220), 0, 82);
  assert.ok(longA && longB, 'long recordings should still produce bounded feature sequences');
  assert.ok(Number.isFinite(api.dtwAcousticDistance(longA, longB)), 'long recordings must not fail because of the DTW matrix cap');
});


test('Tamreen composite score uses adjustable component weights instead of distance calibration', () => {
  const tamreen = readFileSync(new URL('../static/js/tamreen-comparison.js', import.meta.url), 'utf8');
  assert.match(tamreen, /data-tamreen-weight="spectral"/);
  assert.match(tamreen, /data-tamreen-weight="envelope"/);
  assert.match(tamreen, /data-tamreen-weight="timing"/);
  assert.match(tamreen, /function amplitudeEnvelopeSimilarity\(/);
  assert.match(tamreen, /function normalizeComponentWeights\(/);
  assert.match(tamreen, /function renderComponentBreakdown\(/);
  assert.match(tamreen, /lastAcousticDistance = distance/);
  assert.match(tamreen, /stop: '<rect x="6" y="6" width="12" height="12" fill="currentColor"/);
  assert.doesNotMatch(tamreen, /data-tamreen-full-distance|data-tamreen-zero-distance/);
});

test('Tamreen recording shows a live elapsed-time clock and comparison has dual-window transport', () => {
  const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
  const tamreen = readFileSync(new URL('../static/js/tamreen-comparison.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');
  assert.match(app, /Recording · ' \+ Math\.floor\(elapsed \/ 60\)/);
  assert.match(app, /recordingClock = setInterval\(updateRecordingClock, 250\)/);
  assert.match(app, /clearRecordingClock\(\)/);
  assert.match(tamreen, /data-tamreen-stop/);
  assert.match(tamreen, /data-tamreen-mute="ustad"/);
  assert.match(tamreen, /data-tamreen-mute="student"/);
  assert.match(tamreen, /function updateTrackPlayLabel/);
  assert.match(tamreen, /function updateSimilarity/);
  assert.match(tamreen, /requestedEnd = Number\.isFinite\(endSeconds\) && endSeconds > 0 \? endSeconds : duration/);
  assert.match(tamreen, /const ustadEnd = ustadTrimEnd > ustadTrimStart \? ustadTrimEnd : buffers\.ustad\.duration/);
  assert.match(tamreen, /const studentEnd = trimEnd > trimStart \? trimEnd : buffers\.student\.duration/);
  assert.match(css, /\.tamreen-track-head > div:not\(\.tamreen-track-actions\) \{[\s\S]*?flex-direction:row/);
  assert.match(css, /\[data-tamreen-play\]::before \{[^}]*background:#21865a/);
  assert.match(css, /\[data-tamreen-reset-track\]::before \{[^}]*background:#3978bd/);
  assert.match(css, /\[data-tamreen-mute\]::before \{[^}]*background:#b87920/);
  assert.match(tamreen, /function mfccFrames\(/);
  assert.match(tamreen, /function dtwAcousticDistance\(/);
  assert.match(tamreen, /const cost = 1 - Math\.max\(-1, Math\.min\(1, dot\)\)/);
  assert.match(tamreen, /Math\.exp\(-3\.2 \* distance\) \* 100/);
  assert.match(tamreen, /activeWeight \? sum\/activeWeight : 0/);
  assert.match(tamreen, /coefficients = 12/);
  assert.match(tamreen, /Dynamic Time Warping/);
  assert.match(tamreen, /This is not speech recognition/);
  assert.doesNotMatch(tamreen, /Bhattacharyya overlap/);
  assert.doesNotMatch(tamreen, /function waveformEnvelope\(/);
  assert.match(tamreen, /decodeAudioData\(bytes\.slice\(0\), succeed, fail\)/);
  assert.match(tamreen, /class="tamreen-info"/);
  assert.match(css, /\.tamreen-info-popover/);
  assert.match(tamreen, /ustadTrimStart/);
  assert.match(tamreen, /data-tamreen-similarity/);
  assert.match(tamreen, /ACOUSTIC SIMILARITY/);
  assert.match(tamreen, /data-tamreen-calculate/);
  assert.match(tamreen, /data-tamreen-reset-track="ustad"/);
  assert.match(tamreen, /data-tamreen-reset-track="student"/);
  assert.match(tamreen, /Selection changed · calculate again/);
  assert.match(css, /\.tamreen-close svg path \{[^}]*stroke:currentColor/s);
  assert.match(css, /\.tamreen-transport/);
  assert.match(css, /\.tamreen-similarity-card/);
});


test('Tamreen exposes adjustable component weights and accessible info dismissal', () => {
  const tamreen = readFileSync(new URL('../static/js/tamreen-comparison.js', import.meta.url), 'utf8');
  assert.match(tamreen, /data-tamreen-weight="spectral"/);
  assert.match(tamreen, /data-tamreen-weight="envelope"/);
  assert.match(tamreen, /data-tamreen-weight="timing"/);
  assert.match(tamreen, /function amplitudeEnvelopeSimilarity\(/);
  assert.match(tamreen, /function normalizeComponentWeights\(/);
  assert.match(tamreen, /function renderComponentBreakdown\(/);
  assert.match(tamreen, /data-tamreen-info-close/);
  assert.match(tamreen, /event\.key !== 'Escape'/);
  assert.doesNotMatch(tamreen, /data-tamreen-full-distance|data-tamreen-zero-distance/);
});
