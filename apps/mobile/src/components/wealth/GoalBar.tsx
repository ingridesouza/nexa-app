import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing } from '../../theme/tokens';
import type { InvestmentGoal } from '../../types/wealth';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { monthTitle } from '../../utils/month';
import { Text } from '../Text';

type Props = {
  goal: InvestmentGoal;
  /** Offered when the goal is reached. */
  onNext?: (amount: string) => void;
  onOther?: () => void;
};

/** The goal of one place: how far, and what it takes each month. */
export function GoalBar({ goal, onNext, onOther }: Props) {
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
      {goal.previous && !goal.reached ? (
        <View style={styles.met}>
          <Feather name="check-circle" size={15} color={colors.success} />
          <Text style={[styles.small, { color: colors.success }]}>
            Meta de {formatCurrencyBRL(goal.previous)} batida
          </Text>
        </View>
      ) : null}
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
      {goal.reached && onNext ? (
        <View style={styles.next}>
          <Text style={[styles.label, { color: colors.text }]}>Qual é a próxima?</Text>
          <View style={styles.choices}>
            {goal.next.map((amount) => (
              <Pressable
                key={amount}
                onPress={() => onNext(amount)}
                accessibilityRole="button"
                style={[styles.choice, { backgroundColor: colors.borderLight }]}
              >
                <Text style={[styles.label, { color: colors.text }]}>
                  {formatCurrencyBRL(amount)}
                </Text>
              </Pressable>
            ))}
            {onOther ? (
              <Pressable
                onPress={onOther}
                accessibilityRole="button"
                style={[styles.choice, { backgroundColor: colors.borderLight }]}
              >
                <Text style={[styles.label, { color: colors.text }]}>Outro valor</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs + 2,
  },
  met: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  next: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choice: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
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
