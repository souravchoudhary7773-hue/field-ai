/**
 * SplashScreen — Animated entry with logo reveal
 */
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated as RNAnimated,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing } from '@ui/tokens';
import { useChatStore } from '@features/chat/ChatStore';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

const { width } = Dimensions.get('window');

interface Props {
  navigation: NativeStackNavigationProp<any>;
}

export function SplashScreen({ navigation }: Props) {
  const logoScale = useRef(new RNAnimated.Value(0.5)).current;
  const logoOpacity = useRef(new RNAnimated.Value(0)).current;
  const taglineOpacity = useRef(new RNAnimated.Value(0)).current;
  const dotsOpacity = useRef(new RNAnimated.Value(0)).current;
  const { loadFromStorage } = useChatStore();

  useEffect(() => {
    // Logo animation sequence
    RNAnimated.sequence([
      RNAnimated.parallel([
        RNAnimated.spring(logoScale, { toValue: 1, tension: 100, friction: 8, useNativeDriver: false }),
        RNAnimated.timing(logoOpacity, { toValue: 1, duration: 400, useNativeDriver: false }),
      ]),
      RNAnimated.timing(taglineOpacity, { toValue: 1, duration: 400, delay: 200, useNativeDriver: false }),
      RNAnimated.timing(dotsOpacity, { toValue: 1, duration: 300, useNativeDriver: false }),
    ]).start();

    // Load stored state, then navigate
    loadFromStorage().then(() => {
      setTimeout(() => {
        // Navigate to Main directly
        navigation.replace('Main');
      }, 2200);
    });
  }, []);

  return (
    <LinearGradient
      colors={['#070B14', '#0A1628', '#070B14']}
      style={styles.container}
    >
      {/* Ambient glow */}
      <View style={styles.glowContainer} pointerEvents="none">
        <View style={[styles.glow, { backgroundColor: Colors.brand.primary, left: width * 0.2 }]} />
        <View style={[styles.glow, { backgroundColor: Colors.brand.tertiary, right: width * 0.2, top: '60%' }]} />
      </View>

      <RNAnimated.View
        style={[styles.logoArea, { transform: [{ scale: logoScale }], opacity: logoOpacity }]}
      >
        <View style={styles.logoIcon}>
          <Text style={styles.logoEmoji}>✨</Text>
        </View>
        <Text style={styles.logoTitle}>Field AI</Text>
      </RNAnimated.View>

      <RNAnimated.Text style={[styles.tagline, { opacity: taglineOpacity }]}>
        Your personal intelligence.{'\n'}No internet needed.
      </RNAnimated.Text>

      <RNAnimated.View style={[styles.loadingRow, { opacity: dotsOpacity }]}>
        <View style={[styles.dot, { backgroundColor: Colors.brand.primary }]} />
        <View style={[styles.dot, { backgroundColor: Colors.brand.primary, opacity: 0.6 }]} />
        <View style={[styles.dot, { backgroundColor: Colors.brand.primary, opacity: 0.3 }]} />
      </RNAnimated.View>

      <Text style={styles.poweredBy}>Powered by Phi-3.5-mini · Runs on-device</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[6],
  },
  glowContainer: { ...StyleSheet.absoluteFill },
  glow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    opacity: 0.08,
    top: '30%',
  },
  logoArea: { alignItems: 'center', gap: Spacing[4] },
  logoIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: 'rgba(59,130,246,0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(59,130,246,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoEmoji: { fontSize: 40 },
  logoTitle: {
    fontSize: Typography.size['4xl'],
    fontFamily: Typography.family.bold,
    color: Colors.text.primary,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: Typography.size.lg,
    fontFamily: Typography.family.regular,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: Typography.size.lg * 1.5,
  },
  loadingRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginTop: Spacing[4],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  poweredBy: {
    position: 'absolute',
    bottom: Spacing[10],
    fontSize: Typography.size.xs,
    fontFamily: Typography.family.regular,
    color: Colors.text.tertiary,
  },
});
