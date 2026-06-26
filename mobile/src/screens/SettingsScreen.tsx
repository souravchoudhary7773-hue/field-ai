/**
 * SettingsScreen — Model info, sync controls, mode switcher
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Radius } from '@ui/tokens';
import { GlassCard, StatusBadge } from '@ui/components';
import { useChatStore } from '@features/chat/ChatStore';
import { MODELS, getModelById } from '@features/ai/ModelRegistry';
import { Feather } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as FileSystem from 'expo-file-system/legacy';

interface Props {
  navigation: NativeStackNavigationProp<any>;
}

export function SettingsScreen({ navigation }: Props) {
  const {
    conversations,
    deleteConversation,
    selectedModelId,
    setSelectedModelId,
  } = useChatStore();
  
  const [isOnline, setIsOnline] = useState(false);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [downloadedModels, setDownloadedModels] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (Platform.OS === 'web') {
      setIsOnline(navigator.onLine);
    } else {
      import('expo-network').then((Network) =>
        Network.getNetworkStateAsync().then((s) => setIsOnline(!!s.isInternetReachable))
      );
    }
  }, []);

  // Scan which models are already downloaded on the device
  useEffect(() => {
    const scanModels = async () => {
      const statuses: Record<string, boolean> = {};
      for (const m of MODELS) {
        try {
          const info = await FileSystem.getInfoAsync(FileSystem.documentDirectory + m.filename);
          statuses[m.id] = info.exists;
        } catch {
          statuses[m.id] = false;
        }
      }
      setDownloadedModels(statuses);
    };
    scanModels();
  }, [selectedModelId, showModelSelector]);

  const activeModel = getModelById(selectedModelId);
  const convCount = Object.keys(conversations).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Settings</Text>

        {/* Connection Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>CONNECTIVITY</Text>
          <GlassCard>
            <View style={styles.row}>
              <View>
                <Text style={styles.rowLabel}>Network Status</Text>
                <Text style={styles.rowSub}>
                  {isOnline ? 'Connected — manual sync available' : 'Offline — AI running locally'}
                </Text>
              </View>
              <StatusBadge status={isOnline ? 'online' : 'offline'} />
            </View>
          </GlassCard>
        </View>

        {/* AI Model Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ON-DEVICE AI MODEL</Text>
          <GlassCard>
            <View style={styles.modelInfo}>
              <TouchableOpacity onPress={() => setShowModelSelector(true)} style={styles.row}>
                <View style={styles.rowLabelContainer}>
                  <Text style={styles.rowLabel}>Model</Text>
                  <Text style={styles.rowSub}>Tap to change active model</Text>
                </View>
                <View style={styles.valueWithChevron}>
                  <Text style={styles.rowValue}>{activeModel.name}</Text>
                  <Feather name="chevron-right" size={16} color={Colors.text.secondary} />
                </View>
              </TouchableOpacity>
              
              <View style={styles.divider} />
              
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Quantization</Text>
                <Text style={styles.rowValue}>INT4 Q4_K_M</Text>
              </View>
              <View style={styles.divider} />
              
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Context Length</Text>
                <Text style={styles.rowValue}>{activeModel.contextLength} tokens</Text>
              </View>
              <View style={styles.divider} />
              
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Est. Speed</Text>
                <Text style={styles.rowValue}>{activeModel.speed}</Text>
              </View>
              <View style={styles.divider} />
              
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Model Size</Text>
                <Text style={styles.rowValue}>{activeModel.size}</Text>
              </View>
            </View>
          </GlassCard>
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
                <Text style={styles.modalTitle}>Select Active Model</Text>
                <TouchableOpacity onPress={() => setShowModelSelector(false)} style={styles.closeBtn}>
                  <Feather name="x" size={24} color={Colors.text.primary} />
                </TouchableOpacity>
              </View>
              
              <Text style={styles.modalSubtitle}>
                Choose the best model for your device. If you select a model you haven't downloaded, you will be prompted to download it in the chat interface.
              </Text>

              <ScrollView contentContainerStyle={styles.modalScroll}>
                {MODELS.map((model) => {
                  const isSelected = model.id === selectedModelId;
                  const isDownloaded = downloadedModels[model.id];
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
                    >
                      <View style={styles.modelCardHeader}>
                        <View style={styles.modelCardNameContainer}>
                          <Text style={styles.modelCardName}>{model.name}</Text>
                          {isDownloaded && (
                            <View style={styles.downloadedBadge}>
                              <Text style={styles.downloadedBadgeText}>Downloaded</Text>
                            </View>
                          )}
                        </View>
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
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>DATA</Text>
          <GlassCard>
            <View style={styles.row}>
              <View>
                <Text style={styles.rowLabel}>Conversation History</Text>
                <Text style={styles.rowSub}>{convCount} saved conversations</Text>
              </View>
              <TouchableOpacity
                style={styles.dangerBtn}
                onPress={() => {
                  Object.keys(conversations).forEach((id) => deleteConversation(id));
                }}
              >
                <Text style={styles.dangerBtnText}>Clear All</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ABOUT</Text>
          <GlassCard>
            <View style={styles.aboutInfo}>
              <Text style={styles.aboutTitle}>Field AI v1.0.0</Text>
              <Text style={styles.aboutSub}>General-purpose offline AI assistant</Text>
              <Text style={styles.aboutSub}>Educational & Reasoning tasks</Text>
              <Text style={[styles.aboutSub, { marginTop: Spacing[2] }]}>
                All AI inference runs locally on your device. Your conversations never leave your phone.
              </Text>
            </View>
          </GlassCard>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.base },
  scroll: { padding: Spacing[4], gap: Spacing[1] },
  title: { fontSize: Typography.size.xl, fontFamily: Typography.family.bold, color: Colors.text.primary, marginBottom: Spacing[4] },
  section: { gap: Spacing[2], marginBottom: Spacing[4] },
  sectionTitle: {
    fontSize: Typography.size.xs,
    fontFamily: Typography.family.semiBold,
    color: Colors.text.tertiary,
    letterSpacing: 1,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLabelContainer: { flex: 1 },
  rowLabel: { fontSize: Typography.size.base, fontFamily: Typography.family.medium, color: Colors.text.primary },
  rowSub: { fontSize: Typography.size.sm, fontFamily: Typography.family.regular, color: Colors.text.secondary, marginTop: 2 },
  rowValue: { fontSize: Typography.size.sm, fontFamily: Typography.family.medium, color: Colors.text.secondary },
  valueWithChevron: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  divider: { height: 1, backgroundColor: Colors.border.subtle, marginVertical: Spacing[3] },
  modelInfo: { gap: 0 },
  dangerBtn: {
    borderWidth: 1,
    borderColor: Colors.border.danger,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1.5],
  },
  dangerBtnText: { fontSize: Typography.size.sm, fontFamily: Typography.family.medium, color: Colors.brand.danger },
  aboutInfo: { gap: Spacing[1] },
  aboutTitle: { fontSize: Typography.size.md, fontFamily: Typography.family.bold, color: Colors.text.primary },
  aboutSub: { fontSize: Typography.size.sm, fontFamily: Typography.family.regular, color: Colors.text.secondary },
  
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.bg.base,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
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
  modelCardNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modelCardName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
    fontFamily: Typography.family.semiBold,
  },
  downloadedBadge: {
    backgroundColor: '#1c1c1e',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#333',
  },
  downloadedBadgeText: {
    fontSize: 10,
    color: Colors.brand.primary,
    fontWeight: '600',
  },
  selectedBadge: {
    backgroundColor: Colors.brand.primary,
    borderRadius: 10,
    padding: 2,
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
});
