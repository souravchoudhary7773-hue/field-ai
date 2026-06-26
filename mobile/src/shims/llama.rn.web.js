/**
 * llama.rn web shim — used when bundled for web/Electron
 * Provides no-op stubs so the app loads without crashing.
 * The AIEngineFactory already routes web to MockAIEngine,
 * so these functions are never actually called on web.
 */

export class LlamaContext {
  async completion(_params, _callback) {
    return {};
  }
  async stopCompletion() {}
  async release() {}
}

export async function initLlama(_params) {
  return new LlamaContext();
}

export default { initLlama, LlamaContext };
