import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { nameColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { monthName } from '../../utils/month';
import { ListRow } from '../insights/ListRow';
import { MonthBars } from '../insights/MonthBars';
import { Panel } from '../insights/Panel';

type Props = {
  data: Insights;
  onSelectMonth: (month: string) => void;
};

/** Days of the month that already happened, to average the spending over. */
function daysCounted(month: string) {
  const [year, number] = month.split('-').map(Number);
  const today = new Date();
  const isCurrent = today.getFullYear() === year && today.getMonth() + 1 === number;
  return isCurrent ? today.getDate() : new Date(year, number, 0).getDate();
}

export function SpendingTab({ data, onSelectMonth }: Props) {
  const colors = useColors();
  const top = Math.max(1, ...data.weeks.map((week) => Number(week.spent)));
  const perDay = Number(data.expense_total) / daysCounted(data.month);

  return (
    <>
      <Panel title={`Semana a semana em ${monthName(data.month)}`}>
        <Text style={[styles.detail, { color: colors.muted }]}>
          Em média {formatCurrencyBRL(perDay)} por dia.
        </Text>
        {data.weeks
          .filter((week, index) => index < 4 || Number(week.spent) > 0)
          .map((week) => (
            <View key={week.label} style={styles.week}>
              <Text style={[styles.weekLabel, { color: colors.muted }]}>{week.label}</Text>
              <View style={[styles.track, { backgroundColor: colors.borderLight }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${(Number(week.spent) / top) * 100}%`,
                      backgroundColor:
                        Number(week.spent) === top ? '#F4663F' : colors.primaryLight,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.weekValue, { color: colors.text }]}>
                {formatCurrencyBRL(week.spent)}
              </Text>
            </View>
          ))}
      </Panel>

      {data.months.length > 1 ? (
        <Panel title="Últimos 6 meses">
          <MonthBars series={data.series} selected={data.month} onSelect={onSelectMonth} />
        </Panel>
      ) : null}

      {data.accounts.length > 0 ? (
        <Panel title="Por banco e cartão">
          {data.accounts.map((account) => (
            <ListRow
              key={`${account.name}-${account.type}`}
              title={account.name}
              detail={`${account.type === 'CREDIT_CARD' ? 'Cartão' : 'Conta'} · ${account.count} ${
                account.count > 1 ? 'gastos' : 'gasto'
              }`}
              value={formatCurrencyBRL(account.spent)}
              color={nameColor(account.name)}
            />
          ))}
        </Panel>
      ) : null}

      {data.places.length > 0 ? (
        <Panel title="Onde você mais gastou">
          {data.places.map((item) => (
            <ListRow
              key={item.name}
              title={item.name}
              detail={`${item.count} ${item.count > 1 ? 'compras' : 'compra'}`}
              value={formatCurrencyBRL(item.total)}
              color={nameColor(item.name)}
            />
          ))}
        </Panel>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  detail: {
    fontSize: 13,
  },
  week: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  weekLabel: {
    width: 62,
    fontSize: 12,
  },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 6,
  },
  weekValue: {
    width: 96,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
