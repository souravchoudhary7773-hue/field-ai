/**
 * GlassCard — premium glassmorphism card component
 * Uses BlurView on native, plain View with glass background on web
 */
import React from 'react';
import {
  View,
  ViewStyle,
  StyleSheet,
  StyleProp,
  Platform,
} from 'react-native';
import { Colors, Radius, Spacing } from '../tokens';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  borderColor?: string;
  padding?: number;
}

export function GlassCard({
  children,
  style,
  borderColor = Colors.border.default,
  padding = Spacing[4],
}: GlassCardProps) {
  // On web, BlurView is not available — use a translucent background instead
  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          styles.container,
          { borderColor, backgroundColor: Colors.bg.elevated, padding },
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  // Native — use BlurView for glassmorphism effect
  const { BlurView } = require('expo-blur');
  return (
    <View style={[styles.container, { borderColor }, style]}>
      <BlurView intensity={20} tint="dark" style={styles.blur}>
        <View style={[styles.inner, { padding }]}>{children}</View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  blur: {
    flex: 1,
  },
  inner: {
    backgroundColor: Colors.bg.glass,
  },
});
