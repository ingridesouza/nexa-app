import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../Text';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { monthTitle, shortMonth } from '../../utils/month';

type Props = {
  series: Insights['series'];
  selected: string;
  onSelect: (month: string) => void;
};

const HEIGHT = 96;

export function MonthBars({ series, selected, onSelect }: Props) {
  const colors = useColors();
  const top = Math.max(1, ...series.flatMap((item) => [Number(item.income), Number(item.expense)]));
  const height = (value: string) => (Number(value) > 0 ? Math.max(4, (Number(value) / top) * HEIGHT) : 0);

  return (
    <View style={styles.wrap}>
      <View style={styles.columns}>
        {series.map((item) => {
          const isSelected = item.month === selected;
          const hasData = Number(item.income) > 0 || Number(item.expense) > 0;
          return (
            <Pressable
              key={item.month}
              onPress={() => onSelect(item.month)}
              disabled={!hasData}
              accessibilityRole="button"
              accessibilityLabel={`${monthTitle(item.month)}: entradas ${formatCurrencyBRL(item.income)}, saídas ${formatCurrencyBRL(item.expense)}`}
              style={[styles.column, !isSelected && styles.faded]}
            >
              <View style={styles.pair}>
                <View style={[styles.bar, { height: height(item.income), backgroundColor: colors.income }]} />
                <View style={[styles.bar, { height: height(item.expense), backgroundColor: colors.primary }]} />
              </View>
              <Text
                style={[
                  styles.label,
                  { color: isSelected ? colors.text : colors.muted },
                  isSelected && styles.labelSelected,
                ]}
              >
                {shortMonth(item.month)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.legend}>
        {[
          { label: 'Entradas', color: colors.nilo },
          { label: 'Saídas', color: colors.primary },
        ].map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: item.color }]} />
            <Text style={[styles.label, { color: colors.muted }]}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  columns: {
    flexDirection: 'row',
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  faded: {
    opacity: 0.55,
  },
  pair: {
    height: HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  bar: {
    width: 12,
    borderRadius: 4,
  },
  label: {
    fontSize: 12,
  },
  labelSelected: {
    fontWeight: '700',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
