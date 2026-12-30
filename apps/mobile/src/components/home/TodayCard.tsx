import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import type { Insights } from '../../types/insights';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { shortDay } from '../../utils/month';
import { Panel } from '../insights/Panel';

type Props = {
  pace: NonNullable<Insights['pace']>;
  month: string;
};

export function TodayCard({ pace, month }: Props) {
  const colors = useColors();
  const short = Number(pace.left) <= 0;
  const monthNumber = month.split('-')[1];
  const bills = Number(pace.to_come);

  return (
    <Panel title={short ? 'O mês está apertado' : 'Hoje dá para gastar'}>
      <Text style={[styles.value, { color: short ? colors.danger : colors.success }]}>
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
    </Panel>
  );
}

const styles = StyleSheet.create({
  value: {
    fontSize: 32,
    fontWeight: '800',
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
