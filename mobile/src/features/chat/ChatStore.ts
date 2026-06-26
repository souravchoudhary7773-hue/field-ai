/**
 * ChatStore — Zustand store for conversation state
 */
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  ragSources?: Array<{ source: string; section: string; page: number }>;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Manual {
  id: string;
  brand: string;
  model: string;
  type: string;
  pages: number;
  updated: string;
}

export interface DocumentChunk {
  id: string;
  text: string;
  source: string;
  section: string;
  page: number;
  score?: number;
  manualId?: string;
}

export const DEFAULT_MANUALS: Manual[] = [
  { id: 'kb1', brand: 'Science', model: 'Quantum Mechanics Overview', type: 'Physics', pages: 142, updated: '2024-01' },
  { id: 'kb2', brand: 'Programming', model: 'Python Language Reference', type: 'Coding', pages: 298, updated: '2024-02' },
  { id: 'kb3', brand: 'AI', model: 'Artificial Intelligence Fundamentals', type: 'Science', pages: 187, updated: '2023-12' },
  { id: 'kb4', brand: 'Math', model: 'Calculus and Linear Algebra', type: 'Math', pages: 365, updated: '2024-01' },
  { id: 'kb5', brand: 'History', model: 'World History Volume 1', type: 'History', pages: 434, updated: '2024-03' },
];

export const DEFAULT_CHUNKS: DocumentChunk[] = [
  {
    id: 'kb-001',
    text: 'Quantum computing is a rapidly-emerging technology that harnesses the laws of quantum mechanics to solve problems too complex for classical computers. It relies on qubits, which can exist in multiple states simultaneously (superposition).',
    source: 'Quantum Mechanics Overview',
    section: 'Introduction',
    page: 1,
    manualId: 'kb1',
  },
  {
    id: 'kb-002',
    text: 'Python is a high-level, general-purpose programming language. Its design philosophy emphasizes code readability with the use of significant indentation. Python is dynamically typed and garbage-collected.',
    source: 'Python Language Reference',
    section: 'Language Reference',
    page: 4,
    manualId: 'kb2',
  },
  {
    id: 'kb-003',
    text: 'Artificial Intelligence (AI) is intelligence demonstrated by machines, as opposed to natural intelligence displayed by animals including humans. AI research has been defined as the field of study of intelligent agents.',
    source: 'Artificial Intelligence Fundamentals',
    section: 'Definitions',
    page: 12,
    manualId: 'kb3',
  },
];

interface ChatState {
  // Current session
  activeConversationId: string | null;
  conversations: Record<string, Conversation>;
  isGenerating: boolean;

  // Conversation management
  createConversation: () => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;

