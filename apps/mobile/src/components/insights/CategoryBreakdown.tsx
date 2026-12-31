import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import type { CategorySpending } from '../../types/insights';
import { categoryColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { Text } from '../Text';

type Props = {
  categories: CategorySpending[];
  total: string;
  onSelect: (category: CategorySpending) => void;
};

const SHOWN = 6;

/** One bar cut in colors, and under it what each color is. */
export function CategoryBreakdown({ categories, total, onSelect }: Props) {
  const colors = useColors();
  const whole = Number(total) || 1;

  return (
    <View style={styles.wrap}>
      <Text style={[styles.total, { color: colors.text }]}>{formatCurrencyBRL(total)}</Text>
      <View style={styles.bar} importantForAccessibility="no-hide-descendants">
        {categories.map((item) => (
          <View
            key={item.category_id ?? 'none'}
            style={[
              styles.piece,
              { flexGrow: Number(item.spent), backgroundColor: categoryColor(item.name) },
            ]}
          />
        ))}
      </View>
      <View>
        {categories.slice(0, SHOWN).map((item) => {
          const extra = item.average === null ? 0 : Number(item.spent) - Number(item.average);
          const share = Math.round((Number(item.spent) / whole) * 100);
          return (
            <Pressable
              key={item.category_id ?? 'none'}
              onPress={() => onSelect(item)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={[styles.dot, { backgroundColor: categoryColor(item.name) }]} />
              <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                {item.name}
              </Text>
              <Text style={[styles.share, { color: colors.muted }]}>{share}%</Text>
              <View style={styles.values}>
                <Text style={[styles.amount, { color: colors.text }]}>
                  {formatCurrencyBRL(item.spent)}
                </Text>
                {Math.abs(extra) >= 1 ? (
                  <Text
                    style={[styles.extra, { color: extra > 0 ? colors.warning : colors.success }]}
                  >
                    {formatCurrencyBRL(Math.abs(extra))} {extra > 0 ? 'a mais' : 'a menos'}
                  </Text>
                ) : null}
              </View>
              <Feather name="chevron-right" size={16} color={colors.placeholder} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm + spacing.xs,
  },
  total: {
    fontSize: 30,
    fontWeight: '600',
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  bar: {
    flexDirection: 'row',
    height: 44,
    gap: 4,
  },
  piece: {
    flexBasis: 0,
    minWidth: 8,
    borderRadius: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 46,
  },
  pressed: {
    opacity: 0.6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  name: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  share: {
    fontSize: 13,
  },
  values: {
    minWidth: 96,
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 14,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  extra: {
    fontSize: 11,
  },
});
