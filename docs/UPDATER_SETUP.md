# Leo AI Android updater

Leo includes an in-app update checker in **Teach and Style → Application updates → Check for Leo updates**.
It does not silently install software. It checks a JSON release feed, lets the user review the release,
downloads the APK, verifies its SHA-256 digest, and asks the user to open the APK and approve Android's
normal package installer.

## Publish a release feed

1. Build a release APK, not a debug APK, and sign every release with the **same Android signing key**.
   Keep the keystore and passwords private and backed up. If the signing key changes, Android will not
   install the new APK as an update over the old one.
2. Upload the APK to HTTPS hosting.
3. Copy `releases/latest.example.json` to `latest.json` on your HTTPS host and update these fields:
   - `version`: app version, for example `1.0.1`.
   - `fileName`: suggested APK download name.
   - `apkUrl`: absolute HTTPS URL of the APK.
   - `sha256`: SHA-256 checksum of the exact APK file (64 hexadecimal characters).
   - `minVersion`: optional minimum installed version required for this release.
   - `notes`: short release notes shown in Leo.
4. Ensure the host sends `Access-Control-Allow-Origin` for the app's origin (or `*` for a public,
   non-credentialed static release feed) on both the JSON feed and APK file. The APK must be fetchable
   by browser JavaScript so Leo can verify its checksum before saving it.
5. In Leo, open **Teach and Style → Application updates**, enter the HTTPS URL to `latest.json`,
   tap **Save update feed**, then **Check for updates**.

Example checksum commands:

- Windows PowerShell: `Get-FileHash .\Leo-AI-1.0.1.apk -Algorithm SHA256`
- macOS/Linux: `shasum -a 256 Leo-AI-1.0.1.apk`

## Android installation notes

- Android requires the user to confirm APK installation. Leo does not bypass Android's package installer.
- The user may need to allow **Install unknown apps** for the browser/source used to open the APK.
- Updates must use the same application ID (`com.leo.ai`) and the same signing certificate as the installed app.
- Do not publish a debug-signed APK as a production update. Do not expose signing keys or API keys in this repository.
- The app must have internet access to check and download updates. Offline AI continues to work without the updater.

## Current release configuration

The app version constant is currently `1.0.0` in `www/index.html`. When preparing a new release,
update that constant and the Android Gradle `versionName`/`versionCode` after generating the native
Capacitor Android project. Increment Android `versionCode` for every published APK. Keep the displayed
version and Android package version aligned.

## Limitations

The update feed is not hosted by this source package; the project owner must publish it and the APK.
The checker validates the downloaded file's SHA-256 against the feed, but the feed itself must be
hosted securely and controlled by the project owner. This browser-based implementation requires CORS
on the feed and APK host. It does not provide silent background installation or automatic APK install.

## v1.8.1 automatic checks

Set `LEO_DEFAULT_FEED` near the top of the updater code in `www/index.html` to your HTTPS `latest.json`, rebuild, and every install checks it about once a day and shows an Update banner. A free option: commit `latest.json` to a GitHub repo and use its `raw.githubusercontent.com` link (it allows CORS). Host the APK anywhere HTTPS; if the host blocks in-app download (CORS), Leo opens it in the browser instead and shows the expected SHA-256.
