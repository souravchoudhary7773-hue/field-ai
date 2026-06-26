/**
 * StatusBadge — small badge for model status, sync state, etc.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Radius, Spacing } from '../tokens';

type Status = 'online' | 'offline' | 'syncing' | 'ready' | 'loading';

interface StatusBadgeProps {
  status: Status;
  label?: string;
}

const statusConfig: Record<Status, { color: string; bg: string; icon: string }> = {
  online: { color: Colors.status.online, bg: `${Colors.status.online}20`, icon: '●' },
  offline: { color: Colors.status.offline, bg: `${Colors.status.offline}20`, icon: '●' },
  syncing: { color: Colors.status.syncing, bg: `${Colors.status.syncing}20`, icon: '↻' },
  ready: { color: Colors.brand.primary, bg: `${Colors.brand.primary}20`, icon: '⚡' },
  loading: { color: Colors.text.tertiary, bg: `${Colors.text.tertiary}20`, icon: '○' },
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.icon, { color: config.color }]}>{config.icon}</Text>
      <Text style={[styles.label, { color: config.color }]}>
        {label ?? status.charAt(0).toUpperCase() + status.slice(1)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1],
    paddingHorizontal: Spacing[2.5],
    paddingVertical: Spacing[1],
    borderRadius: Radius.full,
  },
  icon: {
    fontSize: 10,
  },
  label: {
    fontSize: Typography.size.xs,
    fontFamily: Typography.family.medium,
  },
});
