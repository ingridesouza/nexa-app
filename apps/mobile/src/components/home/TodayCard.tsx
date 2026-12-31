import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { fontFamily, radius, spacing, withAlpha } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { shortDay } from '../../utils/month';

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
    <View style={[styles.card, { backgroundColor: withAlpha(tone, 0.12) }]}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: tone }]}>
          <MaterialIcons name={short ? 'priority-high' : 'wb-sunny'} size={20} color="#FFFFFF" />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {short ? 'O mês está apertado' : 'Hoje dá para gastar'}
        </Text>
      </View>
      <Text style={[styles.value, { color: tone }]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  value: {
    fontSize: 36,
    fontFamily: fontFamily.heading,
    fontVariant: ['tabular-nums'],
  },
  detail: {
    fontSize: 14,
  },
  warning: {
    fontSize: 14,
    fontWeight: '700',
  },
  foot: {
    fontSize: 12,
  },
});
