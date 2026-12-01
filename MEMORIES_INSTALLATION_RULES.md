# MEMORIES — PERMANENT INSTALLATION RULES

## Permanent APK signing key

**User-approved mandatory rule — 1 December 2026**

- Sign every Memories APK with the same permanent release key configured in GitHub Actions. The purpose of keeping this key is to let Android update the installed app in place and preserve its data.
- Before delivering any APK, run `apksigner verify --print-certs` and check that its signing certificate SHA-256 digest is `e8768991b3fdb60ac06d3a2abe33593ec250207873cdb673eb46a7889805aac4`.
- If the permanent key is unavailable or the certificate differs, pause delivery until the same key is available. Keep the private key and its credentials in GitHub Actions secrets or approved private storage.

## Update the installed app in place

**User-approved mandatory rule — 1 December 2026**

- Deliver Memories releases as in-place updates by default. A separate installation is allowed only when the user explicitly asks for one.
- Build the update with the exact Android `applicationId` of the app the user wants to update, the same signing certificate as the installed app, and a strictly higher `versionCode`. A different `applicationId` creates a separate app even when both APKs use the same key.
- Before delivery, identify the target installation and compare its `applicationId`, certificate SHA-256 digest, and `versionCode` with the new APK. If the target is uncertain or its signing certificate differs from the permanent certificate, resolve the mismatch before delivering an update. Do not switch the package ID as a workaround.
- Preserve existing data and backups. Never ask the user to uninstall the existing app, clear its storage, or erase experiences or photos to accept an update.
- Clearly distinguish an APK that passes build and metadata checks from an in-place update tested on the user's tablet.

## Historical package identities

- V3 test: `com.sofiamagalhaes.memories.v3test`
- First V4 test: `com.sofiamagalhaes.memories.v4`
- V4 signed GitHub builds: `com.sofiamagalhaes.memories`
- Hotels and globe APK delivered as a separate installation: `com.sofiamagalhaes.memories.hotelglobe`

Use the identity of the actual target installation. These historical entries do not identify which app is installed on the tablet.

Android platform requirements are documented in [How app updates work](https://developer.android.com/google/play/app-updates).
