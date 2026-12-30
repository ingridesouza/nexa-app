import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';

type Props = {
  title: string;
  detail: string;
  value: string;
  valueColor?: string;
  /** Color of the square with the first letter. */
  color: string;
};

export function ListRow({ title, detail, value, valueColor, color }: Props) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: withAlpha(color, 0.24) }]}>
        <Text style={[styles.letter, { color: colors.text }]}>
          {title.trim().charAt(0).toUpperCase() || '?'}
        </Text>
      </View>
      <View style={styles.texts}>
        <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
          {title}
        </Text>
        <Text numberOfLines={1} style={[styles.detail, { color: colors.muted }]}>
          {detail}
        </Text>
      </View>
      <Text style={[styles.value, { color: valueColor ?? colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontSize: 16,
    fontWeight: '700',
  },
  texts: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  detail: {
    fontSize: 12,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
