# Reading source segmentation policy

This file is the canonical trigger and documentation for regenerating offline reading chunks after source segmentation rules change.

## Source-first recitation boundaries

When multiple Thaqalayn presentations of the same text are available, compare their numbered units and select the presentation with the greatest number of meaningful splits, after confirming that the underlying wording/edition matches. Preserve every selected unit separately; never collapse adjacent numbered units. The legacy thaqalayn.net address may redirect to thaqalayn.com, so treat redirects as one source, not two independent editions.

- **Thaqalayn public-page dataset:** each source record is one recitation group. Keep that group intact. Do not apply heuristic conjunction or punctuation splitting to Thaqalayn records.
- **Duas.org:** preserve its source phrase/line rows, with Arabic, transliteration and English meaning aligned to the same row. This also applies to the Duas.org-sourced Nahiya text and Munajat entries.
- **Other sources:** retain explicit `preserve_source_line_breaks` metadata when supplied; otherwise use the shared conservative recitation-line builder.
- **Storage chunks:** the 30-record chunk size is only for offline loading. It must never change recitation boundaries.

## Current source examples

- Dua Nudba: Thaqalayn.com and the legacy Thaqalayn.net URL both show the same 222 numbered verses; preserve all 222 as separate recitation groups. The previous 158-record app source had merged adjacent source pairs. (Regression test: canonical URL is thaqalayn.com.)
- Ziyarat Ashura and its Alqama-narration catalogue entry: Thaqalayn, 74 source records / 74 recitation groups.
- Dua Alqama (Safwan): Duas.org phrase rows.
- Dua Tawassul: Duas.org phrase rows.
- Hadith al-Kisa: the user-selected Duas.org page and its phrase rows.

When more than one Thaqalayn edition/page is available for the same text, compare the numbered source units and use the version with the greater number of meaningful source splits, provided the underlying text/edition matches. Never merge those source units in the app. If no Thaqalayn source is used, preserve Duas.org's own phrase/line rows. The reading builder and regression tests enforce this policy. After changing the policy, the GitHub Actions workflow regenerates both Dua and Ziyarat chunks and runs the full test suite. It uses the repository's existing npm-install convention (there is no npm lockfile).
