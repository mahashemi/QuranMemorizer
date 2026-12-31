# Product requirements: learning modes, navigation, and recitation practice

**Status:** Proposed requirements; implementation is tracked separately.  
**Scope:** Product behaviour and acceptance criteria for the next QuranMemorizer development phase.  
**Non-goal:** This document does not authorize a broad visual redesign or premature implementation of the Hifz assessment engine.

## 1. Product direction

QuranMemorizer should support three clearly distinguished ways of engaging with Qur'an text:

1. **Reading** — read and listen without being pushed into a practice workflow.
2. **Tamreen (practice)** — deliberately practise recitation, listen to a reference, record attempts, compare and revisit.
3. **Hifz Test (memorization assessment)** — retrieve memorized passages without looking at the text, then check and review. This is a future capability; the first navigation release may show a clearly labelled coming-later destination, but must not imply that assessment is already available.

The modes should share canonical Qur'an content, audio services, recording infrastructure and reading-position identity where appropriate. Their interfaces and learning goals must remain distinct.

The application also continues to serve the wider content areas: Duas, Ziyarats and Hadith. These are not additional learning modes and should remain discoverable through the common navigation.

## 2. Learning and psychological design principles

The product should use evidence-informed learning practices. It must not claim that a particular UI is psychologically proven to work for every learner, and it must not equate engagement metrics with learning.

### 2.1 Core principles

- **Retrieval practice:** invite learners to recall or recite before revealing the answer when the activity is explicitly a test or recall exercise.
- **Spaced review:** make it easy to revisit material after a delay and to resume earlier practice. Do not require a rigid streak.
- **Manageable practice units:** allow practice at whole-Ayah and meaningful phrase levels; word-level help is optional and must not become a compulsory obstacle.
- **Timely, actionable feedback:** help the learner identify what to repeat or compare. Do not provide a correctness score unless the underlying assessment is validated for the relevant skill.
- **Autonomy and competence:** let learners choose a passage, reciter, practice length and whether to review recordings. Use encouraging, neutral language.
- **Low-friction return:** preserve last position and useful history so a learner can continue without reconstructing their previous session.
- **Private progress:** personal recordings and progress are private by default. No public leaderboard, social comparison or shame-based error treatment.

### 2.2 Avoid

- Public rankings, competitive leaderboards or punitive streak-loss messages.
- Red/green correctness claims that are not supported by reliable assessment.
- Treating speech-to-text output as proof of correct Arabic pronunciation or Tajweed.
- Mandatory accounts, cloud upload or AI processing for ordinary reading and practice.
- Overloading the learner with every advanced control at the beginning.

### 2.3 Evidence base to inform design (not a guarantee)

- Roediger, H. L. & Karpicke, J. D. (2006), *Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention*, Psychological Science.
- Cepeda, N. J. et al. (2006), *Distributed Practice in Verbal Recall Tasks: A Review and Quantitative Synthesis*, Psychological Bulletin.
- Dunlosky, J. et al. (2013), *Improving Students' Learning With Effective Learning Techniques*, Psychological Science in the Public Interest.
- Hattie, J. & Timperley, H. (2007), *The Power of Feedback*, Review of Educational Research.
- Ryan, R. M. & Deci, E. L. (2000), *Self-Determination Theory and the Facilitation of Intrinsic Motivation, Social Development, and Well-Being*, American Psychologist.

These sources support learning principles such as retrieval, distributed practice, useful feedback and learner autonomy. They do not validate this specific app design; the app should be evaluated with real learners and accessibility/usability testing.

## 3. Information architecture

### 3.1 Home

The home screen is the welcoming landing page and must provide three prominent, understandable destinations:

- Reading
- Tamreen
- Hifz Test (labelled "Coming later" until implemented)

The existing Sanctuary visual identity and existing home content should be retained unless a focused usability change is necessary. Do not replace the homepage wholesale.

### 3.2 Global navigation

A common application header and navigation entry point must be available across all primary screens, including the home screen, catalogues and reading/practice screens.

The header must:
- Include a clearly labelled/accessible hamburger control on compact layouts.
- Include a stable app/home identity and a clear current-section/page title where space permits.
- Keep essential contextual controls in the relevant screen rather than moving every control into the menu.
- Remain visually compact and not obscure reading content.
- Support keyboard, touch, screen readers, visible focus and reduced-motion preferences.
- Avoid duplicate or competing navigation bars.

The navigation drawer/menu must expose:

**Learning**
- Home
- Reading
- Tamreen
- Hifz Test (coming later until implemented)

**Libraries**
- Qur'an catalogue
- Duas
- Ziyarats
- Hadith / daily Hadith entry point (where supported by the current app)

