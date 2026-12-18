# Leo AI v1.5.0 — Start here

This is an upgrade of the existing Leo AI project, not an APK. Start with `README.md`, then read `docs/ADVANCED_AI_PLATFORM_V1.5.md` and `docs/RELEASE_QA_CHECKLIST.md`.

Windows APK build: install Node.js LTS and Android Studio/SDK, then run `BUILD_ANDROID_WINDOWS.bat`. The generated debug APK appears under `android/app/build/outputs/apk/debug/`.

The LiteRT-LM code in `integrations/litertlm/` is experimental integration material. It must be matched to your Android namespace, Kotlin/Gradle versions and the exact official runtime API before enabling it. No model weights or API keys are included.
