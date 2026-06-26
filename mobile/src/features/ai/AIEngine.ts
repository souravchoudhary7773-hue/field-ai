/**
 * AIEngine — Abstract interface for on-device language model inference
 *
 * Concrete implementations:
 *  - MockAIEngine     (development, simulates streaming)
 *  - PhiMLXEngine     (iOS, Apple MLX framework)
 *  - PhiONNXEngine    (Android, ONNX Runtime)
 *  - LlamaCppEngine   (fallback, universal GGUF)
 */

export interface GenerationOptions {
  /** How many tokens to generate max */
  maxTokens?: number;
  /** 0=deterministic, 1=creative. Use 0.3 for technical/emergency guidance */
  temperature?: number;
  /** Top-p nucleus sampling */
  topP?: number;
  /** Penalize repeated tokens */
  repetitionPenalty?: number;
  /** Stop generation at these strings */
  stopSequences?: string[];
  /** Abort signal for cancellation */
  signal?: AbortSignal;
}

export interface Token {
  text: string;
  /** Probability of this token (0-1), undefined if not available */
  logprob?: number;
}

export interface ModelInfo {
  name: string;
  version: string;
  quantization: string;
  contextLength: number;
  sizeBytes: number;
  /** Estimated tokens/sec on this device */
  estimatedSpeed: number;
}

export interface AIEngine {
  /** Check if the model is loaded and ready */
  isReady(): Promise<boolean>;

  /** Load the model into memory. Call once at app start. */
  initialize(): Promise<void>;

  /** Release model from memory */
  dispose(): void;

  /** Get model metadata */
  getModelInfo(): ModelInfo;

  /**
   * Generate a response as a streaming async generator.
   * Yields tokens one at a time as they are generated.
   *
   * @example
   * for await (const token of engine.generate(prompt, options)) {
   *   setResponse(prev => prev + token.text);
   * }
   */
  generate(
    prompt: string,
    options?: GenerationOptions
  ): AsyncGenerator<Token, void, unknown>;
}

export const DEFAULT_GENERATION_OPTIONS: Required<
  Omit<GenerationOptions, 'stopSequences' | 'signal'>
> = {
  maxTokens: 512,
  temperature: 0.3,
  topP: 0.9,
  repetitionPenalty: 1.1,
};

export const DEFAULT_STOP_SEQUENCES = ['\n\nUser:', '##', '<|end|>', '<|endoftext|>'];
