/**
 * ChatBubble — animated message bubble with streaming cursor
 */
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated as RNAnimated,
} from 'react-native';
import { Colors, Typography, Radius, Spacing } from '../tokens';

type Role = 'user' | 'assistant' | 'system';

interface ChatBubbleProps {
  role: Role;
  content: string;
  isStreaming?: boolean;
  accentColor?: string;
  timestamp?: Date;
  ragSources?: Array<{ source: string; section: string; page: number }>;
}

export function ChatBubble({
  role,
  content,
  isStreaming = false,
  accentColor = Colors.brand.primary,
  timestamp,
  ragSources,
}: ChatBubbleProps) {
  const cursorOpacity = useRef(new RNAnimated.Value(1)).current;
  const bubbleScale = useRef(new RNAnimated.Value(0.92)).current;

  useEffect(() => {
    // Entry animation
    RNAnimated.spring(bubbleScale, {
      toValue: 1,
      tension: 100,
      friction: 8,
      useNativeDriver: false,
    }).start();
  }, []);

  useEffect(() => {
    // Blinking cursor while streaming
    if (isStreaming) {
      const blink = RNAnimated.loop(
        RNAnimated.sequence([
          RNAnimated.timing(cursorOpacity, {
            toValue: 0,
            duration: 400,
            useNativeDriver: false,
          }),
          RNAnimated.timing(cursorOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: false,
          }),
        ])
      );
      blink.start();
      return () => blink.stop();
    }
    cursorOpacity.setValue(0);
  }, [isStreaming]);

  const isUser = role === 'user';

  return (
    <View
      style={[
        styles.wrapper,
        isUser ? styles.wrapperUser : styles.wrapperAssistant,
      ]}
    >
      {!isUser && (
        <View style={styles.avatar}>
          <Text style={styles.avatarIcon}>✧</Text>
        </View>
      )}
      <View style={styles.bubbleContainer}>
        <View
          style={[
            styles.bubble,
            isUser ? styles.bubbleUser : styles.bubbleAssistant,
          ]}
        >
          <Text
            style={[
              styles.content,
              isUser ? styles.contentUser : styles.contentAssistant,
            ]}
          >
            {content}
            {isStreaming && (
              <RNAnimated.Text style={[styles.cursor, { opacity: cursorOpacity }]}>
                {'▋'}
              </RNAnimated.Text>
            )}
          </Text>

          {!isUser && ragSources && ragSources.length > 0 && (
            <View style={styles.sourcesContainer}>
              <Text style={styles.sourcesLabel}>📚 Sources:</Text>
              <View style={styles.sourcesList}>
                {ragSources.map((source, idx) => (
                  <View key={idx} style={styles.sourceBadge}>
                    <Text style={styles.sourceBadgeText}>
                      {source.source} · {source.section} (p.{source.page})
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: Spacing[1.5],
    paddingHorizontal: Spacing[4],
    gap: Spacing[2],
  },
  wrapperUser: {
    justifyContent: 'flex-end',
  },
  wrapperAssistant: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[1],
  },
  avatarIcon: {
    fontSize: 18,
    color: '#000000',
    fontWeight: 'bold',
  },
  bubbleContainer: {
    maxWidth: '85%',
  },
  bubble: {
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[3],
  },
  bubbleUser: {
    backgroundColor: Colors.bg.surface,
    borderRadius: Radius.xl,
  },
  bubbleAssistant: {
    backgroundColor: 'transparent',
    paddingLeft: Spacing[1],
  },
  content: {
    fontSize: Typography.size.base,
    lineHeight: Typography.size.base * Typography.lineHeight.relaxed,
    fontFamily: Typography.family.regular,
  },
  contentUser: {
    color: '#FFFFFF',
  },
  contentAssistant: {
    color: Colors.text.primary,
  },
  cursor: {
    color: Colors.brand.primary,
  },
  timestamp: {
    fontSize: Typography.size.xs,
    color: Colors.text.tertiary,
    fontFamily: Typography.family.regular,
    marginLeft: Spacing[1],
  },
  timestampUser: {
    textAlign: 'right',
    marginRight: Spacing[1],
  },
  sourcesContainer: {
    marginTop: Spacing[2],
    paddingTop: Spacing[2],
    borderTopWidth: 1,
    borderTopColor: '#2F2F2F',
  },
  sourcesLabel: {
    fontSize: 10,
    fontFamily: Typography.family.medium,
    color: Colors.text.tertiary,
  },
  sourcesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[1.5],
    marginTop: Spacing[1],
  },
  sourceBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing[2],
    paddingVertical: Spacing[0.5],
  },
  sourceBadgeText: {
    fontSize: 10,
    fontFamily: Typography.family.medium,
    color: Colors.brand.primary,
  },
});
