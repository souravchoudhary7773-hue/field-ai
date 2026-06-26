/**
 * PhiMLXEngine — iOS production engine using Apple MLX framework
 *
 * Requirements:
 *  1. Download model: `mlx download microsoft/Phi-3.5-mini-instruct --quantize`
 *  2. Bundle model in app: `assets/models/phi-3.5-mini-instruct/`
 *  3. Install native module: `pod install` after `npm install react-native-mlx`
 *
 * This stub exposes the same interface as MockAIEngine so you can swap in
 * production with zero changes to the call site.
 */
import type { AIEngine, GenerationOptions, ModelInfo, Token } from './AIEngine';

// Native module bridge (requires `react-native-mlx` package + CocoaPods)
// import { MLXModule } from 'react-native-mlx';

export class PhiMLXEngine implements AIEngine {
  private _ready = false;

  async isReady(): Promise<boolean> {
    return this._ready;
  }

  async initialize(): Promise<void> {
    // TODO: Load Phi-3.5-mini-instruct INT4 model via MLX
    // await MLXModule.loadModel({
    //   modelPath: `${FileSystem.documentDirectory}models/phi-3.5-mini-instruct`,
    //   quantization: 'int4',
    //   contextLength: 12288,
    // });
    throw new Error(
      'PhiMLXEngine: Install react-native-mlx and download model first. ' +
        'Run: ./scripts/download_model.sh'
    );
  }

  dispose(): void {
    // MLXModule.unloadModel();
    this._ready = false;
  }

  getModelInfo(): ModelInfo {
    return {
      name: 'Phi-3.5-mini-instruct',
      version: '3.5.0',
      quantization: 'INT4 (MLX)',
      contextLength: 12288,
      sizeBytes: 2_400_000_000,
      estimatedSpeed: 25, // tokens/sec on M1/A17 Pro
    };
  }

  async *generate(
    prompt: string,
    options?: GenerationOptions
  ): AsyncGenerator<Token, void, unknown> {
    // TODO: Stream tokens from MLX native module
    // const stream = await MLXModule.generate(prompt, {
    //   temperature: options?.temperature ?? 0.3,
    //   topP: options?.topP ?? 0.9,
    //   maxTokens: options?.maxTokens ?? 512,
    //   repetitionPenalty: options?.repetitionPenalty ?? 1.1,
    //   stopSequences: options?.stopSequences,
    // });
    // for await (const token of stream) {
    //   yield { text: token.text, logprob: token.logprob };
    // }
    throw new Error('PhiMLXEngine not yet configured. Use MockAIEngine for development.');
    yield { text: '' }; // TypeScript requires at least one yield
  }
}
