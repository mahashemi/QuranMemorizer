import { writeFile } from 'node:fs/promises';
import { load } from 'cheerio';

const USER_AGENT = 'QuranMemorizer-content-import/1.0 (+https://github.com/mahashemi/QuranMemorizer)';
const TERMS_URL = 'https://www.duas.org/mobile/about-us.html';
const sourceTerms = 'Duas.org states that its content may be freely used without copyright and appreciates a reference to the site.';
// Canonical source importer: keep phrase rows intact so their Arabic, transliteration and meanings stay aligned.
const sourceCaveat = 'Duas.org notes that errors may exist in Arabic text, punctuation, transliteration and translation, and that verifying authenticity or chains of narrators is beyond its scope. This import therefore remains review-required.';
const normalize = value => String(value || '').replace(/\s+/g, ' ').trim();

async function fetchSource(url) {
  const response = await fetch(url, { headers: { 'user-agent': USER_AGENT } });
  if (!response.ok) throw new Error('Source request failed: ' + url + ' (HTTP ' + response.status + ')');
  return load(await response.text());
}
function values($, selector) {
  return $(selector).toArray().map(node => normalize($(node).text()));
}
function record(sequence, arabic, transliteration, english, sourceStart, sourceEnd = sourceStart) {
  const number = String(sequence).padStart(3, '0');
  return {
    id: 'passage-' + number,
    sequence,
    arabic_text: arabic,
    transliteration,
    english_text: english,
    source_pair_start: sourceStart,
    source_pair_end: sourceEnd,
    preserve_source_line_breaks: true,
    recitation_segment: {
      id: 'segment-' + number,
      title: 'Recitation segment ' + sequence,
      repeatable: true,
      suggested_repetitions: 3,
      pause_after: true
    }
  };
}
function sourceMeta(label, url) {
  return {
    provider: 'Duas.org',
    label,
    url,
    terms_url: TERMS_URL,
    license: sourceTerms
  };
}
async function importAlqama() {
  const url = 'https://www.duas.org/alqama.htm';
  const $ = await fetchSource(url);
  const arabic = values($, 'a1');
  const transliteration = values($, 't2');
  const english = values($, 't1');
  if (arabic.length !== 191 || transliteration.length !== 191 || english.length !== 191 ||
      arabic.some((v, i) => !v || !transliteration[i] || !english[i])) {
    throw new Error('Dua Alqama source shape changed or contains an incomplete aligned phrase: ' +
      JSON.stringify({ arabic: arabic.length, transliteration: transliteration.length, english: english.length }));
  }
  const records = arabic.map((text, i) =>
    record(i + 1, text, transliteration[i], english[i], i + 1)
  );
  return {
    id: 'dua-alqama',
    title: 'Dua Alqama (Safwan)',
    arabicTitle: 'دعاء العلقمة',
    description: 'A supplication recited after Ziyarat Ashura, also known as Dua Safwan.',
    group: 'Supplications after Ziyarat Ashura',
    order: 50,
    source: sourceMeta('Duas.org — Dua Alqama', url),
    attribution: 'Arabic text, transliteration and English translation from Duas.org. ' + sourceTerms + ' ' + sourceCaveat,
    sourceStatus: 'imported-review-required',
    sourcePairCount: 191,
    storageChunkSize: 30,
    segmentationMethod: 'One aligned source phrase per repeatable recitation segment; storage chunks are independent.',
    records
  };
}
async function importNahiya() {
  const url = 'https://www.duas.org/ziaratnahiya.htm';
  const $ = await fetchSource(url);
  const arabic = values($, 'a1');
  const transliteration = values($, 't2');
  const english = values($, 't1');
  if (arabic.length !== 484 || transliteration.length !== 483 || english.length !== 483) {
    throw new Error('Ziyarat Nahiya source shape changed: ' +
      JSON.stringify({ arabic: arabic.length, transliteration: transliteration.length, english: english.length }));
  }
  const diagnostics = {
    counts: { arabic: arabic.length, transliteration: transliteration.length, english: english.length },
    source99: { arabic: arabic[99], transliteration: transliteration[99], english: english[99] },
    source421: { arabic: arabic[421], transliteration: transliteration[421], english: english[421] },
    finalArabic: arabic[483] ? arabic[483].slice(0, 220) : null
  };
  console.log('Ziyarat Nahiya source alignment diagnostics: ' + JSON.stringify(diagnostics));
  if (arabic[99] || transliteration[99] || !english[99] ||
      !arabic[421] || transliteration[421] || english[421] ||
      !arabic[483] || arabic[483].length < 200) {
    throw new Error('Ziyarat Nahiya continuation/source-note positions changed; stop rather than misalign translations.');
  }
  const records = [];
  for (let i = 0; i < 483; i++) {
    if (i === 99) {
      const previous = records.at(-1);
      if (!previous) throw new Error('Unexpected leading translation continuation.');
      previous.english_text = normalize(previous.english_text + ' ' + english[i]);
      previous.source_pair_end = 100;
      continue;
    }
    if (i === 421) {
      const previous = records.at(-1);
      if (!previous) throw new Error('Unexpected leading Arabic continuation.');
      previous.arabic_text = normalize(previous.arabic_text + ' ' + arabic[i]);
      previous.source_pair_end = 422;
      continue;
    }
    if (!arabic[i] || !transliteration[i] || !english[i]) {
      throw new Error('Incomplete Ziyarat Nahiya source phrase at source index ' + i);
    }
    records.push(record(records.length + 1, arabic[i], transliteration[i], english[i], i + 1));
  }
  if (records.length !== 481 || records[98].source_pair_end !== 100 || records[419].source_pair_end !== 422) {
    throw new Error('Ziyarat Nahiya phrase alignment did not produce the expected 481 segments.');
  }
  return {
    id: 'ziyarat-nahiya',
    title: 'Ziyarat Nahiya al-Muqaddasa',
    arabicTitle: 'زيارة الناحية المقدسة',
    description: 'The visitation attributed to the Sacred Deputation, including salutations to Imam al-Husayn and the martyrs of Karbala.',
    group: 'Karbala visitations',
    order: 30,
    source: sourceMeta('Duas.org — Ziyarat Nahiya', url),
    attribution: 'Arabic text, transliteration and English translation from Duas.org. ' + sourceTerms + ' ' + sourceCaveat,
    sourceStatus: 'imported-review-required',
    sourcePairCount: 483,
    storageChunkSize: 30,
    segmentationMethod: 'One aligned source phrase per repeatable recitation segment. The source page splits two phrases across language rows; the translation continuation at source pairs 99–100 and Arabic-only continuation at 421–422 is joined to the previous phrase; its transliteration and English already cover both rows. The final Arabic-only chain-of-transmission note is not part of the recitation and is excluded.',
    sourceNotes: [
      'Source phrase rows 99–100 and 421–422 were joined after inspecting the aligned Arabic, transliteration and English columns; the 421–422 transliteration and translation already appeared in row 421.',
      'The final Arabic-only chain-of-transmission note on the source page is not included as a recitation segment.'
    ],
    records
  };
}