**Personal**
- Favourites
- My Recordings
- Recent Activity / Continue

**Application**
- Settings

If a destination does not yet have a functional screen, it must be clearly labelled as unavailable/coming later and must not lead to a dead or misleading route.

### 3.3 Shared navigation behaviour

- The current section is visually identifiable.
- Navigation between Reading, Tamreen and other libraries is predictable.
- Back navigation, browser history, deep links and refreshes continue to work.
- Switching a content library must not silently change the learner's saved position in another library.
- A user can reach favourites and recordings without first reopening the originating Surah or passage.
- Navigation must not interrupt active recording without an explicit confirmation or safe preservation of the recording state.
- Search remains available as a cross-library entry point where supported.

## 4. Reading mode

Reading is for uninterrupted reading and listening.

Required behaviour:
- Open the Qur'an catalogue and select a Surah/Ayah.
- Display Arabic text and configured translations/transliteration according to existing preferences.
- Play the selected reciter and use the existing playback controls.
- Preserve reader typography, theme and playback preferences.
- Bookmark/favourite a passage and resume the last reading position.
- Keep recording controls out of the primary reading experience unless the user explicitly enters a practice/recording action.

Acceptance:
- A learner can enter Reading from Home or global navigation.
- Reading navigation does not accidentally enter Tamreen.
- Existing Quran, Dua and Ziyarat reading behaviours remain intact.
- Direct Ayah links, refresh and browser back/forward remain functional.

## 5. Tamreen (practice mode)

Tamreen is a guided recitation practice environment, not simply the existing reading screen with a microphone button.

### 5.1 Practice paths

Support a progressive set of practice units:

1. **Whole Ayah** — listen to a reference, record the learner, replay and compare.
2. **Meaningful phrase** — practise a curated phrase within an Ayah, with clear phrase boundaries.
3. **Word assistance** — optional focused listening/recall support where data and UX justify it.

Whole-Ayah practice should be the simplest entry point. Phrase practice should be the main guided path as curated segmentation becomes available. Word-level practice must remain optional.

### 5.2 Listen, record and compare

- The learner can choose an available reference reciter (initially use the reciters actually bundled/available in the app; do not promise an unavailable recording).
- The learner can listen to the reference, record their own attempt, replay it and compare in a simple sequential A/B flow.
- Offer reference → learner, learner → reference and reference → learner → reference sequences.
- Do not mix teacher and learner tracks simultaneously by default.
- Allow repeat and playback-speed controls without changing the original recording.
- Provide clear recording, saved, playback and error states.
- A recording must never be silently overwritten. Each saved take has a unique identity; deletion is explicit.
- A learner can mark a preferred/best take, add a private note and revisit previous attempts.
- Changing the selected reference reciter must not alter or delete learner recordings.
- Existing recording archive/export/import behaviour must remain compatible.

### 5.3 Learner experience

- Begin with a clear next action rather than a dense control panel.
- Use calm, encouraging copy. Do not shame mistakes or imply that a learner has failed.
- Keep children and first-time learners in a simple flow; make advanced controls progressively discoverable.
- Keep practice optional and self-paced; no mandatory daily streak.
- Store recordings privately on-device by default. Make export and storage location understandable.

### 5.4 Future feedback

Waveforms, alignment and automated pronunciation assistance may be explored later. Any pronunciation or Tajweed assessment must be evaluated with qualified recitation experts and representative learner recordings before it can make correctness claims. Speech recognition alone is not sufficient.

## 6. Hifz Test (future phase)

Hifz Test is a distinct retrieval/recall activity. It is not a synonym for Tamreen.

Future requirements:
- Select a Surah, Ayah range or defined memorization portion.
- Hide the Arabic text before the recall attempt.
- Let the learner recite or type/mark their attempt only where the interaction is appropriate; voice recording is the natural primary path.
- Reveal the source text after the attempt for self-checking.
- Allow the learner to mark the passage as needs-review / comfortable, without presenting unvalidated machine grading.
- Support later spaced revisit and private progress history.
- Preserve learner dignity: no public scoreboards, punitive messages or forced streaks.

Initial release requirement:
- Hifz Test may appear in Home and global navigation as "Coming later".
- It must not open a nonfunctional route or imply that an assessment engine is available.
- Do not build the full test engine in the navigation PR.

## 7. Personal areas

### 7.1 Favourites

- One consistent favourites destination for bookmarked Qur'an passages and supported collection readings.
- Preserve the source content identity and open the item directly.
- Empty state explains how to add a favourite.

### 7.2 My Recordings

