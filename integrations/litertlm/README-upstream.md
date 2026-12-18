# Leo AI Native Brain v1.4.0 — Android integration package

This is a drop-in native inference integration for the Leo AI Capacitor project. It adds a real Android-side LiteRT-LM engine adapter; it does not bundle model weights, credentials, or an APK.

## What is included
- Kotlin Capacitor plugin backed by Google's LiteRT-LM Android runtime.
- JavaScript bridge for Leo's web UI.
- Model file import using Android's system document picker, copied into app-private storage.
- Engine load/unload, streamed generation events, and status reporting.
- Setup and device test instructions.

## Requirements
- Existing Leo AI Capacitor Android project (create it with `npx cap add android` if absent).
- Android minSdk 24+, Kotlin 2.3+ (current LiteRT-LM 0.18.x line requires Kotlin 2.3+), Android Studio and SDK.
- A compatible `.litertlm` model downloaded separately from a trusted model publisher. Model compatibility, license and device memory requirements must be checked before use.

## Install
1. In `android/app/build.gradle` or `.kts`, add:
   `implementation("com.google.ai.edge.litertlm:litertlm-android:0.18.1")`
   and ensure Kotlin plugin is 2.3 or newer. Use a newer compatible release only after checking Google's release notes.
2. Add `implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:<version-compatible-with-your-project>")` only if it is not already supplied transitively.
3. Copy `android/LeoLiteRtLmPlugin.kt` into your app package directory and change its `package` declaration to match your application.
4. Register the plugin in `MainActivity.onCreate` before `super.onCreate` or using the Capacitor-supported registration pattern for your Capacitor version:
   `registerPlugin(LeoLiteRtLmPlugin::class.java)`
   If your MainActivity already has custom plugin registration, add this without removing existing registrations.
5. Add the optional GPU native-library declarations inside `<application>` in `AndroidManifest.xml`:
   `<uses-native-library android:name="libvndksupport.so" android:required="false" />`
   `<uses-native-library android:name="libOpenCL.so" android:required="false" />`
   CPU is used as the safe default. GPU availability varies by device/vendor.
6. Copy `web/leo-native-brain.js` into `www/` and load it from `index.html` after Capacitor is available. Example: `<script src="leo-native-brain.js"></script>`.
7. Run `npx cap sync android`, build, install, and test on a physical device.

## Use from Leo JavaScript
```js
const brain = window.LeoNativeBrain;
await brain.pickModel(); // opens Android document picker for a .litertlm file
await brain.load();
brain.onToken(({text}) => appendToChat(text));
await brain.send('Explain photosynthesis simply.');
await brain.unload();
```

The model picker copies the selected file into app-private files. The app does not download models automatically in this package. A model file can be hundreds of MB or several GB; keep adequate free storage and memory. Do not place large model weights inside the APK.

## Important integration note
This package is a native module, not a full replacement Android project. The original v1.3.0 ZIP contains the Capacitor web app source but no generated `android/` project, so this package cannot safely patch/register itself into an unknown Android project automatically. Follow the integration steps above, preserving the existing app ID, signing config, plugins and UI.

## Verification checklist
- [ ] Build succeeds with the project's Kotlin/Gradle versions.
- [ ] Import a valid `.litertlm` model and confirm it appears as installed.
- [ ] Load on a background thread (the plugin does this); UI remains responsive.
- [ ] Send multiple prompts and verify conversation context is retained.
- [ ] Confirm token events arrive and stop/unload releases engine resources.
- [ ] Test airplane mode after model import; local inference must still work.
- [ ] Test low-storage, invalid-model, cancellation and app-background cases.

No APK or runtime model is included. Real-device performance and compatibility must be validated before claiming offline AI works on a particular phone.
