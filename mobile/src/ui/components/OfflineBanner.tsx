/**
 * OfflineBanner — ambient indicator for connectivity state
 */
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated as RNAnimated,
  TouchableOpacity,
} from 'react-native';
import { Colors, Typography, Spacing, Radius } from '../tokens';

interface OfflineBannerProps {
  isOnline: boolean;
  isSyncing?: boolean;
  onSyncPress?: () => void;
}

export function OfflineBanner({ isOnline, isSyncing, onSyncPress }: OfflineBannerProps) {
  const slideY = useRef(new RNAnimated.Value(-60)).current;
  const shown = useRef(false);

  useEffect(() => {
  const shouldShow = !isOnline || (isSyncing ?? false);
    if (shouldShow !== shown.current) {
      shown.current = shouldShow;
      RNAnimated.spring(slideY, {
        toValue: shouldShow ? 0 : -60,
        tension: 120,
        friction: 10,
        useNativeDriver: false,
      }).start();
    }
  }, [isOnline, isSyncing]);

  const bgColor = !isOnline
    ? Colors.status.offline
    : isSyncing
    ? Colors.status.syncing
    : Colors.status.online;

  const message = !isOnline
    ? '📡  Offline — AI running locally on your device'
    : isSyncing
    ? '🔄  Syncing manuals & usage data...'
    : '✓  Connected';

  return (
    <RNAnimated.View
      style={[styles.container, { transform: [{ translateY: slideY }] }]}
    >
      <View style={[styles.banner, { backgroundColor: `${bgColor}18`, borderColor: `${bgColor}40` }]}>
        <View style={[styles.dot, { backgroundColor: bgColor }]} />
        <Text style={[styles.text, { color: bgColor }]}>{message}</Text>
        {isSyncing && onSyncPress && (
          <TouchableOpacity onPress={onSyncPress} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>
    </RNAnimated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[2],
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing[2],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  text: {
    flex: 1,
    fontSize: Typography.size.sm,
    fontFamily: Typography.family.medium,
  },
  cancelBtn: {
    paddingHorizontal: Spacing[2],
  },
  cancelText: {
    fontSize: Typography.size.sm,
    color: Colors.text.secondary,
    fontFamily: Typography.family.medium,
  },
});
