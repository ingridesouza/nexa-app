import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { shortDay } from '../../utils/month';
import { Card } from '../Card';
import { Text } from '../Text';

type Props = {
  pace: NonNullable<Insights['pace']>;
  month: string;
};

export function TodayCard({ pace, month }: Props) {
  const colors = useColors();
  const short = Number(pace.left) <= 0;
  const tone = short ? colors.danger : colors.success;
  const monthNumber = month.split('-')[1];
  const bills = Number(pace.to_come);
  // On the last day, the average per day is everything that is left.
  const lastDay = Number(pace.per_day) >= Number(pace.left);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {short ? 'O mês está apertado' : 'Disponível neste mês'}
        </Text>
        <View style={[styles.tag, { backgroundColor: withAlpha(tone, 0.12) }]}>
          <Text style={[styles.tagText, { color: tone }]}>{short ? 'atenção' : 'no ritmo'}</Text>
        </View>
      </View>
      <Text style={[styles.value, { color: short ? colors.danger : colors.text }]}>
        {formatCurrencyBRL(Math.abs(Number(pace.left)))}
      </Text>
      {short ? (
        <Text style={[styles.detail, { color: colors.textSecondary }]}>
          é o que passa da sua renda, contando as contas que ainda vão chegar.
        </Text>
      ) : (
        <>
          <View style={[styles.perDay, { backgroundColor: colors.borderLight }]}>
            <Text style={[styles.detail, styles.perDayLabel, { color: colors.textSecondary }]}>
              {lastDay
                ? 'Livre para hoje, último dia'
                : `Média livre por dia até ${pace.last_day}/${monthNumber}`}
            </Text>
            <Text style={[styles.perDayValue, { color: colors.text }]}>
              {formatCurrencyBRL(pace.per_day)}
            </Text>
          </View>
          {bills > 0 ? (
            <Text style={[styles.detail, { color: colors.textSecondary }]}>
              Já separei {formatCurrencyBRL(bills)} das contas que faltam.
            </Text>
          ) : null}
        </>
      )}
      {pace.runs_out_day ? (
        <Text style={[styles.warning, { color: colors.text }]}>
          No ritmo atual, o dinheiro do mês acaba no dia {pace.runs_out_day}.
        </Text>
      ) : null}
      {pace.next_bill ? (
        <Text style={[styles.detail, { color: colors.textSecondary }]}>
          Próxima conta esperada: {pace.next_bill.name}, dia {pace.next_bill.day},{' '}
          {formatCurrencyBRL(pace.next_bill.amount)}.
        </Text>
      ) : null}
      <Text style={[styles.foot, { color: colors.muted }]}>
        Com base no que está aqui até {shortDay(pace.through)}.
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '500',
  },
  tag: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  value: {
    fontSize: 36,
    fontWeight: '600',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  detail: {
    fontSize: 14,
  },
  perDay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  perDayLabel: {
    flex: 1,
  },
  perDayValue: {
    fontSize: 17,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  warning: {
    fontSize: 14,
    fontWeight: '600',
  },
  foot: {
    fontSize: 12,
  },
});
