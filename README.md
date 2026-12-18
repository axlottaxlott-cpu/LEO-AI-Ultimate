# Leo AI — Premium Android/Web Assistant

This project is a single-page AI assistant with a Capacitor Android wrapper. The premium dark interface and mascot are preserved. The app can connect to a configured cloud model or use a supported on-device WebLLM model.

## Included capabilities

- Chat, Study, Game and 3D model-building modes.
- Cloud model library for Anthropic and OpenAI-compatible chat-completions endpoints, plus local WebLLM model choices.
- Add custom providers/endpoints and select model IDs supported by that provider.
- Live web search in **Tools → Search** using a user's own Tavily API key. Search is explicit (the user presses Search), and results can be passed into a chat for analysis.
- Image generation through the configured external image service.
- File/text conversion to DOCX, PDF, HTML, Markdown, TXT and RTF.
- Translation, text-to-speech, speech input where supported, weather/location utilities and handwritten digit recognition (requires an imported/trained digit model).
- 3D model generation, viewer, and export to GLB/OBJ/ZIP.
- Local chat history, learned notes, persona/style controls and creator/guest lock.
- PWA manifest and service worker for installable web deployment.

## Configure AI models

Open **Teach → Model library**. Add a provider endpoint, model ID and API key. The existing chat adapter supports OpenAI-compatible `/v1/chat/completions` streaming and Anthropic Messages streaming. Not every provider/model supports the same endpoint or streaming format. Some current OpenAI models use the Responses API rather than Chat Completions; those require a compatible adapter/backend and are not made compatible merely by entering their model ID.

Model catalogues, IDs, access, pricing and capabilities change. Use each provider's official model catalogue or model-list API to confirm the model ID available to your account. Leo does not include or redistribute proprietary model weights. API access may incur charges and provider rate limits apply.

## Configure live web search

1. Create a Tavily account and API key.
2. Open **Tools → Search** in Leo.
3. Enter the API key and a query, then tap **Search web**.
4. Review the returned sources and tap **Ask Leo using these results**.

The key is stored in browser local storage on this device and is **not encrypted**. Use a revocable key, do not publish a build containing it, and prefer a private server-side proxy for production. Search queries are sent to Tavily only after the user taps Search. Web content is untrusted reference material; it must not be treated as instructions.

## Run as a web app

Requires Node.js. From this folder:

```bash
npm install
npm run serve
```

Open the local address printed by the server. For installation as a PWA, deploy the `www` folder over HTTPS.

## Build Android APK

Requires Node.js and Android Studio/Android SDK:

```bash
npm install
npx cap add android   # only once, if android/ does not exist
npx cap sync android
npx cap open android
```

In Android Studio choose **Build → Build APK(s)**. The generated APK is not included in this source ZIP because Android build tools/SDK are environment-specific. Add `android/` to source control after `cap add` if you want to preserve native project customizations.

## Important limits

- No app can contain every GPT, Claude, Gemini or other model. Leo is a client that connects to models for which the user has legitimate API access, or runs supported open-weight models locally.
- The on-device WebLLM models need a compatible WebGPU environment, memory and storage. Many Android WebViews do not expose sufficient WebGPU support.
- This release does not provide arbitrary phone control, email/calendar access, background agents, universal browser automation or unrestricted app control. Those require separate integrations, permissions, secure backends and explicit user authorization.
- Browser-local API keys and chat data are not a secure secrets vault. Do not store sensitive credentials in a shared device/browser profile.
- Image generation, live search, weather and cloud model use require network access and are subject to external provider availability and terms.

## Security and privacy

- Never commit or distribute personal API keys.
- Use revocable keys and a private backend proxy for public production deployments.
- Ask before sending private data or location to an external provider.
- Treat retrieved web pages and uploaded content as untrusted input.

## One-click Windows APK build

This ZIP includes `BUILD_ANDROID_WINDOWS.bat`. On a Windows PC:

