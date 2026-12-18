# Leo AI v1.5.0 release QA checklist

## Build
- [ ] `npm install` succeeds on a clean Windows machine.
- [ ] `npm run build:native` succeeds.
- [ ] `npx cap sync android` succeeds.
- [ ] Android Studio produces a debug APK.
- [ ] Release APK is signed with a protected keystore and incremented versionCode.

## App regression
- [ ] App launches, mascot/UI renders, and back navigation works.
- [ ] Chat, Study, Game, 3D Studio and model settings work.
- [ ] Existing chat history remains after force-stop/relaunch.
- [ ] Backup/restore, file export, voice input/output and updater are tested.
- [ ] Network-offline state is understandable; no silent cloud fallback occurs.

## v1.5 core
- [ ] `LeoAI.capabilities` is present.
- [ ] Add/search/delete local memories.
- [ ] Add/search/clear local knowledge chunks.
- [ ] Calculator and note tools work; invalid expressions are rejected.
- [ ] Planner creates a plan and requires explicit step updates.
- [ ] No external-permission tool can run without an approval gate.

## Privacy and device
- [ ] Review app permissions and remove unused permissions.
- [ ] No provider secret appears in JS, APK assets, logs or crash reports.
- [ ] Explain local storage limitations and provide delete/export controls.
- [ ] Test on target realme P3 5G: cold start, battery, thermal, memory, model load and inference.
- [ ] Verify offline inference only after a supported model actually loads and responds.
- [ ] Verify update APK signature/package ID match; Android user confirmation remains required.

Do not mark a checkbox complete until it has been executed on the target build/device.
