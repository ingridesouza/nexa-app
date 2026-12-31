import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { useBudgetProgress } from '../../hooks/useBudgetProgress';
import { gradients, spacing } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { nameColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { monthName } from '../../utils/month';
import { ListRow } from '../insights/ListRow';
import { MonthBars } from '../insights/MonthBars';
import { Panel } from '../insights/Panel';
import { Text } from '../Text';

type Props = {
  data: Insights;
  onSelectMonth: (month: string) => void;
  onPlan: () => void;
  onSelectCategory: (category?: string) => void;
};

/** Days of the month that already happened, to average the spending over. */
function daysCounted(month: string) {
  const [year, number] = month.split('-').map(Number);
  const today = new Date();
  const isCurrent = today.getFullYear() === year && today.getMonth() + 1 === number;
  return isCurrent ? today.getDate() : new Date(year, number, 0).getDate();
}

function MonthBudget({ month, onPlan }: { month: string; onPlan: () => void }) {
  const colors = useColors();
  const budgets = useBudgetProgress(month);
  const limits = budgets.data?.categories ?? [];
  const planned = limits.reduce((sum, item) => sum + Number(item.limit), 0);
  const used = limits.reduce((sum, item) => sum + Number(item.spent), 0);
  const percent = planned > 0 ? Math.round((used / planned) * 100) : 0;

  return (
    <Panel
      title="Orçamento do mês"
      action={{ label: planned > 0 ? 'Ajustar' : 'Definir', onPress: onPlan }}
    >
      {planned > 0 ? (
        <>
          <View style={[styles.budgetTrack, { backgroundColor: colors.borderLight }]}>
            <View
              style={[
                styles.budgetFill,
                {
                  width: `${Math.min(100, percent)}%`,
                  backgroundColor: percent > 100 ? colors.danger : colors.info,
                },
              ]}
            />
          </View>
          <View style={styles.between}>
            <Text style={[styles.detail, { color: colors.textSecondary }]}>
              {formatCurrencyBRL(used)} de {formatCurrencyBRL(planned)}
            </Text>
            <Text style={[styles.strong, { color: colors.text }]}>{percent}% usado</Text>
          </View>
        </>
      ) : (
        <Text style={[styles.detail, { color: colors.muted }]}>
          Escolha um limite por categoria e acompanhe aqui quanto ainda está disponível.
        </Text>
      )}
    </Panel>
  );
}

export function SpendingTab({ data, onSelectMonth, onPlan, onSelectCategory }: Props) {
  const colors = useColors();
  const top = Math.max(1, ...data.weeks.map((week) => Number(week.spent)));
  const perDay = Number(data.expense_total) / daysCounted(data.month);

  return (
    <>
      <MonthBudget month={data.month} onPlan={onPlan} />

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
                <View style={[styles.fill, { width: `${(Number(week.spent) / top) * 100}%` }]}>
                  {Number(week.spent) === top ? (
                    <LinearGradient
                      colors={gradients.nilo}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={StyleSheet.absoluteFill}
                    />
                  ) : (
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary }]} />
                  )}
                </View>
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

      {data.places.length > 0 ? (
        <Panel
          bare
          title="Onde você mais gastou"
          action={{ label: 'Ver todas', onPress: () => onSelectCategory() }}
        >
          {data.places.map((item) => (
            <ListRow
              boxed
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
  strong: {
    fontSize: 13,
    fontWeight: '600',
  },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  budgetTrack: {
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
  },
  budgetFill: {
    height: '100%',
    borderRadius: 7,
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
    overflow: 'hidden',
  },
  weekValue: {
    width: 96,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
});
