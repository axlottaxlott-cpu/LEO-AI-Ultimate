# Leo device compatibility diagnostics — v1.3.0

Open **Leo Intelligence Hub → Device compatibility** and tap **Refresh device check**. The report shows: device identity exposed by Capacitor, OS/platform, native vs web shell, browser-reported device memory where supported, CPU concurrency, estimated web storage, WebGPU/WebAssembly availability, and network status.

## Interpreting the report

- `navigator.deviceMemory` is a coarse browser estimate and may be unavailable in Android WebView. It does not report free RAM.
- Storage estimates are browser-origin quota/usage, not total phone storage.
- WebGPU availability does not prove that a given model fits or performs well.
- Model size recommendations are conservative hints only. Quantization, context length, runtime, thermal throttling and other apps affect actual feasibility.
- If RAM is unavailable, Leo recommends cloud mode rather than guessing.

## Real-device validation

On the realme P3 5G and other target phones, record the report, install the chosen native inference runtime, benchmark model load time, tokens/second, peak memory, battery drain and thermal behavior, then set the model tier based on measured results. Never advertise a model as supported based only on the RAM estimate.
