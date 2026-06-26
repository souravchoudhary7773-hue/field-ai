/**
 * VoiceButton.tsx — Push-to-talk button with simulated waveform animation
 */
import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Spacing } from '../tokens';
import { impactMedium, impactLight } from '@core/haptics';
import { Feather } from '@expo/vector-icons';

interface VoiceButtonProps {
  isListening: boolean;
  onPressIn: () => void;
  onPressOut: () => void;
}

export function VoiceButton({ isListening, onPressIn, onPressOut }: VoiceButtonProps) {
  const handlePressIn = () => {
    impactMedium();
    onPressIn();
  };

  const handlePressOut = () => {
    impactLight();
    onPressOut();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.container}
    >
      <Feather
        name={isListening ? "mic-off" : "mic"}
        size={22}
        color={isListening ? Colors.brand.danger : Colors.text.secondary}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing[2],
    justifyContent: 'center',
    alignItems: 'center',
  },
});
