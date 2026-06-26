export interface ModelOption {
  id: string;
  name: string;
  filename: string;
  url: string;
  size: string;
  ramUsage: string;
  speed: string;
  accuracy: string;
  description: string;
  stopTokens: string[];
  systemPrompt: string;
  contextLength: number;
  batchSize: number;
  threads: number;
  templateType: 'chatml' | 'llama3' | 'phi3';
}

export const MODELS: ModelOption[] = [
  {
    id: 'smollm_135m',
    name: 'SmolLM2-135M (Legacy/Low-End)',
    filename: 'smollm2-135m-instruct-q4.gguf',
    url: 'https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct-GGUF/resolve/main/smollm2-135m-instruct-q4_k_m.gguf',
    size: '130 MB',
    ramUsage: '300 MB',
    speed: '~40 tok/s',
    accuracy: '⭐',
    description: 'Ultra-fast, tiny download. Designed to run on very old or low-end devices with 2GB-4GB RAM.',
    stopTokens: ['<|im_end|>', '<|endoftext|>', '<|im_start|>'],
    systemPrompt:
      'You are a concise AI assistant. Give short answers. Keep it brief.',
    contextLength: 512,
    batchSize: 128,
    threads: 4,
    templateType: 'chatml',
  },
  {
    id: 'qwen_0.5b',
    name: 'Qwen2.5-0.5B (Speed Optimized)',
    filename: 'qwen2.5-0.5b-instruct-q4.gguf',
    url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',
    size: '350 MB',
    ramUsage: '600 MB',
    speed: '~18 tok/s',
    accuracy: '⭐⭐',
    description: 'Extremely fast and responsive. Ideal for basic inquiries on budget/mid-range hardware.',
    stopTokens: ['<|im_end|>', '<|endoftext|>', '<|im_start|>'],
    systemPrompt:
      'You are a concise, accurate AI assistant. Give direct, short answers. For math, compute the answer and show only the key steps. Never add unnecessary explanation or filler text.',
    contextLength: 512,
    batchSize: 128,
    threads: 4,
    templateType: 'chatml',
  },
  {
    id: 'llama_1b',
    name: 'Llama-3.2-1B (Balanced)',
    filename: 'llama-3.2-1b-instruct-q4_k_m.gguf',
    url: 'https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    size: '700 MB',
    ramUsage: '1.0 GB',
    speed: '~12 tok/s',
    accuracy: '⭐⭐⭐',
    description: 'Meta\'s lightweight model. Offers a great balance between size, speed, and capabilities.',
    stopTokens: ['<|eot_id|>', '<|end_of_text|>', '<|start_header_id|>'],
    systemPrompt:
      'You are a concise, accurate AI assistant. Give direct, short answers. For math, compute the answer and show only the key steps. Never add unnecessary explanation or filler text.',
    contextLength: 512,
    batchSize: 128,
    threads: 4,
    templateType: 'llama3',
  },
  {
    id: 'qwen_1.5b',
    name: 'Qwen2.5-1.5B (Recommended)',
    filename: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
    url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    size: '1.0 GB',
    ramUsage: '1.5 GB',
    speed: '~9 tok/s',
    accuracy: '⭐⭐⭐⭐',
    description: 'Great quality, strong general conversation, and much better math accuracy.',
    stopTokens: ['<|im_end|>', '<|endoftext|>', '<|im_start|>'],
    systemPrompt:
      'You are a concise, accurate AI assistant. Give direct, short answers. For math, compute the answer and show only the key steps. Never add unnecessary explanation or filler text.',
    contextLength: 512,
    batchSize: 128,
    threads: 4,
    templateType: 'chatml',
  },
  {
    id: 'llama_3b',
    name: 'Llama-3.2-3B (High Quality)',
    filename: 'llama-3.2-3b-instruct-q4_k_m.gguf',
    url: 'https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf',
    size: '2.0 GB',
    ramUsage: '2.5 GB',
    speed: '~5 tok/s',
    accuracy: '⭐⭐⭐⭐⭐',
    description: 'Highest accuracy, best math and reasoning capability. Slower generation speed.',
    stopTokens: ['<|eot_id|>', '<|end_of_text|>', '<|start_header_id|>'],
    systemPrompt:
      'You are a concise, accurate AI assistant. Give direct, short answers. For math, compute the answer and show only the key steps. Never add unnecessary explanation or filler text.',
    contextLength: 512,
    batchSize: 128,
    threads: 4,
    templateType: 'llama3',
  },
  {
    id: 'phi_3.5b',
    name: 'Phi-3.5-mini (Flagship)',
    filename: 'phi-3.5-mini-instruct-q4_k_m.gguf',
    url: 'https://huggingface.co/bartowski/Phi-3.5-mini-instruct-GGUF/resolve/main/Phi-3.5-mini-instruct-Q4_K_M.gguf',
    size: '2.4 GB',
    ramUsage: '3.0 GB',
    speed: '~15 tok/s (Flagship)',
    accuracy: '⭐⭐⭐⭐⭐',
    description: 'Microsoft\'s powerful 3.8B model. Superb logic, coding, and comprehension. Runs fast on premium chips.',
    stopTokens: ['<|end|>', '<|endoftext|>', '<|user|>', '<|assistant|>'],
    systemPrompt:
      'You are a concise, accurate AI assistant. Give direct, short answers. For math, compute the answer and show only the key steps. Never add unnecessary explanation or filler text.',
    contextLength: 512,
    batchSize: 128,
    threads: 4,
    templateType: 'phi3',
  },
  {
    id: 'llama_8b',
    name: 'Llama-3-8B (Ultra Flagship Pro)',
    filename: 'meta-llama-3-8b-instruct-q4_k_m.gguf',
    url: 'https://huggingface.co/MaziyarPanahi/Meta-Llama-3-8B-Instruct-GGUF/resolve/main/Meta-Llama-3-8B-Instruct.Q4_K_M.gguf',
    size: '4.7 GB',
    ramUsage: '5.5 GB',
    speed: '~10 tok/s (Flagship)',
    accuracy: '⭐⭐⭐⭐⭐⭐',
    description: 'Top-tier 8B model. Advanced coding, complex math, and deep creative reasoning. Needs 12GB+ RAM.',
    stopTokens: ['<|eot_id|>', '<|end_of_text|>', '<|start_header_id|>'],
    systemPrompt:
      'You are a concise, accurate AI assistant. Give direct, short answers. For math, compute the answer and show only the key steps. Never add unnecessary explanation or filler text.',
    contextLength: 512,
    batchSize: 128,
    threads: 4,
    templateType: 'llama3',
  },
];

export const DEFAULT_MODEL = MODELS[1]; // qwen_0.5b

export function getModelById(id: string): ModelOption {
  return MODELS.find((m) => m.id === id) || DEFAULT_MODEL;
}
