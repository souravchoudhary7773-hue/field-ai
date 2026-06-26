import * as FileSystem from 'expo-file-system/legacy';
import { initLlama, LlamaContext } from 'llama.rn';
import type { AIEngine, GenerationOptions, ModelInfo, Token } from './AIEngine';
import { DEFAULT_GENERATION_OPTIONS } from './AIEngine';
import type { ModelOption } from './ModelRegistry';

function buildFormattedPrompt(userMessage: string, model: ModelOption): string {
  if (model.templateType === 'llama3') {
    return (
      `<|begin_of_text|><|start_header_id|>system<|end_header_id|>\n\n${model.systemPrompt}<|eot_id|>` +
      `<|start_header_id|>user<|end_header_id|>\n\n${userMessage}<|eot_id|>` +
      `<|start_header_id|>assistant<|end_header_id|>\n\n`
    );
  } else if (model.templateType === 'phi3') {
    return (
      `<|system|>\n${model.systemPrompt}<|end|>\n` +
      `<|user|>\n${userMessage}<|end|>\n` +
      `<|assistant|>\n`
    );
  } else {
    // Default to ChatML (Qwen/SmolLM)
    return (
      `<|im_start|>system\n${model.systemPrompt}<|im_end|>\n` +
      `<|im_start|>user\n${userMessage}<|im_end|>\n` +
      `<|im_start|>assistant\n`
    );
  }
}

export class PhiLlamaEngine implements AIEngine {
  private _ready = false;
  private llamaContext: LlamaContext | null = null;
  private modelOption: ModelOption;

  constructor(modelOption: ModelOption) {
    this.modelOption = modelOption;
  }

  async isReady(): Promise<boolean> {
    return this._ready;
  }

  async initialize(): Promise<void> {
    try {
      const modelPath = FileSystem.documentDirectory + this.modelOption.filename;
      const fileInfo = await FileSystem.getInfoAsync(modelPath);

      if (!fileInfo.exists) {
        throw new Error(`Model file ${this.modelOption.filename} not found on device. Please download it first.`);
      }

      this.llamaContext = await initLlama({
        model: modelPath,
        n_ctx: this.modelOption.contextLength,
        n_batch: this.modelOption.batchSize,
        n_threads: this.modelOption.threads,
      });
      this._ready = true;
    } catch (e) {
      console.error('[PhiLlamaEngine] Failed to initialize:', e);
      throw e;
    }
  }

  dispose(): void {
    if (this.llamaContext) {
      this.llamaContext.release();
      this.llamaContext = null;
    }
    this._ready = false;
  }

  getModelInfo(): ModelInfo {
    let speedNum = 10;
    const match = this.modelOption.speed.match(/\d+/);
    if (match) {
      speedNum = parseInt(match[0], 10);
    }

    let sizeBytes = 1_000_000_000;
    if (this.modelOption.size.includes('MB')) {
      sizeBytes = parseFloat(this.modelOption.size) * 1_000_000;
    } else if (this.modelOption.size.includes('GB')) {
      sizeBytes = parseFloat(this.modelOption.size) * 1_000_000_000;
    }

    return {
      name: this.modelOption.name,
      version: '2.5.0',
      quantization: '4-bit GGUF (Q4_K_M)',
      contextLength: this.modelOption.contextLength,
      sizeBytes,
      estimatedSpeed: speedNum,
    };
  }

  async *generate(
    prompt: string,
    options?: GenerationOptions
  ): AsyncGenerator<Token, void, unknown> {
    if (!this.llamaContext) {
      throw new Error('Engine not initialized');
    }

    const { maxTokens, temperature, topP, repetitionPenalty } = {
      ...DEFAULT_GENERATION_OPTIONS,
      ...options,
    };

    const formattedPrompt = buildFormattedPrompt(prompt, this.modelOption);

    const stopSequences = [
      ...this.modelOption.stopTokens,
      ...(options?.stopSequences ?? []),
    ];

    let resolveNext: ((token: Token) => void) | null = null;
    let isDone = false;
    let queue: Token[] = [];

    this.llamaContext.completion(
      {
        prompt: formattedPrompt,
        n_predict: Math.min(maxTokens ?? 256, 256),
        temperature: Math.min(temperature ?? 0.1, 0.3),
        top_p: topP,
        penalty_repeat: repetitionPenalty,
        stop: stopSequences,
      },
      (data: { token: string }) => {
        const token: Token = { text: data.token };
        if (resolveNext) {
          const resolve = resolveNext;
          resolveNext = null;
          resolve(token);
        } else {
          queue.push(token);
        }
      }
    ).then(() => {
      isDone = true;
      if (resolveNext) {
        resolveNext({ text: '' } as Token);
      }
    }).catch(() => {
      isDone = true;
      if (resolveNext) {
        resolveNext({ text: '' } as Token);
      }
    });

    while (!isDone || queue.length > 0) {
      if (options?.signal?.aborted) {
        this.llamaContext.stopCompletion();
        break;
      }
      if (queue.length > 0) {
        yield queue.shift()!;
      } else {
        yield await new Promise<Token>((resolve) => {
          resolveNext = resolve;
        });
      }
    }
  }
}