function assertAlignedSource(id, arabic, transliteration, english, minimum) {
  const counts = { arabic: arabic.length, transliteration: transliteration.length, english: english.length };
  if (arabic.length < minimum || arabic.length !== transliteration.length || arabic.length !== english.length ||
      arabic.some((value, index) => !value || !transliteration[index] || !english[index])) {
    throw new Error(id + ' source phrase columns are incomplete or misaligned: ' + JSON.stringify(counts));
  }
  return counts;
}
function importStackedRows($, id, minimum) {
  // Duas.org's responsive pages put Arabic as text between h6 blocks;
  // each following h6 contains an italic transliteration and English meaning.
  const firstTransliteration = $('i').filter((_, node) => /[a-z]{3}/i.test($(node).text())).first();
  if (!firstTransliteration.length) throw new Error(id + ' has no transliteration phrase nodes.');
  const container = firstTransliteration.parent().parent();
  const rows = [];
  let pendingArabic = '';
  for (const node of container.contents().toArray()) {
    if (node.type === 'text') {
      const value = normalize(node.data);
      if (/[\\u0600-\\u06FF]/u.test(value)) pendingArabic = normalize(pendingArabic + ' ' + value);
      continue;
    }
    if (node.tagName?.toLowerCase() !== 'h6') continue;
    const transliteration = normalize($(node).find('i').first().text());
    if (!transliteration || !pendingArabic) continue;
    const english = normalize($(node).clone().find('i').remove().end().text());
    if (english) {
      rows.push({ arabic: pendingArabic, transliteration, english });
      pendingArabic = '';
    }
  }
  if (rows.length < minimum) throw new Error(id + ' stacked phrase parser found too few aligned rows: ' + rows.length);
  return rows;
}
function importParagraphRows($, id, minimum) {
  // Current Duas.org pages render a source phrase as Arabic paragraph,
  // transliteration heading, then English meaning paragraph.
  const blocks = $('p, h6').toArray().map(node => ({
    tag: node.tagName.toLowerCase(),
    text: normalize($(node).text())
  })).filter(block => block.text);
  const rows = [];
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].tag !== 'p' || !/[\u0600-\u06FF]/u.test(blocks[i].text)) continue;
    const transliteration = blocks.slice(i + 1).find(block => block.tag === 'h6');
    const english = blocks.slice(i + 1).find(block => block.tag === 'p' && !/[\u0600-\u06FF]/u.test(block.text));
    if (transliteration && english) {
      rows.push({ arabic: blocks[i].text, transliteration: transliteration.text, english: english.text });
    }
  }
  if (rows.length < minimum) {
    const leaves = $('body *').toArray().filter(node => $(node).children().length === 0)
      .map(node => ({ tag: node.tagName, className: $(node).attr('class') || '',
        text: normalize($(node).text()).slice(0, 180) }))
      .filter(node => node.text)
      .slice(0, 120);
    const tables = $('tr').slice(0, 8).toArray().map(row => $(row).find('td').toArray().map(cell => ({
      text: normalize($(cell).text()).slice(0, 140),
      html: ($(cell).html() || '').slice(0, 260)
    })));
    const images = $('img').slice(0, 25).toArray().map(node => ({
      alt: $(node).attr('alt') || '', title: $(node).attr('title') || '',
      src: ($(node).attr('src') || '').slice(0, 120)
    }));
    const ancestry = [];
    let current = $('i').filter((_, node) => /allahumma/i.test($(node).text())).first();
    for (let depth = 0; depth < 6 && current.length; depth++, current = current.parent()) {
      ancestry.push({ tag: current[0].tagName, className: current.attr('class') || '',
        text: normalize(current.text()).slice(0, 900), html: (current.html() || '').slice(0, 1400) });
    }
    console.log(id + ' DOM leaf diagnostics: ' + JSON.stringify({ leaves, tables, images, tableCount: $('tr').length, ancestry }));
    throw new Error(id + ' paragraph parser found too few aligned rows: ' + rows.length);
  }
  return rows;
}
function importTableRows($, id, minimum) {
  const rows = [];
  $('tr').each((_, row) => {
    const cells = $(row).find('td').toArray().map(cell => normalize($(cell).text()));
    if (cells.length < 3) return;
    const arabicIndex = cells.findIndex(value => /[\u0600-\u06FF]/u.test(value));
    if (arabicIndex < 0) return;
    const arabic = cells[arabicIndex];
    const remaining = cells.filter((_, index) => index !== arabicIndex);
    // Duas.org's Hadith-e-Kisa desktop table is ordered English | transliteration | Arabic.
    // Identify transliteration by its compact romanized form; preserve the other cell as English.
    const transliteration = remaining.find(value => value.length < 180 && /[a-z]/i.test(value) &&
      /(?:[A-Z]{3,}|[āīūʿḥṣṭḍẓ]|\\b(?:ya|wa|al|allah|rasul)\\b)/i.test(value));
    const english = remaining.find(value => value !== transliteration);
    if (arabic && transliteration && english) rows.push({ arabic, transliteration, english });
  });
  if (rows.length < minimum) throw new Error(id + ' table parser found too few aligned rows: ' + rows.length);
  return rows;
}
async function importTawassul() {
  const url = 'https://www.duas.org/tawassul.htm';
  const $ = await fetchSource(url);
  let arabic = values($, 'a1');
  let transliteration = values($, 't2');
  let english = values($, 't1');
  let counts;
  let records;
  if (arabic.length && arabic.length === transliteration.length && arabic.length === english.length) {
    counts = assertAlignedSource('Dua Tawassul', arabic, transliteration, english, 150);
    records = arabic.map((text, index) => record(index + 1, text, transliteration[index], english[index], index + 1));
  } else {
    const rows = importStackedRows($, 'Dua Tawassul', 150);
    counts = { arabic: rows.length, transliteration: rows.length, english: rows.length };
    records = rows.map((row, index) => record(index + 1, row.arabic, row.transliteration, row.english, index + 1));
  }
  return {
    id: 'dua-tawassul', title: 'Dua Tawassul', arabicTitle: 'دُعَاءُ التَّوَسُّل',
    description: 'The supplication of seeking nearness to Allah through the Prophet and the Ahl al-Bayt (عليهم السلام).',
    group: 'Core Duas', order: 35,
    source: sourceMeta('Duas.org — Dua Tawassul (Arabic, transliteration and English)', url),
    attribution: 'Arabic text, transliteration and English phrase meanings are aligned to the individual phrase rows on Duas.org. ' + sourceTerms + ' ' + sourceCaveat,
    sourceStatus: 'imported-review-required', sourcePairCount: counts.arabic,
    storageChunkSize: 30,
    segmentationMethod: 'One Duas.org Arabic phrase row per recitation segment; transliteration and English meaning remain aligned to that exact source row.',
    records
  };
}
async function importHadithKisa() {
  const url = 'https://www.duas.org/hadis-e-kisa.html';
  const preferred = await fetchSource(url);
  let rows = [];
  const arabic = values(preferred, 'a1');
  const transliteration = values(preferred, 't2');
  const english = values(preferred, 't1');
  if (arabic.length >= 80 && arabic.length === transliteration.length && arabic.length === english.length) {
    rows = arabic.map((text, index) => ({
      arabic: text, transliteration: transliteration[index], english: english[index]
    }));
  } else {
    try {
      rows = importTableRows(preferred, 'Hadith al-Kisa', 80);
    } catch {
      // The requested mobile page remains the primary editorial reference.
      // The desktop table is the same Duas.org reading rendered as aligned
      // Arabic/transliteration/English phrase rows; use it for extraction
      // only if the mobile page's markup is not machine-readable.
      try {
        const desktop = await fetchSource('https://www.duas.org/hadis-kisa-desktop.htm');
        rows = importTableRows(desktop, 'Hadith al-Kisa desktop table', 80);
      } catch {
        const presentation = await fetchSource('https://www.duas.org/ppt/hadis-e-kisa.htm');
        rows = importParagraphRows(presentation, 'Hadith al-Kisa presentation', 80);
      }
    }
  }
  if (rows.length < 80 || rows.some(row => !row.arabic || !row.transliteration || !row.english)) {
    throw new Error('Hadith al-Kisa source did not yield at least 80 complete aligned phrase rows.');
  }
  const records = rows.map((row, index) => record(index + 1, row.arabic, row.transliteration, row.english, index + 1));
  return {
    id: 'hadith-al-kisa', title: 'Hadith al-Kisa (Hadith-e-Kisa)', arabicTitle: 'حَدِيثُ الْكِسَاءِ',
    description: 'The narration of the Cloak, related from Lady Fatimah al-Zahra (عليها السلام) and transmitted through Jabir ibn Abd Allah al-Ansari.',
    group: 'Core Duas', order: 36,
    source: { ...sourceMeta('Duas.org — Hadith al-Kisa (Arabic, English and phrase alignment)', url),
      crossReference: 'https://www.duas.org/ppt/hadis-e-kisa.htm; https://www.duas.org/pdfs/hadiskisa.pdf',
      editorialReference: url },
    attribution: 'Arabic phrase boundaries and aligned English meanings are imported from the user-specified Duas.org Hadith al-Kisa page. The readable presentation is used only as a markup fallback if the primary page does not expose aligned phrase columns. ' + sourceTerms + ' ' + sourceCaveat,
    sourceStatus: 'imported-review-required', sourcePairCount: records.length,
    storageChunkSize: 30,
    segmentationMethod: 'One Duas.org source phrase row per recitation segment; Arabic, transliteration and English remain aligned to the same source row.',
    records
  };
}
async function importZiyaratAlqama() {
  const url = 'https://www.duas.org/ziyarat-imam-hussain-ashura.html';
  const $ = await fetchSource(url);
  let arabic = values($, 'a1');
  let transliteration = values($, 't2');
  let english = values($, 't1');
  if (arabic.length < 80 || arabic.length !== transliteration.length || arabic.length !== english.length) {
    let rows;
    try {
      rows = importTableRows($, 'Ziyarat Ashura / Alqama', 80);
    } catch {
      try {
        rows = importStackedRows($, 'Ziyarat Ashura / Alqama', 80);
      } catch {
        rows = importParagraphRows($, 'Ziyarat Ashura / Alqama', 80);
      }
    }
    arabic = rows.map(row => row.arabic);
    transliteration = rows.map(row => row.transliteration);
    english = rows.map(row => row.english);
  }
  const counts = assertAlignedSource('Ziyarat Ashura / Alqama', arabic, transliteration, english, 80);
  const records = arabic.map((text, index) => record(index + 1, text, transliteration[index], english[index], index + 1));
  return {
    id: 'ziyarat-alqama', title: 'Ziyarat Alqama (Ziyarat Ashura)', arabicTitle: 'زيارة عاشوراء',
    description: 'Ziyarat Ashura presented with the Alqama ibn Muhammad al-Hadrami narration context. Distinct from Dua Alqama (Safwan).',
    group: 'Karbala visitations', order: 20,
    source: { ...sourceMeta('Duas.org — Ziyarat Ashura (Alqama narration)', url),
      crossReference: 'https://www.duas.org/alqama.htm',
      editorialReference: url },
    attribution: 'Arabic text, transliteration and English phrase meanings are aligned to the phrase rows on Duas.org. The narration context identifies Alqama ibn Muhammad al-Hadrami. This is the Ziyarat, not the separate Dua Alqama (Safwan). ' + sourceTerms + ' ' + sourceCaveat,
    sourceStatus: 'imported-review-required', sourcePairCount: counts.arabic,
    storageChunkSize: 30,
    segmentationMethod: 'One Duas.org Arabic phrase row per recitation segment; transliteration and English meaning remain aligned to that exact source row.',
    records
  };
}