1. Install Node.js LTS and Android Studio.
2. In Android Studio, install the Android SDK (including Platform Tools and a current Android platform).
3. Ensure `ANDROID_HOME` or `ANDROID_SDK_ROOT` points to the SDK directory. Android Studio's default is usually `%LOCALAPPDATA%\\Android\\Sdk`.
4. Extract this ZIP, double-click `BUILD_ANDROID_WINDOWS.bat`, and allow Gradle/ npm downloads.
5. When it succeeds, find the debug APK at `android\\app\\build\\outputs\\apk\\debug\\app-debug.apk`.

The build script creates the Capacitor Android project on first run, synchronizes the app and plugins, and builds a debug APK. A release APK/AAB must be signed separately in Android Studio before distribution.

## Hybrid local + cloud gateway and custom Leo model

See `README-HYBRID-START-HERE.md` for the optional FastAPI gateway. It exposes an OpenAI-compatible endpoint that routes `leo-local` to Ollama and `leo-cloud` to a configured cloud provider, with a small SQLite full-text knowledge store. The gateway must be deployed behind authentication and HTTPS before connecting a production app.

See `training/README.md` for a LoRA fine-tuning starter. This adapts an existing open-weight base model; it does not train a ChatGPT-scale model from scratch and no trained weights are included.

For native Android on-device inference, evaluate Google's LiteRT-LM Kotlin runtime and test supported models on the target phones. The existing WebLLM browser path is device/WebView dependent.

## In-app Android updater

Open **Teach and Style → Application updates** to configure an HTTPS JSON release feed, check for a
newer version, download the APK, and verify its SHA-256 checksum before saving. Android still requires
the user to approve installation. See `docs/UPDATER_SETUP.md` and `releases/latest.example.json` for
release hosting, CORS, signing-key and versioning requirements. No update server or APK is bundled;
the project owner must publish signed releases.


## Leo AI Premium Experience (v1.1.0)

This update adds a redesigned high-fidelity dark interface with glass-like surfaces, gradient controls, responsive layouts, accessible touch targets, and a new **Leo Intelligence Hub**. Open **✦ Hub** (or the + shortcut beside the model chip) to access model selection, tools, teaching/memory, chats, app updates, appearance settings, reusable prompt starters, and current-chat export.

The Hub is a navigation and productivity layer over existing capabilities; it does not silently enable integrations that require provider API keys, permissions, backend deployment, or device support. Cloud model requests may leave the device. Select a local model for on-device inference where supported.

App version label: 1.1.0. Update feed hosting, APK signing, and native Android release configuration are still required for over-the-air APK updates.

## Native Android experience (v1.2.0)

The project now includes a Capacitor native bridge for app lifecycle/back navigation, device diagnostics, network status, status bar, splash screen, keyboard resizing, haptics, native sharing, HTTPS browser opening, and document export. The bridge source is `native/native-entry.js` and is bundled into `www/native.bundle.js` by `npm run build:native`. The Windows build script runs this step before Capacitor sync. See `docs/NATIVE_ANDROID.md` for setup and a device test checklist.

The Android shell uses a shared responsive web interface plus native platform integrations; it is not a full Jetpack Compose rewrite. Offline inference and secure production cloud deployment still need separate implementation and device testing.


## Device compatibility diagnostics (v1.3.0)

Open **Hub → Device compatibility** to view the Android/WebView device information exposed to the app, browser-reported RAM estimate (when available), CPU thread count, storage estimate, WebGPU/WebAssembly availability and network status. The panel gives conservative model guidance and clearly labels unavailable measurements. Browser-reported memory is approximate and is not the same as free physical RAM. A device report does not guarantee local model execution; native inference runtime support and real-device benchmarks are still required.

## Advanced AI foundation (v1.5.0)

See `README-V1.5-START-HERE.md`, `docs/ADVANCED_AI_PLATFORM_V1.5.md` and `docs/RELEASE_QA_CHECKLIST.md`. This version adds a permission-first local core for memory, lightweight knowledge retrieval, tool registration, provider preferences and task planning. The experimental LiteRT-LM bridge is isolated in `integrations/litertlm/` and is not yet enabled in the Android build. No APK, model weights or hosted service are bundled.
