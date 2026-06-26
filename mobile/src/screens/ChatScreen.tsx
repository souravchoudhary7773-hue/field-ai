/**
 * ChatScreen — Primary conversational interface
 * Streaming AI responses with RAG context, voice input, and history
 */
import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
  Modal,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { impactLight, impactMedium } from '@core/haptics';
import { Colors, Typography, Spacing, Radius } from '@ui/tokens';
import { ChatBubble, StatusBadge } from '@ui/components';
import { VoiceButton } from '@ui/components/VoiceButton';
import { ScannerButton } from '@ui/components/ScannerButton';
import { Feather } from '@expo/vector-icons';
import { useChatStore } from '@features/chat/ChatStore';
import { useAIEngine } from '@features/ai/useAIEngine';
import { useVoice } from '@features/voice/useVoice';
import { useOCR } from '@features/camera/useOCR';
import { RAGPipeline } from '@features/rag/RAGPipeline';
import type { Message } from '@features/chat/ChatStore';
import * as FileSystem from 'expo-file-system/legacy';
import { MODELS, getModelById } from '@features/ai/ModelRegistry';

const QUICK_PROMPTS = [
  'Explain quantum physics to a 5-year old',
  'Write a Python script to sort an array',
  'Help me practice Spanish conversation',
  'Summarize the history of AI',
];

