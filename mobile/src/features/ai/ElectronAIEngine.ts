import type { AIEngine, GenerationOptions, ModelInfo, Token } from './AIEngine';
import { type ModelOption } from './ModelRegistry';

export class ElectronAIEngine implements AIEngine {
  private _ready = false;
  private model: ModelOption;

  constructor(model: ModelOption) {
    this.model = model;
  }

  async isReady(): Promise<boolean> {
    return this._ready;
  }

  async initialize(): Promise<void> {
    this._ready = true;
  }

  dispose(): void {
    this._ready = false;
  }

  getModelInfo(): ModelInfo {
    return {
      name: this.model.name,
      version: '1.0.0',
      quantization: 'Q4_K_M',
      contextLength: 4096,
      sizeBytes:
        this.model.id === 'llama_1b'
          ? 1_200_000_000
          : this.model.id === 'llama_3b'
            ? 2_400_000_000
            : 4_800_000_000,
      estimatedSpeed: 35,
    };
  }

  async *generate(
    prompt: string,
    options?: GenerationOptions
  ): AsyncGenerator<Token, void, unknown> {
    if (!this._ready) {
      throw new Error('AI engine not initialized');
    }

    const api = (window as any).electronAPI;
    if (!api) {
      throw new Error('Electron API not found');
    }

    const tokenQueue: string[] = [];
    let resolveNext: ((value: IteratorResult<Token>) => void) | null = null;
    let isComplete = false;
    let error: string | null = null;

    const unsubToken = api.onToken((token: string) => {
      if (resolveNext) {
        resolveNext({ value: { text: token }, done: false });
        resolveNext = null;
      } else {
        tokenQueue.push(token);
      }
    });

    const unsubComplete = api.onComplete(() => {
      isComplete = true;
      if (resolveNext) {
        resolveNext({ value: { text: '' }, done: true });
        resolveNext = null;
      }
    });

    const unsubError = api.onError((err: string) => {
      error = err;
      if (resolveNext) {
        resolveNext({ value: { text: '' }, done: true });
        resolveNext = null;
      }
    });

    api.generate(prompt, this.model.filename);

    if (options?.signal) {
      options.signal.addEventListener('abort', () => {
        api.stopLLM();
      });
    }

    try {
      while (!isComplete && !error) {
        if (tokenQueue.length > 0) {
          const text = tokenQueue.shift()!;
          yield { text };
        } else {
          const nextVal = await new Promise<IteratorResult<Token>>((resolve, reject) => {
            resolveNext = resolve;
          });
          if (nextVal.done) {
            if (error) {
              throw new Error(error);
            }
            break;
          }
          yield nextVal.value;
        }
      }

      // Flush remaining
      while (tokenQueue.length > 0) {
        yield { text: tokenQueue.shift()! };
      }
    } finally {
      unsubToken();
      unsubComplete();
      unsubError();
    }
  }
}
