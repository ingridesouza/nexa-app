import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../Text';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import type { ChatItem } from '../../types/assistant';

type BubbleProps = {
  role: ChatItem['role'];
  text: string;
  attachmentName?: string;
};

export function Bubble({ role, text, attachmentName }: BubbleProps) {
  const colors = useColors();
  const mine = role === 'USER';
  const background = mine
    ? colors.primary
    : role === 'NOTICE'
      ? withAlpha(colors.nilo, 0.09)
      : colors.surface;
  const color = mine ? '#ffffff' : colors.text;

  return (
    <View
      style={[
        styles.bubble,
        mine ? styles.mine : styles.theirs,
        { backgroundColor: background },
      ]}
    >
      {attachmentName ? (
        <View style={styles.attachment}>
          <MaterialIcons name="attach-file" size={16} color={color} />
          <Text numberOfLines={1} style={[styles.fileName, { color }]}>
            {attachmentName}
          </Text>
        </View>
      ) : null}
      {text ? (
        <Text selectable style={[styles.text, { color }]}>
          {text}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '88%',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.xl,
    gap: spacing.xs,
  },
  mine: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: radius.sm,
  },
  theirs: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: radius.sm,
  },
  attachment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  fileName: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
  },
});
