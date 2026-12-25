# Duas.org source catalogue

Primary cross-check and discovery catalogue for the Dua and Ziyarat reading library: https://www.duas.org/

Some complete texts currently imported into the feature branch use the structured [Thaqalayn public-page dataset](https://github.com/adeeb10abbas/shia-library-json), which declares CC0 1.0 Universal. Its source URLs point to individual Thaqalayn public pages. Preserve both the exact source-page URL and the dataset license/provenance in every imported reading. Do not assume that a source import has been independently verified against a printed edition.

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
| Duas | hadith-al-kisa | https://www.duas.org/hadis-kisa-desktop.htm; https://www.duas.org/ppt/Hadith_Kisa_Eng_Urdu_Hindi.pdf |
| Duas | sahifa-sajjadiya | https://www.duas.org/sajjadiya/sajjadiya-desktop-index.htm; individual supplications are linked from the index |
| Ziyarats | ziyarat-nahiya | https://www.duas.org/ziaratnahiya.htm; https://www.duas.org/pdfs/ziarat%20nahiya2.pdf |
| Ziyarats | ziyarat-ashura | https://www.duas.org/ashura/z_ashura.htm; https://www.duas.org/ereaderpdfs/ziarat_ashura3.pdf |
| Ziyarats | ziyarat-alqama | https://bythedawn.com/karbala/ziyarat-ashura (Alqama ibn Muhammad al-Hadrami's narration context; the app currently uses the Thaqalayn Ziyarat Ashura edition and exact edition equivalence is unverified) |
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

Imported on the feature branch: Dua Ahad, Dua Jawshan Kabir, Dua Alqama (Safwan; 191 recitation segments), Ziyarat Nahiya al-Muqaddasa (481 recitation segments), all 54 individually named Sahifa supplications, and all 15 individually named Munajat. PR #47 additionally imports Dua Tawassul (15 source groups, 83 recitation lines, 3 chunks) and Hadith al-Kisa (16 source groups, 111 recitation lines, 4 chunks) into the Dua library, plus Ziyarat Alqama (Ziyarat Ashura) (74 source records, 174 recitation lines, 6 chunks) into Ziyarats. The Alqama-narration entry is a separately labelled catalogue entry using the Thaqalayn Ziyarat Ashura text. By the Dawn is cited for narration context only; exact edition equivalence is unverified and requires comparison. These three entries remain `imported-review-required` pending source-level verification. English is included for the two Duas; Urdu translations and transliteration are available in Duas.org PDFs but have not yet been transcribed and phrase-aligned in the app. No Persian translation is included without a dependable complete edition.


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

- **Dua Tawassul:** Arabic and English source edition: [Duas.org](https://www.duas.org/tawassul.htm). The multilingual PDF includes Urdu and transliteration; the app currently omits those fields until their complete phrase alignment is independently checked. The source's attribution/history notes are preserved in the source JSON.
- **Hadith al-Kisa:** Arabic and English source edition: [Duas.org](https://www.duas.org/hadis-kisa-desktop.htm). The page identifies the narration as transmitted from Jabir ibn Abd Allah al-Ansari, who heard Lady Fatimah al-Zahra (a). The multilingual PDF includes Urdu and transliteration; these remain pending phrase alignment in the app.
- **Ziyarat Alqama:** The app label refers to [Ziyarat Ashura as narrated by Alqama ibn Muhammad al-Hadrami](https://bythedawn.com/karbala/ziyarat-ashura). Its recitation text is reused from the [Thaqalayn CC0 dataset](https://github.com/adeeb10abbas/shia-library-json); it is not the separate Dua Alqama (Safwan) and is not presented as a distinct textual recension.
- All three additions remain review-required. The app must not label them verified until Arabic, tashkeel, punctuation, translations and source variants have been checked by a qualified reviewer.


## Merge / deployment status — 2026-12-25

PR #47 is merged into `main` at `10f04d7e2edd1f49748bd9e670103e80fc0fc518`. Its latest PR web validation [51814574567](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814574567) and Android APK [51814574557](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814574557) passed. Main web validation [51814880354](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814880354) and GitHub Pages deployment [51814880376](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814880376) succeeded. Main Android APK [51814880281](https://github.com/mahashemi/QuranMemorizer/actions/runs/51814880281) passed and produced artifact `QuranMemorizer-Android-debug-v1.0.1`. All newly imported texts remain review-required.
