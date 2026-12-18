# Leo native Android layer (v1.2.0)

Leo remains a single shared web UI packaged by Capacitor, with a native Android bridge for platform features. This keeps one responsive interface across Android phones/tablets and the web while allowing Android-specific behavior when running inside the native shell.

## Native integrations

The bridge in `native/native-entry.js` exposes `window.LeoNative` and initializes:

- App lifecycle and Android back-button handling.
- Device information for diagnostics and capability-aware model selection.
- Network connectivity status events (`leo:network`).
- Status-bar styling and splash-screen dismissal.
- Keyboard resize events for chat input layouts.
- Haptic feedback helpers.
- Native share sheet, secure-HTTPS external browser opening, and document text export.
- Capacitor Preferences for small key/value settings (not a secrets vault).

The web build has graceful fallbacks for haptics, sharing/export and network state where possible. Native plugins are bundled with esbuild into `www/native.bundle.js` during the Android build; do not hand-edit that generated file.

## Build

Requirements: Node.js LTS, Java 17 or newer supported by the selected Android Gradle Plugin, Android Studio and Android SDK. From the project root:

```bash
npm install
npm run build:native
npx cap add android   # first build only
npx cap sync android
npx cap open android
```

Or run `BUILD_ANDROID_WINDOWS.bat` on Windows. Build a debug APK in Android Studio or with `cd android && ./gradlew assembleDebug` (Windows: `gradlew.bat assembleDebug`).

## Test checklist

1. Install on the realme P3 5G and at least one low-memory Android phone.
2. Verify app launch, splash screen, status bar, keyboard behavior, back button and rotation.
3. Toggle airplane mode and verify the network status event.
4. Test chat history and settings persistence after force-stop/relaunch.
5. Test export/share and HTTPS external links.
6. Test the update flow with a signed APK whose package ID and signing certificate match the installed app.
7. Test cloud APIs only through a private HTTPS backend; never ship provider secrets in the APK or web assets.

## Compatibility and limitations

- Capacitor 6 requires a compatible Android toolchain; use the versions supported by its official setup guide.
- The UI is responsive rather than a separate fully native Jetpack Compose screen set. Native Android platform integrations are provided through Capacitor plugins.
- Offline model inference is not guaranteed by this bridge. The existing WebLLM route depends on WebGPU support in the Android WebView and available RAM. A production native local-model runtime (for example, a supported LiteRT-LM or llama.cpp integration) must be selected, packaged and benchmarked separately for each hardware tier.
- Android does not permit silent APK installation for ordinary apps. The user must approve installation, and unknown-app install permission may be required for an app downloaded outside an app store.
- Preferences are for non-secret preferences only. API keys require a secure server-side proxy or a native secure-storage design before production.
