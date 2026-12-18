/* Leo v1.8.1: runs the on-phone model off the main thread so the screen does not freeze. */
import { WebWorkerMLCEngineHandler } from "https://esm.run/@mlc-ai/web-llm";
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = msg => handler.onmessage(msg);
