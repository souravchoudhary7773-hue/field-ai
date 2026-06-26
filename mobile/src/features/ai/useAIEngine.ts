/**
 * useAIEngine — React hook for AI engine lifecycle management
 *
 * Handles initialization, cleanup, streaming generation, and abort.
 * Reacts to selected model changes to swap engines seamlessly.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import type { AIEngine, GenerationOptions, ModelInfo } from './AIEngine';
import { createAIEngine } from './AIEngineFactory';
import { useChatStore } from '@features/chat/ChatStore';

interface UseAIEngineReturn {
  engine: AIEngine | null;
  isReady: boolean;
  isGenerating: boolean;
  engineError: string | null;
  modelInfo: ModelInfo | null;
  generate: (
    prompt: string,
    onToken: (token: string) => void,
    options?: GenerationOptions
  ) => Promise<string>;
  abort: () => void;
}

export function useAIEngine(): UseAIEngineReturn {
  const [engine, setEngine] = useState<AIEngine | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const selectedModelId = useChatStore((state) => state.selectedModelId);

  useEffect(() => {
    let mounted = true;
    setIsReady(false);
    setEngineError(null);
    let createdEngine: AIEngine | null = null;

    createAIEngine(selectedModelId)
      .then((eng) => {
        if (!mounted) {
          eng.dispose();
          return;
        }
        createdEngine = eng;
        setEngine(eng);
        setModelInfo(eng.getModelInfo());
        setIsReady(true);
      })
      .catch((e) => {
        if (mounted) {
          setEngineError(e.message);
        }
      });

    return () => {
      mounted = false;
      if (createdEngine) {
        createdEngine.dispose();
      }
      setEngine((prev) => {
        if (prev && prev !== createdEngine) {
          prev.dispose();
        }
        return null;
      });
    };
  }, [selectedModelId]);

  const abort = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsGenerating(false);
  }, []);

  const generate = useCallback(
    async (
      prompt: string,
      onToken: (token: string) => void,
      options?: GenerationOptions
    ): Promise<string> => {
      if (!engine || !isReady) throw new Error('AI engine not ready');
      if (isGenerating) abort();

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsGenerating(true);

      let fullResponse = '';

      try {
        const gen = engine.generate(prompt, {
          ...options,
          signal: controller.signal,
        });

        for await (const token of gen) {
          if (controller.signal.aborted) break;
          fullResponse += token.text;
          onToken(token.text);
        }
      } finally {
        setIsGenerating(false);
      }

      return fullResponse;
    },
    [engine, isReady, isGenerating, abort]
  );

  return { engine, isReady, isGenerating, engineError, modelInfo, generate, abort };
}
