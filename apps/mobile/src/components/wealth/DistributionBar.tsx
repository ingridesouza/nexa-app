import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import { nameColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { Text } from '../Text';

type Props = {
  parts: { name: string; total: number }[];
  hidden?: boolean;
};

/** How a total splits, as one bar and what each color is. */
export function DistributionBar({ parts, hidden }: Props) {
  const colors = useColors();
  const whole = parts.reduce((sum, part) => sum + part.total, 0);
  if (whole <= 0) {
    return null;
  }
  return (
    <View style={styles.wrap}>
      <View style={styles.bar} importantForAccessibility="no-hide-descendants">
        {parts.map((part) => (
          <View
            key={part.name}
            style={[styles.piece, { flexGrow: part.total, backgroundColor: nameColor(part.name) }]}
          />
        ))}
      </View>
      {parts.map((part) => (
        <View key={part.name} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: nameColor(part.name) }]} />
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
            {part.name}
          </Text>
          <Text style={[styles.share, { color: colors.muted }]}>
            {Math.round((part.total / whole) * 100)}%
          </Text>
          <Text style={[styles.value, { color: colors.text }]}>
            {hidden ? 'R$ ••••' : formatCurrencyBRL(part.total)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  bar: {
    flexDirection: 'row',
    height: 28,
    gap: 4,
  },
  piece: {
    flexBasis: 0,
    minWidth: 8,
    borderRadius: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 28,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  name: {
    flex: 1,
    fontSize: 14,
  },
  share: {
    fontSize: 13,
  },
  value: {
    minWidth: 92,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
});
