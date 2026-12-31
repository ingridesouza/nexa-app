import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import type { EvolutionPoint } from '../../types/wealth';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { shortDay } from '../../utils/month';
import { Text } from '../Text';

const HEIGHT = 96;

/** One bar per day something changed; tapping one shows its value. */
export function EvolutionChart({ points }: { points: EvolutionPoint[] }) {
  const colors = useColors();
  const [selected, setSelected] = useState(points.length - 1);

  useEffect(() => setSelected(points.length - 1), [points.length]);

  if (points.length < 2) {
    return (
      <Text style={[styles.hint, { color: colors.muted }]}>
        O gráfico aparece quando o valor mudar em outro dia. Atualize o saldo de vez em quando.
      </Text>
    );
  }
  const top = Math.max(1, ...points.map((point) => Number(point.total)));
  const current = points[selected] ?? points[points.length - 1];
  const change = Number(points[points.length - 1].total) - Number(points[0].total);

  return (
    <View style={styles.wrap}>
      <Text style={[styles.value, { color: colors.text }]}>
        {formatCurrencyBRL(current.total)}
        <Text style={[styles.hint, { color: colors.muted }]}> em {shortDay(current.date)}</Text>
      </Text>
      <View style={[styles.plot, { borderBottomColor: colors.border }]}>
        {points.map((point, index) => (
          <Pressable
            key={point.date}
            onPress={() => setSelected(index)}
            accessibilityRole="button"
            accessibilityLabel={`${shortDay(point.date)}: ${formatCurrencyBRL(point.total)}`}
            style={styles.column}
          >
            <View
              style={[
                styles.bar,
                {
                  height: Math.max(2, (Number(point.total) / top) * HEIGHT),
                  backgroundColor: colors.accent,
                  opacity: index === selected ? 1 : 0.4,
                },
              ]}
            />
          </Pressable>
        ))}
      </View>
      <View style={styles.axis}>
        <Text style={[styles.hint, { color: colors.muted }]}>{shortDay(points[0].date)}</Text>
        <Text style={[styles.hint, { color: colors.muted }]}>
          {shortDay(points[points.length - 1].date)}
        </Text>
      </View>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        {change === 0
          ? 'Sem mudança no período.'
          : `${change > 0 ? 'Cresceu' : 'Diminuiu'} ${formatCurrencyBRL(Math.abs(change))} no período.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  value: {
    fontSize: 18,
    fontWeight: '600',
  },
  plot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: HEIGHT + spacing.sm,
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  column: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    maxWidth: 28,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hint: {
    fontSize: 12,
    fontWeight: '400',
  },
});
