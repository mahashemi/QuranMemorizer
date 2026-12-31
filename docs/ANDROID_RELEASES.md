# Android signing, releases, and app-store distribution

## Stable app identity and versioning

The Capacitor application ID is `org.quranmemorizer.app`. Keep it unchanged for all ordinary updates and across Google Play, Cafe Bazaar, and direct APK distribution.

The app version is controlled by `package.json` using `MAJOR.MINOR.PATCH`. The build script maps it to a monotonically increasing Android version code:

- `1.0.1` → versionCode `1000001`
- `1.1.0` → versionCode `1001000`
- `2.0.0` → versionCode `2000000`

Increase the package version for every release. Never lower a versionCode, and never reuse a versionCode already uploaded to a store.

Android allows an in-place update only when the application ID and signing certificate match the installed app, and the new versionCode is higher. The old GitHub Actions debug APKs were generated with ephemeral debug signing keys. You have approved uninstalling that debug build once to move to the permanent release identity. After installing the first permanent release APK, future releases from the same signing identity will install as normal updates without uninstalling.

## Two signing keys are intentional

This project prepares two different artifacts:

1. **Distribution/app-signing key** — used to sign the installable APK for direct distribution and Cafe Bazaar. This should also be the app-signing key registered with Google Play, if you choose the Play Console option to provide your own app-signing key.
2. **Google Play upload key** — used only to sign the Android App Bundle (.aab) uploaded to Play Console. Google Play verifies this upload and signs the APKs delivered to users with the app-signing key.

