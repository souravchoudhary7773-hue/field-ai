/**
 * Button — premium animated button with glow effect
 * Uses RN Animated API for cross-platform compatibility (iOS, Android, Web)
 */
import React, { useCallback, useRef } from 'react';
import {
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  StyleProp,
  Animated,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Radius, Spacing } from '../tokens';

// Safe haptics — no-op on web
async function triggerHaptic() {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = await import('expo-haptics');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {}
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accentColor?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
  accentColor = Colors.brand.primary,
}: ButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: false, speed: 50 }).start();
  }, [scale]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: false, speed: 50 }).start();
  }, [scale]);

  const handlePress = useCallback(() => {
    if (disabled || loading) return;
    triggerHaptic();
    onPress();
  }, [disabled, loading, onPress]);

  const sizeStyles = {
    sm: { height: 36, paddingHorizontal: Spacing[3], fontSize: Typography.size.sm },
    md: { height: 48, paddingHorizontal: Spacing[6], fontSize: Typography.size.base },
    lg: { height: 56, paddingHorizontal: Spacing[8], fontSize: Typography.size.md },
  }[size];

  if (variant === 'primary') {
    return (
      <Animated.View style={[{ transform: [{ scale }] }, style]}>
        <TouchableOpacity
          style={[styles.base, { height: sizeStyles.height }]}
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled || loading}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={[accentColor, `${accentColor}CC`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.gradient, { paddingHorizontal: sizeStyles.paddingHorizontal }]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                {icon}
                <Text style={[styles.labelPrimary, { fontSize: sizeStyles.fontSize }]}>
                  {label}
                </Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <TouchableOpacity
        style={[
          styles.base,
          styles[variant],
          { height: sizeStyles.height, paddingHorizontal: sizeStyles.paddingHorizontal },
        ]}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        activeOpacity={0.9}
      >
        {loading ? (
          <ActivityIndicator
            color={variant === 'danger' ? Colors.brand.danger : Colors.text.primary}
            size="small"
          />
        ) : (
          <>
            {icon}
            <Text
              style={[
                styles.label,
                variant === 'danger' && { color: Colors.brand.danger },
                variant === 'ghost' && { color: Colors.text.secondary },
                { fontSize: sizeStyles.fontSize },
              ]}
            >
              {label}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    overflow: 'hidden',
  },
  gradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.lg,
    gap: Spacing[2],
  },
  secondary: {
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderWidth: 1,
    borderColor: Colors.border.danger,
  },
  labelPrimary: {
    color: '#FFFFFF',
    fontFamily: Typography.family.semiBold,
    letterSpacing: 0.3,
  },
  label: {
    color: Colors.text.primary,
    fontFamily: Typography.family.semiBold,
    letterSpacing: 0.3,
  },
});