  // Messaging
  addMessage: (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => string;
  updateMessage: (conversationId: string, messageId: string, updates: Partial<Message>) => void;
  appendToMessage: (conversationId: string, messageId: string, text: string) => void;
  setIsGenerating: (value: boolean) => void;

  // Computed
  activeConversation: () => Conversation | null;
  activeMessages: () => Message[];

  // Model selection
  selectedModelId: string;
  setSelectedModelId: (id: string) => void;

  // Generation parameters
  generationSettings: {
    temperature: number;
    maxTokens: number;
    repetitionPenalty: number;
  };
  setGenerationSettings: (updates: Partial<ChatState['generationSettings']>) => void;
  resetGenerationSettings: () => void;

  // Manuals & RAG Chunks state
  manuals: Manual[];
  chunks: DocumentChunk[];
  addManual: (
    manual: Omit<Manual, 'id' | 'updated' | 'pages'> & { pages?: number },
    content: string
  ) => void;
  deleteManual: (id: string) => void;

  // Persistence
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;
}

const STORAGE_KEY = '@field_ai_conversations';

export const useChatStore = create<ChatState>((set, get) => ({
  activeConversationId: null,
  conversations: {},
  isGenerating: false,
  selectedModelId: 'qwen_0.5b',
  setSelectedModelId: (id) => {
    set({ selectedModelId: id });
    get().saveToStorage();
  },

  generationSettings: {
    temperature: 0.1,
    maxTokens: 256,
    repetitionPenalty: 1.1,
  },
  setGenerationSettings: (updates) => {
    set((state) => ({
      generationSettings: { ...state.generationSettings, ...updates },
    }));
    get().saveToStorage();
  },
  resetGenerationSettings: () => {
    set({
      generationSettings: {
        temperature: 0.1,
        maxTokens: 256,
        repetitionPenalty: 1.1,
      },
    });
    get().saveToStorage();
  },

  manuals: DEFAULT_MANUALS,
  chunks: DEFAULT_CHUNKS,

  addManual: (manualData, content) => {
    const manualId = `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const paragraphs = content
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const newChunks: DocumentChunk[] = paragraphs.map((paragraph, index) => ({
      id: `chunk_${manualId}_${index}`,
      text: paragraph,
      source: manualData.model,
      section: `Content Section ${Math.floor(index / 2) + 1}`,
      page: 1 + Math.floor(index / 2),
      manualId: manualId,
    }));

    const pages = manualData.pages || Math.max(1, Math.ceil(paragraphs.length / 2));
    const newManual: Manual = {
      id: manualId,
      brand: manualData.brand,
      model: manualData.model,
      type: manualData.type,
      pages: pages,
      updated: new Date().toISOString().slice(0, 7),
    };

    set((state) => ({
      manuals: [...state.manuals, newManual],
      chunks: [...state.chunks, ...newChunks],
    }));
    get().saveToStorage();
  },

  deleteManual: (id) => {
    set((state) => ({
      manuals: state.manuals.filter((m) => m.id !== id),
      chunks: state.chunks.filter((c) => c.manualId !== id),
    }));
    get().saveToStorage();
  },

  createConversation: () => {
    const id = `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date();
    const conversation: Conversation = {
      id,
      title: 'New Session',
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    set((state) => ({
      conversations: { ...state.conversations, [id]: conversation },
      activeConversationId: id,
    }));
    get().saveToStorage();
    return id;
  },

  selectConversation: (id) => set({ activeConversationId: id }),

  deleteConversation: (id) => {
    set((state) => {
      const next = { ...state.conversations };
      delete next[id];
      return {
        conversations: next,
        activeConversationId:
          state.activeConversationId === id ? null : state.activeConversationId,
      };
    });
    get().saveToStorage();
  },

  addMessage: (conversationId, message) => {
    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newMessage: Message = {
      ...message,
      id,
      timestamp: new Date(),
    };
    set((state) => {
      const conv = state.conversations[conversationId];
      if (!conv) return state;
      const updatedConv = {
        ...conv,
        messages: [...conv.messages, newMessage],
        updatedAt: new Date(),
      };
      // Auto-title from first user message
      if (newMessage.role === 'user' && conv.messages.length === 0) {
        updatedConv.title = newMessage.content.slice(0, 40) + (newMessage.content.length > 40 ? '...' : '');
      }
      return {
        conversations: { ...state.conversations, [conversationId]: updatedConv },
      };
    });
    return id;
  },

  updateMessage: (conversationId, messageId, updates) => {
    set((state) => {
      const conv = state.conversations[conversationId];
      if (!conv) return state;
      return {
        conversations: {
          ...state.conversations,
          [conversationId]: {
            ...conv,
            messages: conv.messages.map((m) =>
              m.id === messageId ? { ...m, ...updates } : m
            ),
          },
        },
      };
    });
  },

  appendToMessage: (conversationId, messageId, text) => {
    set((state) => {
      const conv = state.conversations[conversationId];
      if (!conv) return state;
      return {
        conversations: {
          ...state.conversations,
          [conversationId]: {
            ...conv,
            messages: conv.messages.map((m) =>
              m.id === messageId ? { ...m, content: m.content + text } : m
            ),
          },
        },
      };
    });
  },

  setIsGenerating: (value) => set({ isGenerating: value }),

  activeConversation: () => {
    const { activeConversationId, conversations } = get();
    return activeConversationId ? conversations[activeConversationId] ?? null : null;
  },

  activeMessages: () => {
    const conv = get().activeConversation();
    return conv?.messages ?? [];
  },

  loadFromStorage: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const conversations: Record<string, Conversation> = {};
      
      let loadedManuals = DEFAULT_MANUALS;
      let loadedChunks = DEFAULT_CHUNKS;

      if (raw) {
        const data = JSON.parse(raw);
        for (const [id, conv] of Object.entries(data.conversations ?? {})) {
          const c = conv as Conversation;
          conversations[id] = {
            ...c,
            createdAt: new Date(c.createdAt),
            updatedAt: new Date(c.updatedAt),
            messages: c.messages.map((m: Message) => ({
              ...m,
              timestamp: new Date(m.timestamp),
            })),
          };
        }
        loadedManuals = data.manuals ?? DEFAULT_MANUALS;
        loadedChunks = data.chunks ?? DEFAULT_CHUNKS;

        set({
          conversations,
          activeConversationId: data.activeConversationId ?? null,
          selectedModelId: data.selectedModelId ?? 'qwen_0.5b',
          generationSettings: data.generationSettings ?? {
            temperature: 0.1,
            maxTokens: 256,
            repetitionPenalty: 1.1,
          },
          manuals: loadedManuals,
          chunks: loadedChunks,
        });
      } else {
        set({
          manuals: DEFAULT_MANUALS,
          chunks: DEFAULT_CHUNKS,
        });
      }
    } catch (e) {
      console.warn('[ChatStore] Failed to load from storage:', e);
      set({
        manuals: DEFAULT_MANUALS,
        chunks: DEFAULT_CHUNKS,
      });
    }
  },

  saveToStorage: async () => {
    try {
      const { conversations, activeConversationId, selectedModelId, generationSettings, manuals, chunks } = get();
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ conversations, activeConversationId, selectedModelId, generationSettings, manuals, chunks })
      );
    } catch (e) {
      console.warn('[ChatStore] Failed to save to storage:', e);
    }
  },
}));