This separation is important. Do not use the Play upload key to sign the Bazaar APK. If Google Play is configured with a Google-generated app-signing key instead of your distribution key, Play-installed apps will have a different signing certificate from Bazaar/direct APKs. Android will not permit those different store builds to update one another under the same package ID. Decide the Play app-signing key before publishing the first production release. Google explains the distinction and key-import options in its [Play App Signing documentation](https://support.google.com/googleplay/android-developer/answer/9842756).

## Generate the permanent keys on your own Mac

Do this on a trusted computer. Do not send keystore files or passwords in chat, email, or a GitHub issue. Store at least two encrypted offline backups of each keystore, in separate secure locations. Losing the app-signing key can prevent you from updating installations signed with it.

Create a private folder and generate the distribution key:

```bash
mkdir -p ~/quranmemorizer-signing
cd ~/quranmemorizer-signing
umask 077

keytool -genkeypair -v \
  -keystore quran-distribution.keystore \
  -alias quranmemorizer \
  -keyalg RSA -keysize 4096 -validity 10000
```

Generate a separate Google Play upload key:

```bash
keytool -genkeypair -v \
  -keystore quran-play-upload.keystore \
  -alias quran-play-upload \
  -keyalg RSA -keysize 4096 -validity 10000
```

Use strong, unique passwords. Keep the passwords in a password manager. Back up both keystores before proceeding.

Print and record the public certificate fingerprints:

**Signing-key custody record (keep this with your private backup, not in GitHub):**

- Working folder on your Mac: `~/quranmemorizer-signing/`
- Permanent distribution keystore: `quran-distribution.keystore` (this is the identity used for all direct APK and Cafe Bazaar releases, and should be imported as the Play app-signing key if cross-store update compatibility is required).
- Separate Play upload keystore: `quran-play-upload.keystore` (upload-only; never use it to sign direct APKs or Bazaar releases).
- Store both keystores in at least two encrypted backups in separate secure locations. Keep the passwords in your password manager.
- Save the SHA-256 certificate fingerprints printed below in your password manager or private release record. The fingerprints are public identifiers; the keystores and passwords are secrets.
- Never put either keystore, its Base64 representation, or passwords in this public repository or the shared APK Google Drive folder.

Do not generate replacement keys for routine releases. Reuse the original distribution keystore and alias for the lifetime of this Android package. If the distribution keystore is lost, do not silently create another one; stop releases and recover from a verified backup.

```bash
keytool -list -v -keystore quran-distribution.keystore -alias quranmemorizer
keytool -list -v -keystore quran-play-upload.keystore -alias quran-play-upload
```

The SHA-256 fingerprints are public certificate information; the keystore files and passwords are private.

## Add GitHub Actions secrets

Open the repository:

**Settings → Secrets and variables → Actions → New repository secret**

Create these eight secrets. Base64-encode each keystore on your Mac and paste the output directly into its matching secret. Do not commit the encoded value to Git.

| GitHub secret | Value |
|---|---|
| `ANDROID_DISTRIBUTION_KEYSTORE_BASE64` | Base64 of `quran-distribution.keystore` |
| `ANDROID_DISTRIBUTION_STORE_PASSWORD` | Distribution keystore password |
| `ANDROID_DISTRIBUTION_KEY_ALIAS` | `quranmemorizer` |
| `ANDROID_DISTRIBUTION_KEY_PASSWORD` | Distribution key password |
| `ANDROID_PLAY_UPLOAD_KEYSTORE_BASE64` | Base64 of `quran-play-upload.keystore` |
| `ANDROID_PLAY_UPLOAD_STORE_PASSWORD` | Play upload keystore password |
| `ANDROID_PLAY_UPLOAD_KEY_ALIAS` | `quran-play-upload` |
| `ANDROID_PLAY_UPLOAD_KEY_PASSWORD` | Play upload key password |

On macOS, copy each Base64 value without line breaks:

```bash
base64 -i quran-distribution.keystore | tr -d '\n' | pbcopy
# Paste into ANDROID_DISTRIBUTION_KEYSTORE_BASE64

base64 -i quran-play-upload.keystore | tr -d '\n' | pbcopy
# Paste into ANDROID_PLAY_UPLOAD_KEYSTORE_BASE64
```

Add the six password/alias values individually in GitHub. Never disclose these values to anyone.

## Build signed release artifacts

The ordinary Android debug workflow is CI validation only. It builds the debug variant to catch Android compilation regressions but deliberately does not publish an installable APK artifact. Do not use debug builds for device distribution; use the permanent-signing release workflow below.


After all eight secrets are configured:

1. Open **GitHub → Actions → Build signed Android releases**.
2. Select **Run workflow** on the `main` branch.
3. Download both artifacts:
   - `QuranMemorizer-Android-APK-...` — signed by the permanent distribution/app-signing key; for direct installation and Cafe Bazaar.
   - `QuranMemorizer-Google-Play-AAB-...` — signed by the separate Play upload key; upload this to Google Play Console.
4. Verify the APK certificate fingerprint against the distribution key recorded above before installing or publishing.

The workflow verifies the APK signature and AAB signature and produces SHA-256 checksums. It does not publish to either store automatically.

## Interim distribution through Google Drive

Until Google Play and Cafe Bazaar developer accounts are registered, distribute the Android app manually through the shared Google Drive folder:

[Download QuranMemorizer for Android](https://drive.google.com/drive/folders/1ipyZA2ge5tWiyk2qfCAokhqE9c-yOyU4?usp=drive_link)

For each release:

1. Run the signed release workflow and download the `QuranMemorizer-Android-APK-...` artifact ZIP.
2. Extract the ZIP and upload **`app-release.apk`** to the shared folder. Optionally upload its `SHA256SUMS.txt` alongside it so recipients can verify the download.
3. Keep only the latest clearly named APK in the folder, or move older versions into an `Archive` subfolder so users do not install an outdated build by mistake.
4. In Google Drive, set the folder's General access to **Anyone with the link — Viewer** if you want anyone with the link to download it. Check this setting from a signed-out/private browser before sharing.
5. Share the folder link above. Recipients should download the APK, allow installation from their browser/file manager if Android asks, and install it. Later APKs signed with the same distribution key and a higher versionCode should update the app in place.

Do not upload a debug APK, the Play App Bundle (`.aab`), or either keystore to the public folder. The release workflow does not upload to Drive automatically; this interim step is intentionally manual.

## One-time installation migration

The currently installed GitHub Actions debug APK may have a different debug certificate from the permanent distribution key. Android cannot update it in place with a differently signed APK.

1. If you need anything stored only inside the current app, export it first. You have confirmed that uninstalling the current installation is acceptable.
2. Uninstall the old debug-signed app.
3. Install the first APK artifact from the signed release workflow.
4. Confirm the app opens and core features work.
5. From then on, install later APKs over the existing installation. Do not uninstall for routine updates.

The app's local private data is removed by uninstalling; this one-time transition is not a backup/restore mechanism.

## Google Play registration and first release

1. Create a Google Play Console developer account at https://play.google.com/console/signup. Google currently lists a US$25 one-time registration fee, requires the account holder to be at least 18, and verifies identity and contact information. Account type determines which legal and public details are required.
2. If creating a new personal account, plan for Google's closed-testing requirement: at least 12 testers continuously opted in for 14 days before applying for production access. This requirement applies to personal accounts created after November 13, 2023.
3. Create the app in Play Console using the exact package ID `org.quranmemorizer.app`. Complete the app-access, ads, content rating, target audience, data safety, privacy policy, store listing, and app-content declarations accurately.
4. Before the first production rollout, configure Play App Signing to use the permanent distribution key as the **app-signing key**, if the Play Console offers the option to provide/import your own key for this new app. Do not simply accept a Google-generated app-signing key if you require APKs from Bazaar and Google Play to update one another.
5. Register the separate Play upload certificate as the upload key.
6. Upload the workflow's `.aab` to an internal testing track first. Test installation and updates through Play, then complete closed testing and production-access requirements if they apply to your account.
7. Keep the app-signing keystore securely backed up. The upload key can generally be reset through Play Console if lost; the app-signing identity is much more consequential.

Google Play's account signup, identity requirements, Play App Signing, and personal-account testing rules are documented here:
- [Create a Play Console developer account](https://support.google.com/googleplay/android-developer/answer/6112435)
- [Required account information](https://support.google.com/googleplay/android-developer/answer/13628312)
- [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756)
- [Personal-account testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465)

## Cafe Bazaar registration and release

1. Open the [Cafe Bazaar developer portal](https://developers.cafebazaar.ir/) and register for a developer account.
2. Complete the identity/profile verification and accept the developer agreement in the developer dashboard. Any subscription, verification, or payment requirements should be confirmed in the live dashboard because Bazaar can change its terms and fees.
3. Create a new app using the exact package ID `org.quranmemorizer.app`.
4. Upload the signed APK artifact from the workflow (not the debug APK and not the Play AAB).
5. Complete the listing: Persian and English title/description as appropriate, category, icon, screenshots, support contact, privacy-policy URL, and required declarations.
6. Submit it for Bazaar review. Use the same distribution signing key for every subsequent Bazaar APK update.

For current submission and signing requirements, use the developer dashboard and Bazaar's official developer support: developers@cafebazaar.ir. Third-party guides may be outdated.

## Release checklist

- [ ] Increase `package.json` version and verify the generated versionCode is higher than every previously published release.
- [ ] Run the repository tests and web deployment checks.
- [ ] Generate the signed APK and Play AAB from the release workflow.
- [ ] Verify the APK signing certificate matches the permanent distribution certificate.
- [ ] Test a direct APK update over the previously installed signed APK.
- [ ] Upload the AAB to Play internal testing and test Play updates.
- [ ] Upload the APK to Bazaar's testing/review process.
- [ ] Keep the app-signing key, upload key, passwords, and public fingerprints backed up and documented securely.
