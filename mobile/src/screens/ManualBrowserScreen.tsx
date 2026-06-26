/**
 * ManualBrowserScreen — Searchable knowledge base browser with dynamic addition & deletion
 */
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Radius } from '@ui/tokens';
import { useChatStore } from '@features/chat/ChatStore';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';

const TYPE_ICONS: Record<string, string> = {
  Physics: '⚛️',
  Coding: '💻',
  Science: '🔬',
  Math: '📐',
  History: '📜',
  HVAC: '❄️',
  Electronics: '⚡',
  General: '📄',
};

export function ManualBrowserScreen() {
  const { manuals, addManual, deleteManual } = useChatStore();
  const [search, setSearch] = useState('');
  
  // Add manual form states
  const [modalVisible, setModalVisible] = useState(false);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [type, setType] = useState('General');
  const [customType, setCustomType] = useState('');
  const [pages, setPages] = useState('');
  const [content, setContent] = useState('');

  const accentColor = Colors.brand.primary;

  const handleImportFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) {
        return;
      }

      const asset = res.assets[0];
      const fileUri = asset.uri;
      const fileName = asset.name || '';
      
      const fileContent = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (fileName.toLowerCase().endsWith('.json')) {
        try {
          const parsed = JSON.parse(fileContent);
          if (parsed.brand && parsed.model && parsed.content) {
            setBrand(parsed.brand);
            setModel(parsed.model);
            setType(parsed.type || 'General');
            setPages(parsed.pages ? parsed.pages.toString() : '');
            setContent(parsed.content);
            Alert.alert('Import Success', `Successfully loaded data for "${parsed.model}" from JSON.`);
          } else {
            Alert.alert('Invalid Format', 'JSON file should contain brand, model, and content fields. Importing raw text.');
            setBrand('Imported');
            setModel(fileName.replace('.json', ''));
            setContent(fileContent);
          }
        } catch {
          Alert.alert('JSON Error', 'Failed to parse JSON. Importing raw text.');
          setBrand('Imported');
          setModel(fileName.replace('.json', ''));
          setContent(fileContent);
        }
      } else {
        let guessedBrand = 'Imported';
        let guessedModel = fileName.replace('.txt', '');
        
        if (fileName.includes('-')) {
          const parts = fileName.split('-');
          guessedBrand = parts[0].trim();
          guessedModel = parts.slice(1).join('-').replace('.txt', '').trim();
        }

        setBrand(guessedBrand);
        setModel(guessedModel);
        setContent(fileContent);
        
        const wordCount = fileContent.split(/\s+/).length;
        const estPages = Math.max(1, Math.ceil(wordCount / 300));
        setPages(estPages.toString());

        Alert.alert('Import Success', `Loaded "${guessedModel}" contents. Estimated ${estPages} pages.`);
      }
    } catch (error: any) {
      console.warn('[ManualBrowserScreen] File import failed:', error);
      Alert.alert('Import Failed', `Error: ${error?.message || error}`);
    }
  };

  const filtered = useMemo(
    () =>
      manuals.filter(
        (m) =>
          m.brand.toLowerCase().includes(search.toLowerCase()) ||
          m.model.toLowerCase().includes(search.toLowerCase()) ||
          m.type.toLowerCase().includes(search.toLowerCase())
      ),
    [search, manuals]
  );

  const handleSave = () => {
    const finalBrand = brand.trim();
    const finalModel = model.trim();
    const finalType = (type === 'Custom' ? customType : type).trim();
    const finalContent = content.trim();

    if (!finalBrand || !finalModel || !finalType || !finalContent) {
      Alert.alert('Missing Fields', 'Please fill in all required fields (Brand, Model, Category, and Content).');
      return;
    }

    addManual(
      {
        brand: finalBrand,
        model: finalModel,
        type: finalType,
        pages: pages ? parseInt(pages, 10) : undefined,
      },
      finalContent
    );

    // Reset fields
    setBrand('');
    setModel('');
    setType('General');
    setCustomType('');
    setPages('');
    setContent('');
    setModalVisible(false);

    Alert.alert('Success', 'Manual has been successfully indexed and added offline.');
  };

  const confirmDelete = (id: string, modelName: string) => {
    Alert.alert(
      'Delete Manual',
      `Are you sure you want to delete "${modelName}" and all its offline search data?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteManual(id),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Knowledge Base</Text>
            <Text style={styles.subtitle}>
              {manuals.length} {manuals.length === 1 ? 'manual' : 'manuals'} · all available offline
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={[Colors.brand.primary, Colors.brand.primary]}
              style={styles.addButtonGradient}
            >
              <Feather name="plus" size={20} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={[styles.searchBar, { borderColor: `${accentColor}40` }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search manuals..."
            placeholderTextColor={Colors.text.tertiary}
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <LinearGradient
              colors={[Colors.bg.surface, Colors.bg.base]}
              style={styles.cardGradient}
            >
              <View style={[styles.typeIcon, { backgroundColor: `${accentColor}15` }]}>
                <Text style={styles.typeEmoji}>{TYPE_ICONS[item.type] ?? '📄'}</Text>
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardBrand}>{item.brand}</Text>
                <Text style={styles.cardModel}>{item.model}</Text>
                <View style={styles.cardMeta}>
                  <View style={[styles.typeBadge, { backgroundColor: `${accentColor}15` }]}>
                    <Text style={[styles.typeText, { color: accentColor }]}>{item.type}</Text>
                  </View>
                  <Text style={styles.metaText}>{item.pages} pages</Text>
                  <Text style={styles.metaText}>Updated {item.updated}</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => confirmDelete(item.id, item.model)}
                activeOpacity={0.7}
              >
                <Feather name="trash-2" size={18} color={Colors.brand.danger} />
              </TouchableOpacity>
            </LinearGradient>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No manuals match "{search}"</Text>
          </View>
        }
      />

      {/* Add Manual Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Manual</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <Feather name="x" size={24} color={Colors.text.primary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll}>
              <TouchableOpacity
                style={styles.importButton}
                onPress={handleImportFile}
                activeOpacity={0.7}
              >
                <Feather name="file-text" size={18} color={Colors.brand.primary} />
                <Text style={styles.importButtonText}>Import TXT or JSON File</Text>
              </TouchableOpacity>
              
              <View style={styles.formSeparator} />

              <Text style={styles.inputLabel}>Brand *</Text>
              <TextInput
                style={styles.input}
                value={brand}
                onChangeText={setBrand}
                placeholder="e.g. Carrier, Python Foundation"
                placeholderTextColor={Colors.text.tertiary}
              />

              <Text style={styles.inputLabel}>Model / Document Name *</Text>
              <TextInput
                style={styles.input}
                value={model}
                onChangeText={setModel}
                placeholder="e.g. Service Manual SM-HVAC-2026, Core Tutorial"
                placeholderTextColor={Colors.text.tertiary}
              />

              <Text style={styles.inputLabel}>Category / Type *</Text>
              <View style={styles.categoryRow}>
                {['General', 'HVAC', 'Electronics', 'Coding', 'Custom'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      type === cat && styles.categoryChipActive,
                    ]}
                    onPress={() => setType(cat)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        type === cat && styles.categoryChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {type === 'Custom' && (
                <TextInput
                  style={styles.input}
                  value={customType}
                  onChangeText={setCustomType}
                  placeholder="Enter custom category"
                  placeholderTextColor={Colors.text.tertiary}
                />
              )}

              <Text style={styles.inputLabel}>Estimated Pages (Optional)</Text>
              <TextInput
                style={styles.input}
                value={pages}
                onChangeText={setPages}
                placeholder="e.g. 24"
                placeholderTextColor={Colors.text.tertiary}
                keyboardType="numeric"
              />

              <Text style={styles.inputLabel}>Manual Content / Text *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={content}
                onChangeText={setContent}
                placeholder="Paste the full text or paragraphs of the manual here. It will be chunked by paragraphs for the offline search index."
                placeholderTextColor={Colors.text.tertiary}
                multiline={true}
                numberOfLines={8}
                textAlignVertical="top"
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.cancelBtn]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalBtn, styles.saveBtn]}
                  onPress={handleSave}
                >
                  <Text style={styles.saveBtnText}>Save & Index</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.base },
  header: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[4],
    paddingBottom: Spacing[3],
    gap: Spacing[1],
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.subtle,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addButton: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  addButtonGradient: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: Typography.size.xl, fontFamily: Typography.family.bold, color: Colors.text.primary },
  subtitle: { fontSize: Typography.size.sm, fontFamily: Typography.family.regular, color: Colors.text.secondary },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    marginTop: Spacing[3],
    backgroundColor: Colors.bg.surface,
    borderWidth: 1,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2],
  },
  searchIcon: { fontSize: 16 },
  searchInput: { flex: 1, fontSize: Typography.size.base, fontFamily: Typography.family.regular, color: Colors.text.primary },
  list: { padding: Spacing[4], gap: Spacing[3] },
  card: { borderRadius: Radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border.subtle },
  cardGradient: { flexDirection: 'row', alignItems: 'center', padding: Spacing[4], gap: Spacing[3] },
  typeIcon: { width: 48, height: 48, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  typeEmoji: { fontSize: 24 },
  cardInfo: { flex: 1, gap: Spacing[1] },
  cardBrand: { fontSize: Typography.size.xs, fontFamily: Typography.family.medium, color: Colors.text.tertiary, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardModel: { fontSize: Typography.size.base, fontFamily: Typography.family.semiBold, color: Colors.text.primary },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], flexWrap: 'wrap', marginTop: Spacing[1] },
  typeBadge: { borderRadius: Radius.full, paddingHorizontal: Spacing[2], paddingVertical: 2 },
  typeText: { fontSize: Typography.size.xs, fontFamily: Typography.family.medium },
  metaText: { fontSize: Typography.size.xs, fontFamily: Typography.family.regular, color: Colors.text.tertiary },
  deleteButton: {
    padding: Spacing[2],
    borderRadius: Radius.md,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  empty: { padding: Spacing[12], alignItems: 'center' },
  emptyText: { fontSize: Typography.size.base, color: Colors.text.secondary, fontFamily: Typography.family.regular },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.bg.base,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.subtle,
  },
  modalTitle: {
    fontSize: 20,
    color: Colors.text.primary,
    fontFamily: Typography.family.bold,
  },
  closeBtn: {
    padding: 4,
  },
  modalScroll: {
    padding: 20,
    gap: 12,
  },
  inputLabel: {
    fontSize: 14,
    fontFamily: Typography.family.medium,
    color: Colors.text.secondary,
    marginTop: 8,
  },
  input: {
    backgroundColor: Colors.bg.surface,
    borderRadius: Radius.lg,
    padding: Spacing[3],
    fontSize: Typography.size.base,
    fontFamily: Typography.family.regular,
    color: Colors.text.primary,
    borderWidth: 1,
    borderColor: Colors.border.subtle,
  },
  textArea: {
    height: 120,
    minHeight: 120,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 4,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg.surface,
    borderWidth: 1,
    borderColor: Colors.border.subtle,
  },
  categoryChipActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  categoryChipText: {
    fontSize: 13,
    color: Colors.text.secondary,
    fontFamily: Typography.family.medium,
  },
  categoryChipTextActive: {
    color: '#fff',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: Spacing[3],
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: Colors.bg.surface,
    borderWidth: 1,
    borderColor: Colors.border.subtle,
  },
  cancelBtnText: {
    fontSize: 15,
    fontFamily: Typography.family.medium,
    color: Colors.text.secondary,
  },
  saveBtn: {
    backgroundColor: Colors.brand.primary,
  },
  saveBtnText: {
    fontSize: 15,
    fontFamily: Typography.family.bold,
    color: '#fff',
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
    borderRadius: Radius.lg,
    paddingVertical: Spacing[3],
    marginVertical: Spacing[1],
  },
  importButtonText: {
    fontSize: 15,
    fontFamily: Typography.family.semiBold,
    color: Colors.brand.primary,
  },
  formSeparator: {
    height: 1,
    backgroundColor: Colors.border.subtle,
    marginVertical: Spacing[2],
  },
});
