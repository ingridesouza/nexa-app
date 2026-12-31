import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing } from '../../theme/tokens';
import type { InvestmentGoal } from '../../types/wealth';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { monthTitle } from '../../utils/month';
import { Text } from '../Text';

/** The goal of one place: how far, and what it takes each month. */
export function GoalBar({ goal }: { goal: InvestmentGoal }) {
  const colors = useColors();
  const tone = goal.reached ? colors.success : colors.accent;
  const by = goal.date ? monthTitle(goal.date.slice(0, 7)).toLowerCase() : null;

  let advice = `Faltam ${formatCurrencyBRL(goal.missing)}.`;
  if (goal.reached) {
    advice = 'Meta alcançada.';
  } else if (goal.overdue) {
    advice = `O prazo passou e faltam ${formatCurrencyBRL(goal.missing)}.`;
  } else if (goal.monthly && by) {
    advice = `Guarde ${formatCurrencyBRL(goal.monthly)} por mês para chegar em ${by}.`;
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.between}>
        <Text style={[styles.label, { color: colors.text }]}>{goal.percent}% da meta</Text>
        <Text style={[styles.small, { color: colors.muted }]}>
          {formatCurrencyBRL(goal.amount)}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.borderLight }]}>
        <View style={[styles.fill, { width: `${goal.percent}%`, backgroundColor: tone }]} />
      </View>
      <Text style={[styles.small, { color: colors.textSecondary }]}>{advice}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs + 2,
  },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  track: {
    height: 10,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  small: {
    fontSize: 13,
  },
});
