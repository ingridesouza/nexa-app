import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import type { CategorySpending } from '../../types/insights';
import { categoryColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';

type Props = {
  categories: CategorySpending[];
  total: string;
  onSelect: (category: CategorySpending) => void;
};

const SHOWN = 5;

export function CategoryBreakdown({ categories, total, onSelect }: Props) {
  const colors = useColors();
  const whole = Number(total) || 1;

  return (
    <View style={styles.wrap}>
      <View style={styles.bar} importantForAccessibility="no-hide-descendants">
        {categories.map((item) => (
          <View
            key={item.category_id ?? 'none'}
            style={{ flex: Number(item.spent), backgroundColor: categoryColor(item.name) }}
          />
        ))}
      </View>
      {categories.slice(0, SHOWN).map((item) => {
        const extra = item.average === null ? 0 : Number(item.spent) - Number(item.average);
        const share = Math.round((Number(item.spent) / whole) * 100);
        return (
          <Pressable
            key={item.category_id ?? 'none'}
            onPress={() => onSelect(item)}
            accessibilityRole="button"
            style={styles.row}
          >
            <View style={[styles.dot, { backgroundColor: categoryColor(item.name) }]} />
            <View style={styles.texts}>
              <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
              <Text style={[styles.detail, { color: colors.muted }]}>
                {share}% · {item.count} {item.count > 1 ? 'vezes' : 'vez'}
              </Text>
            </View>
            <View style={styles.values}>
              <Text style={[styles.amount, { color: colors.text }]}>
                {formatCurrencyBRL(item.spent)}
              </Text>
              {extra >= 1 ? (
                <Text style={[styles.detail, { color: colors.warning }]}>
                  {formatCurrencyBRL(extra)} a mais
                </Text>
              ) : extra <= -1 ? (
                <Text style={[styles.detail, { color: colors.success }]}>
                  {formatCurrencyBRL(-extra)} a menos
                </Text>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  bar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    gap: 2,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  texts: {
    flex: 1,
  },
  values: {
    alignItems: 'flex-end',
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
  },
  amount: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  detail: {
    fontSize: 12,
  },
});
