/**
 * ScannerButton.tsx — Camera OCR trigger button
 */
import React from 'react';
import { TouchableOpacity, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { Colors, Spacing } from '../tokens';
import { impactLight } from '@core/haptics';
import { Feather } from '@expo/vector-icons';

interface ScannerButtonProps {
  isScanning: boolean;
  onPress: () => void;
}

export function ScannerButton({ isScanning, onPress }: ScannerButtonProps) {
  const handlePress = () => {
    impactLight();
    onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      disabled={isScanning}
      style={styles.container}
    >
      {isScanning ? (
        <ActivityIndicator size="small" color={Colors.text.secondary} />
      ) : (
        <Feather name="plus" size={24} color={Colors.text.secondary} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing[2],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
