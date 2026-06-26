/**
 * AIEngineFactory — Platform-aware engine selection with capability detection
 */
import { Platform } from 'react-native';
import type { AIEngine } from './AIEngine';
import { MockAIEngine } from './MockAIEngine';
import { PhiLlamaEngine } from './PhiLlamaEngine';
import { getModelById } from './ModelRegistry';

// Set to true to force mock (e.g. for quick UI testing)
const USE_MOCK = false;

export async function createAIEngine(modelId: string): Promise<AIEngine> {
  if (USE_MOCK) {
    const engine = new MockAIEngine();
    await engine.initialize();
    return engine;
  }

  // On native platforms, try the real llama engine.
  // Always fall back to mock so the app never crashes at startup.
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      const modelOption = getModelById(modelId);
      const engine = new PhiLlamaEngine(modelOption);
      await engine.initialize();
      return engine;
    } catch (e) {
      console.warn('[AIEngineFactory] Native engine unavailable, falling back to mock. Reason:', e);
      const fallback = new MockAIEngine();
      await fallback.initialize();
      return fallback;
    }
  }

  // Web or other — check if we are running in Electron with IPC interface
  if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).electronAPI) {
    try {
      const { ElectronAIEngine } = await import('./ElectronAIEngine');
      const modelOption = getModelById(modelId);
      const engine = new ElectronAIEngine(modelOption);
      await engine.initialize();
      return engine;
    } catch (e) {
      console.warn('[AIEngineFactory] Electron engine failed to load, falling back to mock:', e);
    }
  }

  // Pure Web browser fallback — always mock
  const engine = new MockAIEngine();
  await engine.initialize();
  return engine;
}
