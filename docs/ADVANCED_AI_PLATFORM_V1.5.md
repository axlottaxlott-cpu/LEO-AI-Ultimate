# Leo AI v1.5.0 — Advanced AI platform foundation

## What is included in this build

- Existing v1.3.0 premium Android/Web app, mascot, modes, device diagnostics, model settings, tools and updater are preserved.
- A permission-first JavaScript AI core (`www/ai/leo-core.js`) with local structured memory, local document text chunking/search, a provider registry, model preference routing, safe arithmetic/note/search tools, and a review-first task planner.
- A LiteRT-LM Android integration scaffold from the prior v1.4.0 package (`integrations/litertlm/` plus `www/leo-native-brain.js`). It is intentionally not auto-registered or added to the Android build because the generated Android namespace, Kotlin/Gradle versions and exact LiteRT-LM API compatibility must be verified first.
- Existing FastAPI/Ollama/cloud gateway, SQLite FTS knowledge endpoint, LoRA training starter, Android build script and update-feed example remain available.
- Windows ZIP-to-APK helper is included for compatible Capacitor app project ZIPs only.

## Load and use the new core

The app loads `leo-native-brain.js` and `ai/leo-core.js` after `native.bundle.js`. From the browser console:

```js
LeoAI.capabilities
LeoAI.memory.remember('My preferred language is English', ['preference'])
LeoAI.memory.search('preferred language')
LeoAI.knowledge.add('My notes', 'A paragraph of text', {source:'manual'})
LeoAI.knowledge.search('paragraph')
LeoAI.tools.list()
await LeoAI.tools.run('calculator', {expression:'(25 * 4) / 2'})
LeoAI.agent.createPlan('Prepare a study plan', ['Identify topics', 'Create a schedule', 'Review progress'])
```

Memory and knowledge are stored in this browser/app origin using localStorage. They are not encrypted, not synchronized between devices, and should not be used for passwords or highly sensitive data. The included knowledge search is a lightweight keyword search, not a production embedding/vector RAG engine.

## Hybrid AI architecture

- **On-device:** existing WebLLM route where supported; optional native LiteRT-LM integration scaffold. Model weights are not bundled. The LiteRT-LM bridge is not considered active until it is registered in the generated Android project, compiled, and benchmarked on the target phone.
- **Local network:** FastAPI gateway can route to Ollama on a trusted private network.
- **Cloud:** gateway can proxy a configured OpenAI-compatible provider. Provider credentials belong on the private backend, never in a public APK.
- **Fallback:** the app owner/user must explicitly choose whether prompts can leave the device. Do not silently upload local documents or conversation history.

## Security and permissions

The new tool registry defaults to local-only tools. Tools marked with a non-local permission require `{approved:true}` at execution; the application UI must obtain a clear user confirmation before passing that flag. Never expose arbitrary shell, filesystem, payment, messaging, or device-control tools without a narrow allowlist, schema validation, audit logs and explicit confirmation. Treat web pages and documents as untrusted data.

## What is not claimed as complete

This is an advanced foundation, not an all-capabilities finished assistant. It does not magically include every commercial model or tool. There is no bundled foundation-model training, no model weights, no hosted backend, no production vector database, no universal browser/phone automation, no automatic app installation, and no compiled APK in this ZIP. Calendar, email, messaging, payments, background agents, image/video generation and native voice require separate provider integrations, permissions, backend deployment and testing.

## Build and test

1. Install Node.js LTS and Android Studio with Android SDK/JDK.
2. Run `BUILD_ANDROID_WINDOWS.bat` on Windows (or `npm install`, `npm run build:native`, `npx cap sync android`, then build in Android Studio).
3. Install the debug APK on the realme P3 5G and run the checklist in `docs/RELEASE_QA_CHECKLIST.md`.
4. Only then configure LiteRT-LM according to `integrations/litertlm/README-upstream.md`, using compatible official runtime docs and a trusted model file. Verify API compatibility before copying the plugin into the Android app.
5. Use a private HTTPS gateway for cloud API calls and never ship API keys in the app bundle.
