/**
 * PhiONNXEngine — Android production engine using ONNX Runtime Mobile
 *
 * Requirements:
 *  1. Export ONNX model: `optimum-cli export onnx --model microsoft/Phi-3.5-mini-instruct --quantize int4`
 *  2. Bundle model in app: `assets/models/phi-3.5-mini-instruct.onnx`
 *  3. Install: `npm install onnxruntime-react-native`
 */
import type { AIEngine, GenerationOptions, ModelInfo, Token } from './AIEngine';

// import { InferenceSession, Tensor } from 'onnxruntime-react-native';

export class PhiONNXEngine implements AIEngine {
  private _ready = false;
  // private session: InferenceSession | null = null;

  async isReady(): Promise<boolean> {
    return this._ready;
  }

  async initialize(): Promise<void> {
    // TODO: Initialize ONNX inference session
    // this.session = await InferenceSession.create(
    //   `${FileSystem.documentDirectory}models/phi-3.5-mini-instruct.onnx`,
    //   { executionProviders: ['nnapi'] } // Android Neural Networks API
    // );
    throw new Error(
      'PhiONNXEngine: Install onnxruntime-react-native and export ONNX model. ' +
        'Run: ./scripts/download_model.sh'
    );
  }

  dispose(): void {
    // this.session?.release();
    this._ready = false;
  }

  getModelInfo(): ModelInfo {
    return {
      name: 'Phi-3.5-mini-instruct',
      version: '3.5.0',
      quantization: 'INT4 (ONNX)',
      contextLength: 12288,
      sizeBytes: 2_400_000_000,
      estimatedSpeed: 18, // tokens/sec on Snapdragon 8 Gen 2
    };
  }

  async *generate(
    _prompt: string,
    _options?: GenerationOptions
  ): AsyncGenerator<Token, void, unknown> {
    throw new Error('PhiONNXEngine not yet configured. Use MockAIEngine for development.');
    yield { text: '' };
  }
}
