import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import type { CategorySpending } from '../../types/insights';
import { categoryColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { CategoryIcon } from '../CategoryIcon';

type Props = {
  categories: CategorySpending[];
  total: string;
  onSelect: (category: CategorySpending) => void;
};

const SHOWN = 6;

/** A colored tile per category; the biggest one takes the whole row. */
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
      <View style={styles.grid}>
        {categories.slice(0, SHOWN).map((item, index) => {
          const color = categoryColor(item.name);
          const extra = item.average === null ? 0 : Number(item.spent) - Number(item.average);
          const share = Math.round((Number(item.spent) / whole) * 100);
          return (
            <Pressable
              key={item.category_id ?? 'none'}
              onPress={() => onSelect(item)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.tile,
                index === 0 && styles.wide,
                { backgroundColor: withAlpha(color, 0.11) },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.top}>
                <CategoryIcon category={item.name} size={36} solid />
                <Text style={[styles.share, { color: colors.textSecondary }]}>{share}%</Text>
              </View>
              <Text numberOfLines={1} style={[styles.name, { color: colors.textSecondary }]}>
                {item.name}
              </Text>
              <Text
                style={[styles.amount, index === 0 && styles.bigAmount, { color: colors.text }]}
              >
                {formatCurrencyBRL(item.spent)}
              </Text>
              <Text style={[styles.detail, { color: colors.muted }]}>
                {extra >= 1
                  ? `${formatCurrencyBRL(extra)} a mais`
                  : extra <= -1
                    ? `${formatCurrencyBRL(-extra)} a menos`
                    : `${item.count} ${item.count > 1 ? 'vezes' : 'vez'}`}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.md,
  },
  bar: {
    flexDirection: 'row',
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
    gap: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: radius.lg + 2,
    padding: spacing.sm + spacing.xs,
    gap: 2,
  },
  wide: {
    flexBasis: '100%',
  },
  pressed: {
    opacity: 0.75,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  share: {
    fontSize: 13,
    fontWeight: '800',
  },
  name: {
    fontSize: 13,
    fontWeight: '600',
  },
  amount: {
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  bigAmount: {
    fontSize: 26,
  },
  detail: {
    fontSize: 12,
  },
});