export function ChatScreen() {
  const [input, setInput] = useState('');
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [modelExists, setModelExists] = useState<boolean | null>(null); // null = checking
  const [showModelSelector, setShowModelSelector] = useState(false);
  
  const { isListening, startListening, stopListening } = useVoice((text) => setInput(text));
  const { isScanning, scannedText, startScan, clearScan } = useOCR();
  const flatListRef = useRef<FlatList<Message>>(null);
  const { generate, isReady, isGenerating, engineError, abort, modelInfo } = useAIEngine();
  
  const {
    activeConversationId,
    activeMessages,
    activeConversation,
    addMessage,
    appendToMessage,
    updateMessage,
    setIsGenerating,
    createConversation,
    loadFromStorage,
    selectedModelId,
    setSelectedModelId,
    generationSettings,
    setGenerationSettings,
    resetGenerationSettings,
  } = useChatStore();

  const messages = activeMessages();
  const ragPipeline = useRef<RAGPipeline | null>(null);
  const activeModel = getModelById(selectedModelId);

  // Check if the selected model file is already downloaded on device
  useEffect(() => {
    let mounted = true;
    const checkModel = async () => {
      try {
        if (Platform.OS === 'web') {
          if (typeof window !== 'undefined' && (window as any).electronAPI) {
            // In Electron, check if the actual model file exists on disk
            const exists = await (window as any).electronAPI.checkModelExists(activeModel.filename);
            if (mounted) {
              setModelExists(exists);
            }
          } else {
            // Web browser fallback
            const downloaded = localStorage.getItem(`model_downloaded_${selectedModelId}`) === 'true';
            if (mounted) {
              setModelExists(downloaded);
            }
          }
          return;
        }

        const info = await FileSystem.getInfoAsync(
          FileSystem.documentDirectory + activeModel.filename
        );
        if (mounted) {
          setModelExists(info.exists);
        }
      } catch {
        if (mounted) {
          setModelExists(false);
        }
      }
    };
    checkModel();
    return () => {
      mounted = false;
    };
  }, [selectedModelId]);

  // Listen for Electron download events
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).electronAPI) {
      const api = (window as any).electronAPI;

      const unsubProgress = api.onDownloadProgress((progress: number) => {
        setDownloadProgress(progress);
      });

      const onComplete = () => {
        setDownloadProgress(null);
        setModelExists(true);
        alert(`Download complete! The app will now load the ${activeModel.name} model.`);
      };
      const unsubComplete = api.onDownloadComplete(onComplete);

      const onError = (err: string) => {
        setDownloadProgress(null);
        alert(`Download failed: ${err}`);
      };
      const unsubError = api.onDownloadError(onError);

      return () => {
        unsubProgress();
        unsubComplete();
        unsubError();
      };
    }
  }, [selectedModelId]);

  const downloadModel = async () => {
    try {
      setDownloadProgress(0);
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && (window as any).electronAPI) {
          // Real download inside Electron main process
          (window as any).electronAPI.downloadModel(activeModel.url, activeModel.filename);
          return;
        } else {
          // Simulated progress for standard web browser
          let progress = 0;
          const interval = setInterval(() => {
            progress += 0.05;
            if (progress >= 1) {
              clearInterval(interval);
              setDownloadProgress(null);
              setModelExists(true);
              try {
                localStorage.setItem(`model_downloaded_${selectedModelId}`, 'true');
              } catch (err) {
                console.error('Failed to save to localStorage:', err);
              }
              alert(`Download complete! The app will now load the ${activeModel.name} model.`);
            } else {
              setDownloadProgress(progress);
            }
          }, 100);
          return;
        }
      }

      const downloadResumable = FileSystem.createDownloadResumable(
        activeModel.url,
        FileSystem.documentDirectory + activeModel.filename,
        {},
        (downloadProgress) => {
          const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
          setDownloadProgress(progress);
        }
      );
      await downloadResumable.downloadAsync();
      setDownloadProgress(null);
      setModelExists(true);
      alert(`Download complete! The app will now load the ${activeModel.name} model.`);
    } catch (e: any) {
      alert('Download failed: ' + e.message);
      setDownloadProgress(null);
    }
  };

  useEffect(() => {
    if (scannedText) {
      setInput((prev) => (prev ? prev + ' ' + scannedText : scannedText));
      clearScan();
      impactMedium();
    }
  }, [scannedText, clearScan]);

  useEffect(() => {
    loadFromStorage();
  }, []);

  useEffect(() => {
    ragPipeline.current = new RAGPipeline();
  }, []);

  useEffect(() => {
    if (!activeConversationId) {
      createConversation();
    }
  }, [activeConversationId]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 50);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isGenerating || !isReady) return;

    const convId = activeConversationId ?? createConversation();
    setInput('');
    Keyboard.dismiss();
    impactLight();

    // Add user message
    addMessage(convId, { role: 'user', content: text });
    scrollToBottom();

    // RAG retrieval
    let prompt = text;
    let ragSources: Message['ragSources'] = [];
    if (ragPipeline.current) {
      try {
        const ctx = await ragPipeline.current.retrieve(text, 3);
        prompt = ctx.prompt;
        ragSources = ctx.chunks.map((c) => ({
          source: c.source,
          section: c.section,
          page: c.page,
        }));
      } catch (e) {
        console.warn('[ChatScreen] RAG failed:', e);
      }
    }

    // Add streaming assistant message
    const assistantMsgId = addMessage(convId, {
      role: 'assistant',
      content: '',
      isStreaming: true,
      ragSources,
    });
    setIsGenerating(true);
    scrollToBottom();

    try {
      await generate(
        prompt,
        (token) => {
          appendToMessage(convId, assistantMsgId, token);
          scrollToBottom();
        },
        {
          maxTokens: generationSettings.maxTokens,
          temperature: generationSettings.temperature,
          repetitionPenalty: generationSettings.repetitionPenalty,
        }
      );
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        updateMessage(convId, assistantMsgId, {
          content: 'Sorry, I encountered an error. Please try again.',
          isStreaming: false,
        });
      }
    } finally {
      updateMessage(convId, assistantMsgId, { isStreaming: false });
      setIsGenerating(false);
    }
  }, [input, isGenerating, isReady, activeConversationId]);

  const accentColor = Colors.brand.primary;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Field AI</Text>
            <TouchableOpacity
              onPress={() => setShowModelSelector(true)}
              style={styles.modelSelectorBtn}
              disabled={downloadProgress !== null}
            >
              <Text style={styles.modelSelectorBtnText}>{activeModel.name}</Text>
              <Feather name="chevron-down" size={12} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>
          <StatusBadge
            status={!isReady ? 'loading' : isGenerating ? 'syncing' : 'ready'}
            label={engineError ? 'Error' : !isReady ? 'Loading...' : isGenerating ? 'Generating...' : 'Offline'}
          />
        </View>

        {/* Model Selection Modal */}
        <Modal
          visible={showModelSelector}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowModelSelector(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select AI Model</Text>
                <TouchableOpacity onPress={() => setShowModelSelector(false)} style={styles.closeBtn}>
                  <Feather name="x" size={24} color={Colors.text.primary} />
                </TouchableOpacity>
              </View>
              
              <Text style={styles.modalSubtitle}>
                Choose the best model for your device. Larger models have higher accuracy but run slower.
              </Text>

              <ScrollView contentContainerStyle={styles.modalScroll}>
                <Text style={styles.modalScrollSectionTitle}>AVAILABLE MODELS</Text>
                {MODELS.map((model) => {
                  const isSelected = model.id === selectedModelId;
                  return (
                    <TouchableOpacity
                      key={model.id}
                      style={[
                        styles.modelCard,
                        isSelected && styles.modelCardSelected
                      ]}
                      onPress={() => {
                        setSelectedModelId(model.id);
                        setShowModelSelector(false);
                      }}
                      disabled={downloadProgress !== null}
                    >
                      <View style={styles.modelCardHeader}>
                        <Text style={styles.modelCardName}>{model.name}</Text>
                        {isSelected && (
                          <View style={styles.selectedBadge}>
                            <Feather name="check" size={12} color="#000" />
                          </View>
                        )}
                      </View>
                      <Text style={styles.modelCardDesc}>{model.description}</Text>
                      <View style={styles.modelSpecs}>
                        <View style={styles.specTag}>
                          <Text style={styles.specText}>Size: {model.size}</Text>
                        </View>
                        <View style={styles.specTag}>
                          <Text style={styles.specText}>RAM: {model.ramUsage}</Text>
                        </View>
                        <View style={styles.specTag}>
                          <Text style={styles.specText}>Speed: {model.speed}</Text>
                        </View>
                        <View style={styles.specTag}>
                          <Text style={styles.specText}>Accuracy: {model.accuracy}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                <View style={styles.modalDivider} />

                <View style={styles.settingsSection}>
                  <View style={styles.settingsHeader}>
                    <Text style={styles.settingsTitle}>AI Parameters</Text>
                    <TouchableOpacity onPress={resetGenerationSettings}>
                      <Text style={styles.resetText}>Reset Defaults</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Preset Quick Select */}
                  <View style={styles.presetContainer}>
                    <TouchableOpacity
                      style={[
                        styles.presetBtn,
                        generationSettings.temperature === 0.0 && styles.presetBtnActive
                      ]}
                      onPress={() => setGenerationSettings({ temperature: 0.0, maxTokens: 256, repetitionPenalty: 1.1 })}
                    >
                      <Text style={[styles.presetText, generationSettings.temperature === 0.0 && styles.presetTextActive]}>Precise (Math)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.presetBtn,
                        generationSettings.temperature === 0.5 && styles.presetBtnActive
                      ]}
                      onPress={() => setGenerationSettings({ temperature: 0.5, maxTokens: 256, repetitionPenalty: 1.1 })}
                    >
                      <Text style={[styles.presetText, generationSettings.temperature === 0.5 && styles.presetTextActive]}>Balanced</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.presetBtn,
                        generationSettings.temperature === 0.9 && styles.presetBtnActive
                      ]}
                      onPress={() => setGenerationSettings({ temperature: 0.9, maxTokens: 384, repetitionPenalty: 1.15 })}
                    >
                      <Text style={[styles.presetText, generationSettings.temperature === 0.9 && styles.presetTextActive]}>Creative</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Temperature Stepper with track */}
                  <View style={styles.settingItemCustom}>
                    <View style={styles.settingHeaderRow}>
                      <View style={styles.settingTitleContainer}>
                        <Feather name="thermometer" size={16} color={Colors.brand.primary} style={styles.settingIcon} />
                        <Text style={styles.settingLabelCustom}>Temperature</Text>
                      </View>
                      <Text style={styles.settingValueText}>{generationSettings.temperature.toFixed(1)}</Text>
                    </View>
                    <Text style={styles.settingDescCustom}>
                      Lower = factual & deterministic (best for math). Higher = creative & random.
                    </Text>
                    <View style={styles.controlRowCustom}>
                      <TouchableOpacity
                        style={styles.stepperBtnCustom}
                        onPress={() => setGenerationSettings({ temperature: Math.max(0.0, generationSettings.temperature - 0.1) })}
                      >
                        <Feather name="minus" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                      
                      <View style={styles.trackBackground}>
                        <View style={[styles.trackFill, { width: `${(generationSettings.temperature / 1.5) * 100}%` }]} />
                      </View>

                      <TouchableOpacity
                        style={styles.stepperBtnCustom}
                        onPress={() => setGenerationSettings({ temperature: Math.min(1.5, generationSettings.temperature + 0.1) })}
                      >
                        <Feather name="plus" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Max Tokens Stepper with track */}
                  <View style={styles.settingItemCustom}>
                    <View style={styles.settingHeaderRow}>
                      <View style={styles.settingTitleContainer}>
                        <Feather name="align-left" size={16} color={Colors.brand.primary} style={styles.settingIcon} />
                        <Text style={styles.settingLabelCustom}>Max Response Length</Text>
                      </View>
                      <Text style={styles.settingValueText}>{generationSettings.maxTokens} tokens</Text>
                    </View>
                    <Text style={styles.settingDescCustom}>
                      Limits the maximum length of generated responses.
                    </Text>
                    <View style={styles.controlRowCustom}>
                      <TouchableOpacity
                        style={styles.stepperBtnCustom}
                        onPress={() => setGenerationSettings({ maxTokens: Math.max(64, generationSettings.maxTokens - 32) })}
                      >
                        <Feather name="minus" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                      
                      <View style={styles.trackBackground}>
                        <View style={[styles.trackFill, { width: `${((generationSettings.maxTokens - 64) / (512 - 64)) * 100}%` }]} />
                      </View>

                      <TouchableOpacity
                        style={styles.stepperBtnCustom}
                        onPress={() => setGenerationSettings({ maxTokens: Math.min(512, generationSettings.maxTokens + 32) })}
                      >
                        <Feather name="plus" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Repetition Penalty Stepper with track */}
                  <View style={styles.settingItemCustom}>
                    <View style={styles.settingHeaderRow}>
                      <View style={styles.settingTitleContainer}>
                        <Feather name="repeat" size={16} color={Colors.brand.primary} style={styles.settingIcon} />
                        <Text style={styles.settingLabelCustom}>Repetition Penalty</Text>
                      </View>
                      <Text style={styles.settingValueText}>{generationSettings.repetitionPenalty.toFixed(2)}</Text>
                    </View>
                    <Text style={styles.settingDescCustom}>
                      Reduces the likelihood of repeating sentences or phrases.
                    </Text>
                    <View style={styles.controlRowCustom}>
                      <TouchableOpacity
                        style={styles.stepperBtnCustom}
                        onPress={() => setGenerationSettings({ repetitionPenalty: Math.max(1.0, generationSettings.repetitionPenalty - 0.05) })}
                      >
                        <Feather name="minus" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                      
                      <View style={styles.trackBackground}>
                        <View style={[styles.trackFill, { width: `${((generationSettings.repetitionPenalty - 1.0) / (1.5 - 1.0)) * 100}%` }]} />
                      </View>

                      <TouchableOpacity
                        style={styles.stepperBtnCustom}
                        onPress={() => setGenerationSettings({ repetitionPenalty: Math.min(1.5, generationSettings.repetitionPenalty + 0.05) })}
                      >
                        <Feather name="plus" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Show checking indicator, download screen, or chat */}
        {modelExists === null ? (
          // Still checking if model file exists
          <View style={styles.downloadState}>
            <ActivityIndicator color={Colors.brand.primary} size="large" />
            <Text style={[styles.emptyTitle, { marginTop: 16, fontSize: 14 }]}>Checking for AI model...</Text>
          </View>
        ) : !modelExists ? (
          <ScrollView contentContainerStyle={styles.downloadScroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.emptyTitle}>AI Model Required</Text>
            <Text style={styles.downloadSubtitle}>
              To chat offline, you need to download a language model. Select the best option for your phone:
            </Text>

            <View style={styles.modelListContainer}>
              {MODELS.map((model) => {
                const isSelected = model.id === selectedModelId;
                return (
                  <TouchableOpacity
                    key={model.id}
                    style={[
                      styles.modelCard,
                      isSelected && styles.modelCardSelected
                    ]}
                    onPress={() => setSelectedModelId(model.id)}
                    disabled={downloadProgress !== null}
                  >
                    <View style={styles.modelCardHeader}>
                      <Text style={styles.modelCardName}>{model.name}</Text>
                      <View style={[styles.radioOutline, isSelected && styles.radioOutlineSelected]}>
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                    </View>
                    <Text style={styles.modelCardDesc}>{model.description}</Text>
                    <View style={styles.modelSpecs}>
                      <View style={styles.specTag}>
                        <Text style={styles.specText}>Size: {model.size}</Text>
                      </View>
                      <View style={styles.specTag}>
                        <Text style={styles.specText}>RAM: {model.ramUsage}</Text>
                      </View>
                      <View style={styles.specTag}>
                        <Text style={styles.specText}>Speed: {model.speed}</Text>
                      </View>
                      <View style={styles.specTag}>
                        <Text style={styles.specText}>Accuracy: {model.accuracy}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {downloadProgress !== null ? (
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${downloadProgress * 100}%` }]} />
                </View>
                <Text style={styles.progressText}>
                  Downloading {activeModel.name}... {Math.round(downloadProgress * 100)}%
                </Text>
              </View>
            ) : (
              <TouchableOpacity style={styles.downloadButton} onPress={downloadModel}>
                <Feather name="download" size={20} color="#000000" />
                <Text style={styles.downloadButtonText}>Download {activeModel.name} ({activeModel.size})</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        ) : (
          <>
            {/* Model loaded but engine still initializing (can take 5-15s on budget hardware) */}
            {!isReady && (
              <View style={styles.loadingModelState}>
                <ActivityIndicator color={Colors.brand.primary} size="large" />
                <Text style={styles.emptyTitle}>Loading AI Model</Text>
                <Text style={styles.offlineNote}>
                  Starting the offline AI engine...{`\n`}This takes ~5-15 seconds on first load.
                </Text>
              </View>
            )}
            {isReady && messages.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconWrapper}>
                  <Feather name="cpu" size={40} color="#000000" />
                </View>
                <Text style={styles.emptyTitle}>How can I help you today?</Text>
                <View style={styles.quickPromptsContainer}>
                  {QUICK_PROMPTS.map((prompt) => (
                    <TouchableOpacity
                      key={prompt}
                      style={styles.quickPromptChip}
                      onPress={() => setInput(prompt)}
                    >
                      <Text style={styles.quickPromptText}>
                        {prompt}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <ChatBubble
                    role={item.role}
                    content={item.content}
                    isStreaming={item.isStreaming}
                    accentColor={accentColor}
                    timestamp={item.timestamp}
                    ragSources={item.ragSources}
                  />
                )}
                contentContainerStyle={styles.messagesList}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={scrollToBottom}
              />
            )}
          </>
        )}

        {/* Input area */}
        <View style={styles.inputArea}>
          <View style={styles.inputRow}>
            <ScannerButton isScanning={isScanning} onPress={startScan} />
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder={'Message Assistant...'}
              placeholderTextColor={Colors.text.secondary}
              multiline
              maxLength={1000}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              blurOnSubmit={false}
            />
            {isGenerating ? (
              <TouchableOpacity style={styles.sendBtn} onPress={abort}>
                <View style={[styles.sendIconWrapper, { backgroundColor: '#333' }]}>
                  <Feather name="square" size={14} color="#FFFFFF" />
                </View>
              </TouchableOpacity>
            ) : input.trim() ? (
              <TouchableOpacity
                style={[styles.sendBtn, !isReady && styles.sendBtnDisabled]}
                onPress={sendMessage}
                disabled={!isReady}
              >
                {!isReady ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <View style={styles.sendIconWrapper}>
                    <Feather name="arrow-up" size={20} color="#000000" />
                  </View>
                )}
              </TouchableOpacity>
            ) : (
              <VoiceButton
                isListening={isListening}
                onPressIn={startListening}
                onPressOut={stopListening}
              />
            )}
          </View>
          <Text style={styles.offlineNote}>
            🔒 All AI processing happens on your device — no internet required
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.base },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    backgroundColor: Colors.bg.base,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  headerTitle: {
    fontSize: Typography.size.lg,
    fontFamily: Typography.family.semiBold,
    color: Colors.text.primary,
  },
  modelSelectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  modelSelectorBtnText: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontFamily: Typography.family.regular,
  },
  messagesList: { paddingVertical: Spacing[4] },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[8],
    gap: Spacing[4],
  },
  emptyIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[2],
  },
  emptyTitle: {
    fontSize: Typography.size.xl,
    fontFamily: Typography.family.semiBold,
    color: Colors.text.primary,
    textAlign: 'center',
    marginBottom: Spacing[2],
  },
  quickPromptsContainer: {
    width: '100%',
    gap: Spacing[3],
  },
  quickPromptChip: {
    borderRadius: Radius.xl,
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[4],
    backgroundColor: Colors.bg.surface,
  },
  quickPromptText: {
    fontSize: Typography.size.base,
    fontFamily: Typography.family.regular,
    color: Colors.text.primary,
  },
  inputArea: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[2],
    gap: Spacing[2],
    backgroundColor: Colors.bg.base,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    paddingHorizontal: Spacing[2],
    paddingVertical: Spacing[1],
    backgroundColor: Colors.bg.surface,
  },
  input: {
    flex: 1,
    fontSize: Typography.size.base,
    fontFamily: Typography.family.regular,
    color: Colors.text.primary,
    maxHeight: 120,
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[2],
  },
  sendBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing[1],
  },
  sendBtnDisabled: { opacity: 0.5 },
  sendIconWrapper: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineNote: {
    fontSize: Typography.size.xs,
    fontFamily: Typography.family.regular,
    color: Colors.text.tertiary,
    textAlign: 'center',
  },
  downloadState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  downloadScroll: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  downloadSubtitle: {
    fontSize: 14,
    fontFamily: Typography.family.regular,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  modelListContainer: {
    width: '100%',
    gap: 16,
    marginBottom: 32,
  },
  modelCard: {
    backgroundColor: Colors.bg.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#222',
  },
  modelCardSelected: {
    borderColor: Colors.brand.primary,
    backgroundColor: '#121212',
  },
  modelCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modelCardName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
    fontFamily: Typography.family.semiBold,
  },
  radioOutline: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#555',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOutlineSelected: {
    borderColor: Colors.brand.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.brand.primary,
  },
  modelCardDesc: {
    fontSize: 13,
    color: Colors.text.secondary,
    lineHeight: 18,
    marginBottom: 12,
    fontFamily: Typography.family.regular,
  },
  modelSpecs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  specTag: {
    backgroundColor: '#1e1e1e',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  specText: {
    fontSize: 11,
    color: Colors.text.primary,
    fontWeight: '500',
    fontFamily: Typography.family.medium,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.brand.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 24,
    width: '100%',
    justifyContent: 'center',
  },
  downloadButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Typography.family.semiBold,
    marginLeft: 8,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 12,
    backgroundColor: '#222',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.brand.primary,
  },
  progressText: {
    color: Colors.text.secondary,
    marginTop: 12,
    fontSize: 14,
    fontFamily: Typography.family.regular,
    textAlign: 'center',
  },
  loadingModelState: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 12,
    backgroundColor: Colors.bg.base,
    zIndex: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.bg.base,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text.primary,
    fontFamily: Typography.family.semiBold,
  },
  modalSubtitle: {
    fontSize: 14,
    color: Colors.text.secondary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    lineHeight: 20,
    fontFamily: Typography.family.regular,
  },
  closeBtn: {
    padding: 4,
  },
  modalScroll: {
    padding: 20,
    gap: 16,
  },
  selectedBadge: {
    backgroundColor: Colors.brand.primary,
    borderRadius: 10,
    padding: 2,
  },
  modalScrollSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text.tertiary,
    marginBottom: 8,
    letterSpacing: 1,
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#222',
    marginVertical: 20,
  },
  settingsSection: {
    gap: 16,
  },
  settingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  settingsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
    fontFamily: Typography.family.semiBold,
  },
  resetText: {
    fontSize: 13,
    color: Colors.brand.primary,
    fontWeight: '600',
    fontFamily: Typography.family.medium,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bg.surface,
    padding: 12,
    borderRadius: 12,
    gap: 12,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.primary,
    fontFamily: Typography.family.medium,
    marginBottom: 2,
  },
  settingDesc: {
    fontSize: 11,
    color: Colors.text.tertiary,
    lineHeight: 14,
    fontFamily: Typography.family.regular,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  presetContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  presetBtn: {
    flex: 1,
    backgroundColor: '#1c1c1e',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  presetBtnActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.secondary,
    fontFamily: Typography.family.medium,
  },
  presetTextActive: {
    color: '#000000',
  },
  settingItemCustom: {
    backgroundColor: Colors.bg.surface,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  settingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingIcon: {
    marginRight: 2,
  },
  settingLabelCustom: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.primary,
    fontFamily: Typography.family.semiBold,
  },
  settingValueText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.brand.primary,
    fontFamily: Typography.family.medium,
  },
  settingDescCustom: {
    fontSize: 11,
    color: Colors.text.tertiary,
    lineHeight: 15,
    fontFamily: Typography.family.regular,
  },
  controlRowCustom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 12,
  },
  stepperBtnCustom: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2c2c2e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackBackground: {
    flex: 1,
    height: 6,
    backgroundColor: '#1c1c1e',
    borderRadius: 3,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    backgroundColor: Colors.brand.primary,
    borderRadius: 3,
  },
});
