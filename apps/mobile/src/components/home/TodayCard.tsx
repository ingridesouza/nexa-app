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

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {short ? 'O mês está apertado' : 'Hoje dá para gastar'}
        </Text>
        <View style={[styles.tag, { backgroundColor: withAlpha(tone, 0.12) }]}>
          <Text style={[styles.tagText, { color: tone }]}>{short ? 'atenção' : 'no ritmo'}</Text>
        </View>
      </View>
      <Text style={[styles.value, { color: short ? colors.danger : colors.text }]}>
        {formatCurrencyBRL(short ? Math.abs(Number(pace.left)) : pace.per_day)}
      </Text>
      <Text style={[styles.detail, { color: colors.textSecondary }]}>
        {short
          ? 'é o que passa da sua renda, contando as contas que ainda vão chegar.'
          : `por dia, até ${pace.last_day}/${monthNumber}${
              bills > 0 ? `, já separando ${formatCurrencyBRL(bills)} de contas que faltam` : ''
            }.`}
      </Text>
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
  warning: {
    fontSize: 14,
    fontWeight: '600',
  },
  foot: {
    fontSize: 12,
  },
});