const alqama = await importAlqama();
const tawassul = await importTawassul();
const kisa = await importHadithKisa();
const ziyaratAlqama = await importZiyaratAlqama();
const nahiya = await importNahiya();
await writeFile('data/duas/source/dua-alqama.json', JSON.stringify(alqama, null, 2) + '\n');
await writeFile('data/duas/source/dua-tawassul.json', JSON.stringify(tawassul, null, 2) + '\n');
await writeFile('data/duas/source/hadith-al-kisa.json', JSON.stringify(kisa, null, 2) + '\n');
await writeFile('data/ziyarats/source/ziyarat-alqama.json', JSON.stringify(ziyaratAlqama, null, 2) + '\n');
await writeFile('data/ziyarats/source/ziyarat-nahiya.json', JSON.stringify(nahiya, null, 2) + '\n');
console.log(JSON.stringify({
  imported: [
    { id: alqama.id, records: alqama.records.length, sourcePairs: alqama.sourcePairCount },
    { id: tawassul.id, records: tawassul.records.length, sourcePairs: tawassul.sourcePairCount },
    { id: kisa.id, records: kisa.records.length, sourcePairs: kisa.sourcePairCount },
    { id: ziyaratAlqama.id, records: ziyaratAlqama.records.length, sourcePairs: ziyaratAlqama.sourcePairCount },
    { id: nahiya.id, records: nahiya.records.length, sourcePairs: nahiya.sourcePairCount }
  ],
  termsUrl: TERMS_URL,
  sourceStatus: 'imported-review-required'
}, null, 2));