- A global destination for learner-owned recordings across supported reading domains.
- List recording metadata before loading audio; fetch/play audio on demand.
- Group and label recordings by content, passage and date.
- Support replay, compare, notes, favourite/best take, explicit deletion and export where implemented.
- Explain whether the recording is stored in app-private storage or a user-selected phone folder.
- Do not imply that a file is externally accessible unless it has actually been saved to an accessible location and verified.

### 7.3 Recent Activity / Continue

- Provide a low-pressure way to resume the last reading or practice.
- Keep reading position and practice history distinct.
- Do not turn activity into a competitive score or mandatory streak.

## 8. Android system status-bar and safe-area requirements

The app must respect Android system UI insets so the application header and navigation drawer do not draw underneath the status bar, notification icons or camera cutout.

PR #69 added an Android-only safe-area treatment. The change must be verified in the actual installed Android build; a merged PR or passing web test is not sufficient to claim the device issue is resolved.

Acceptance:
- Status-bar time, notification, network and battery icons remain unobstructed.
- Header content begins below the top system inset.
- The navigation drawer and overlays use the same safe-area treatment.
- No arbitrary fixed top margin is used as a substitute for system insets.
- Browser layouts and iOS are not unintentionally shifted by Android-only handling.
- Validate on at least one physical Android device with a camera cutout/punch-hole and, if available, a second device with a different status-bar configuration.
- Check portrait and landscape, app launch, drawer open/close, home, reader and settings.
- Record the device/Android version and build tested in the PR.

## 9. Accessibility, responsive design and visual consistency

- Mobile-first layout with comfortable touch targets.
- Semantic buttons and links with accessible names and states.
- Keyboard navigation and visible focus on web.
- Screen-reader labels for icon-only actions.
- Adequate contrast in Dark Green and Light themes.
- Text scaling must not clip or hide essential controls.
- Respect reduced-motion settings.
- The header must not consume excessive vertical space, particularly on small screens.
- Reading text must remain the visual priority within reading and practice screens.

## 10. Data, privacy and compatibility

- Preserve the canonical Quran content and current chunk/manifests pipeline.
- Reuse existing recording/storage/archive abstractions; do not introduce a parallel storage system without a demonstrated need.
- Do not silently overwrite existing recordings during migration or new practice flows.
- Keep teacher reference audio separate from user-owned recordings.
- Preserve existing deep-link formats and content identities.
- No mandatory account or cloud upload for core reading/practice.
- Any user-visible storage-folder integration must use supported Android storage APIs and explain permissions and fallback behaviour.
- Existing browser and Android recording data must be preserved through upgrades.

## 11. Delivery phases and task order

### Phase A — Requirements and baseline
- [ ] Add this product requirements document and align the roadmap/task tracker.
- [ ] Audit actual routes, current drawer/header coverage and responsive layouts.
- [ ] Audit Android safe-area implementation from PR #69 and record physical-device acceptance as pending until tested.

### Phase B — Global application shell and navigation
- [ ] Implement a consistent responsive header across Home, catalogues and reading surfaces.
- [ ] Make the hamburger/drawer available from every primary screen.
- [ ] Add the three learning-mode destinations and correct current-section state.
- [ ] Add global links for Favourites, My Recordings, Recent Activity and Settings.
- [ ] Keep Duas, Ziyarats and Hadith discoverable.
- [ ] Preserve existing routes, deep links, back/forward and active reading state.
- [ ] Verify safe-area behaviour on Android and prevent regression in browser layouts.

### Phase C — Reading and Tamreen foundations
- [ ] Confirm Reading remains a focused read/listen experience.
- [ ] Establish a distinct Tamreen entry and practice state.
- [ ] Implement unique recording attempts and history without overwriting old takes.
- [ ] Add reference/learner sequential comparison.
- [ ] Add phrase practice using reviewed, meaningful segmentation.
- [ ] Improve user-visible recording organization/export and storage transparency.

### Phase D — Progress and later Hifz Test
- [ ] Add private, useful recent activity and revisit support.
- [ ] Design and implement Hifz Test retrieval flow as a separate feature.
- [ ] Validate any automated assessment with qualified experts before correctness claims.

## 12. Definition of done

A task is complete only when:
- Its acceptance criteria are met.
- Relevant automated tests pass.
- Web build and Android build pass for app changes.
- Existing Reading, Duas, Ziyarats, recording, archive and deep-link behaviour is regression-tested.
- Physical-device-only behaviour is explicitly marked pending unless actually tested on a device.
- The roadmap and PR tracker are updated with the PR, validation links and any remaining manual acceptance.

## 13. Product and research references

The references in section 2 are a starting point for design decisions, not proof of the effectiveness of this specific product. Future usability evaluation should include children with appropriate supervision, adult beginners and experienced reciters, with consent and privacy safeguards.
