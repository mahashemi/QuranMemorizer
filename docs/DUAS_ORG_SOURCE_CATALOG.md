# Duas.org source catalogue

Primary cross-check and discovery catalogue for the Dua and Ziyarat reading library: https://www.duas.org/

The library follows a source-first segmentation rule: when a reading is sourced from the structured [Thaqalayn public-page dataset](https://github.com/adeeb10abbas/shia-library-json) (CC0 1.0 Universal), preserve each Thaqalayn source record as one recitation group and do not heuristically split it. When a reading is sourced from Duas.org, preserve its own phrase/line boundaries and keep Arabic, transliteration and meaning aligned to those rows. Preserve the exact source-page URL and provenance on every reading. A source import is not, by itself, independent scholarly verification against a printed edition.

Duas.org explicitly asks reusers to extend due credit. Preserve a source link and attribution on every imported reading. Keep source text, transliteration, and translation as separate fields; never silently normalize or rewrite the Arabic source. Record edition/variant notes when multiple versions are offered.

## Initial requested readings

| Collection | Reading ID | Duas.org source |
|---|---|---|
| Duas | dua-kumayl | https://www.duas.org/kumayl-desktop.htm (line-by-line Arabic, transliteration, English); https://www.duas.org/ereaderpdfs/Kumayl2.pdf |
| Duas | dua-nudba | https://www.duas.org/dua-nudbah.html |
| Duas | dua-ahad | https://www.duas.org/dua-ahad.html; https://www.duas.org/ereaderpdfs/Ahad2.pdf |
| Duas | dua-jawshan-kabir | https://www.duas.org/mobile/ramadan-dua-jawshan-kabeer.html |
| Duas | dua-alqama | https://www.duas.org/alqama.htm (Dua Alqama / Safwan) |
| Duas | dua-tawassul | https://www.duas.org/tawassul.htm; https://www.duas.org/ppt/Dua_Tawassul_Eng_Urdu_Hindi.pdf |
| Duas | hadith-al-kisa | https://www.duas.org/hadis-e-kisa.html; https://www.duas.org/ppt/hadis-e-kisa.htm; https://www.duas.org/pdfs/hadiskisa.pdf |
| Duas | sahifa-sajjadiya | https://www.duas.org/sajjadiya/sajjadiya-desktop-index.htm; individual supplications are linked from the index |
| Ziyarats | ziyarat-nahiya | https://www.duas.org/ziaratnahiya.htm; https://www.duas.org/pdfs/ziarat%20nahiya2.pdf |
| Ziyarats | ziyarat-ashura | https://www.duas.org/ashura/z_ashura.htm; https://www.duas.org/ereaderpdfs/ziarat_ashura3.pdf |
| Ziyarats | ziyarat-alqama | https://thaqalayn.net/duas/ziyarat-ashura (selected text and source-defined phrase groups); https://www.duas.org/ziyarat-imam-hussain-ashura.html (supplementary Alqama narration context). The app deliberately keeps the Thaqalayn edition and its 74 source groups; no edition replacement or OCR transcription is required.
| Ziyarats | ziyarat-jamia-kabira | https://www.duas.org/ziyarat-jamia-kabira.html |

## Related indexes

- Main Dua index: https://www.duas.org/index.htm
- Ziyarat index: https://www.duas.org/ziyarat.html
- Iraq Ziyarat index: https://www.duas.org/ziyaratiraq.htm
- Sahifa Sajjadiya index: https://www.duas.org/sajjadiya/sajjadiya-desktop-index.htm

## Import and verification requirements

1. Import full source text only; do not treat an index, commentary, audio transcript excerpt, or a partial PDF extraction as a complete reading.
2. Keep recitation boundaries meaningful: prefer full stops and clear sentence endings, use commas/semicolons for natural pauses, and split at وَ only when it introduces a distinct phrase. A recitation record is never an arbitrary storage slice. Generated storage chunks default to 30 complete records (configurable 1–250) and remain independent of recitation boundaries.
3. Preserve Arabic exactly as published, including diacritics and punctuation. Store transliteration and translation separately when present.
4. Record the source URL and any edition/translation attribution with each reading.
5. For Sahifa Sajjadiya, import all supplications and the fifteen Munajat as distinct, named readings; do not create a summary in place of the full text.
6. Validate source pair counts where the source exposes aligned pairs, first/last passages, sequence continuity, Arabic and available translation presence, and text continuity against the source before marking a reading complete. Include transliteration only when a complete, aligned source has been checked; never invent it to satisfy a schema.
7. Do not change any existing Quran JSON files.


## Import status (2026-11-27)

The following complete source records have been imported to the PR #28 feature branch from the CC0 Thaqalayn dataset. They are **imported, not yet independently reviewed or approved as verified editions**.

| Reading | Source pairs | Recitation records | Storage chunks |
|---|---:|---:|---:|
| Dua Kumayl | 250 | 126 | 5 |
| Dua Nudba | 222 | 158 | 6 |
| Ziyarat Ashura | 140 | 74 | 3 |
| Ziyarat Jamia Kabira | 412 | 162 | 6 |

Source repository commit: `075fe2e9d050bb40bd8147ed516d3592046ebc33`. Each source JSON retains the original source page, CC0 license metadata, source pair range for each recitation record, Arabic, transliteration, and English translation. Review the Arabic, punctuation, translation alignment, and completeness against the linked source pages before marking any reading verified.

Imported on the feature branch: Dua Ahad, Dua Jawshan Kabir, Dua Alqama (Safwan; 191 recitation segments), Ziyarat Nahiya al-Muqaddasa (481 recitation segments), all 54 individually named Sahifa supplications, and all 15 individually named Munajat. PR #53 re-imports three readings into the Dua library directly from Duas.org: Dua Alqama (Safwan) (191 phrase records), Dua Tawassul (169 phrase records), and Hadith al-Kisa (114 phrase records). Each has aligned Arabic, transliteration and English meanings, one source phrase per repeatable segment, and regenerated offline chunks. All three remain `imported-review-required` pending human editorial review. Ziyarat Alqama remains 74 Thaqalayn source records and 174 generated recitation lines. Duas.org's 146-page Ziyarat Ashura PDF is scanned; a spot-check reveals an opening-sequence variant difference from the current Thaqalayn text. OCR is not sufficiently reliable for sacred Arabic recitation text, so the app does not claim Duas.org phrase-level alignment or silently substitute OCR. The complete Duas.org edition requires manual transcription and variant reconciliation. Urdu and Persian translations remain pending where no complete aligned source is available.


## Reuse terms and editorial caveat

Duas.org states on its [About Us page](https://www.duas.org/mobile/about-us.html) that its content may be freely used and appreciates a reference to the site. The same page warns that Arabic text, punctuation, transliteration and translations may contain errors, and that verifying authenticity or chains of narrators is beyond its scope. The importer preserves this attribution and keeps all newly imported Duas.org readings review-required until source-level editorial verification is complete.

For Ziyarat Nahiya, the online source separates Arabic, transliteration and English into phrase-level rows. Two split rows were joined to maintain alignment: the English continuation at source pairs 99–100 was appended to the preceding translation, and the Arabic-only continuation at 421–422 was appended to the preceding Arabic phrase (its transliteration and English translation already covered both rows). The final Arabic-only chain-of-transmission note is not part of the recitation and is excluded. This yields 481 repeatable recitation segments covering 483 source phrase rows. Dua Alqama contains 191 aligned phrase rows and is kept as a separate Dua, not appended to Ziyarat Ashura. The catalogue order is explicit: Kumayl (10), Nudba (20), Ahad (30), Tawassul (35), Hadith al-Kisa (36), Jawshan Kabir (40), and Dua Alqama / Safwan (50); Ziyarat Ashura (10), Alqama-narration alias (11), Jamia Kabira (20), and Nahiya (30).


## Reproducing the two phrase imports

The source importer is retained at `scripts/import-duas-org-readings.mjs`. To refresh the two source files and regenerate offline manifests/chunks manually:

```sh
npm install --no-save --no-package-lock cheerio@1.1.2
node scripts/import-duas-org-readings.mjs
node scripts/build-readings.mjs
npm test
```

The importer intentionally checks the Duas.org HTML phrase counts and the two split-row positions before writing any file. If the source page changes, it stops rather than silently misaligning Arabic, transliteration and English.


## Additional source notes — 2026-12-25

- **Dua Tawassul:** Arabic, transliteration and English phrase boundaries: [Duas.org Tawassul page](https://www.duas.org/tawassul.htm) and [Duas.org phrase-by-phrase PDF](https://www.duas.org/ereaderpdfs/Tawassul.pdf). The multilingual PDF includes Urdu; the app currently omits Urdu until complete phrase alignment is independently checked. The source's attribution/history notes are preserved in the source JSON.
- **Hadith al-Kisa:** Use the user-specified [Duas.org Hadith al-Kisa page](https://www.duas.org/hadis-e-kisa.html), alongside the [readable Duas.org presentation](https://www.duas.org/ppt/hadis-e-kisa.htm) and [Arabic/English PDF](https://www.duas.org/pdfs/hadiskisa.pdf). The 114 imported phrase rows now keep Arabic, transliteration and English meanings in their correct columns. Urdu remains pending phrase alignment in the app.
- **Ziyarat Alqama:** The app uses the [Thaqalayn CC0 Ziyarat Ashura text](https://thaqalayn.net/duas/ziyarat-ashura) and preserves its 74 source-defined recitation groups. The [Duas.org page](https://www.duas.org/ziyarat-imam-hussain-ashura.html) is supplementary narration context only. No replacement with the scanned Duas.org edition is planned. This is not the separate Dua Alqama (Safwan).
- Dua Alqama, Dua Tawassul and Hadith al-Kisa use Duas.org phrase rows and regenerated chunks; each remains review-required.
- Dua Nudba, Ziyarat Ashura / Ziyarat Alqama and the other Thaqalayn-sourced readings preserve their original Thaqalayn source groups. Dua Nudba has 222 source groups; Ziyarat Ashura / Alqama has 74. The builder no longer heuristically splits these source groups.


## Merge / deployment status — 2026-12-25

PR #47 is merged into `main` at `10f04d7e2edd1f49748bd9e670103e80fc0fc518`. Its latest PR web validation [51814574567](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814574567) and Android APK [51814574557](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814574557) passed. Main web validation [51814880354](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814880354) and GitHub Pages deployment [51814880376](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814880376) succeeded. Main Android APK [51814880281](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814880281) passed and produced artifact `QuranMemorizer-Android-debug-v1.0.1`. All newly imported texts remain review-required.


## PR #53 source and validation update — 2026-12-25

- Dua Alqama (Safwan): 191 Duas.org phrase rows; Arabic, transliteration and English remain aligned.
- Dua Tawassul: 169 Duas.org phrase rows; Arabic, transliteration and English remain aligned.
- Hadith al-Kisa: 114 Duas.org phrase rows; the exact user-requested `https://www.duas.org/hadis-e-kisa.html` is the primary reference.
- Dua Nudba: Thaqalayn.com and the legacy Thaqalayn.net URL show the same 222 numbered verses; the source file now preserves all 222 as individual recitation groups. The previous 158 records had incorrectly combined adjacent numbered pairs.
- Ziyarat Alqama: existing Thaqalayn Ziyarat Ashura edition retained, with 74 source groups and 74 recitation groups. Duas.org remains supplementary narration context only; no edition replacement or OCR transcription is required.
- The shared builder now preserves source-record boundaries for every Thaqalayn and Duas.org reading, including the 54 Thaqalayn Sahifa supplications, Duas.org Munajat, and Ziyarat Nahiya. The Sibtayn-sourced Jawshan entry remains governed by its existing source grouping.
- Offline chunks have been regenerated and the complete `npm test` suite passed in the regeneration workflow.

PR #53 now follows the user's source-selection rule: preserve Thaqalayn's source splits where Thaqalayn is the source; otherwise preserve Duas.org phrase/line boundaries. The remaining web and Android CI checks are being run on the generated-data commit.


## Source-defined segmentation policy

- **Thaqalayn:** one recitation group per source record, preserving the dataset's grouping and source-pair ranges. This applies to Dua Kumayl, Dua Nudba, the imported Sahifa supplications, Ziyarat Ashura / Alqama, and Ziyarat Jamia Kabira.
- **Duas.org:** preserve its phrase/line rows where available, keeping Arabic, transliteration and English meaning aligned. This applies to Dua Alqama (Safwan), Dua Tawassul and Hadith al-Kisa.
- Generated storage chunks (currently 30 records each) are a storage concern only and must never redefine recitation boundaries.


## Comparing multiple Thaqalayn presentations

For the same text, compare the actual wording/edition and numbered source-unit count across available Thaqalayn pages. Select the matching presentation with the greater number of meaningful source splits, and preserve each numbered unit separately. Do not count a redirect as a second independent edition. If Thaqalayn is not the selected source, preserve Duas.org's own phrase/line boundaries.
