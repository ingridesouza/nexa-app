import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { buildHighlights } from '../../utils/highlights';
import { shortDay } from '../../utils/month';
import { CategoryBreakdown } from '../insights/CategoryBreakdown';
import { ListRow } from '../insights/ListRow';
import { NiloCard } from '../insights/NiloCard';
import { Panel } from '../insights/Panel';

type Props = {
  data: Insights;
  onAskNilo: (prompt: string) => void;
  onOpenMovements: (category?: string) => void;
};

const describeAlert = (alert: Insights['alerts'][number]) =>
  alert.type === 'duplicate'
    ? {
        title: `${alert.name} apareceu ${alert.times} vezes`,
        detail: `${formatCurrencyBRL(alert.amount)} cada, no dia ${shortDay(alert.date)}. Vale conferir.`,
      }
    : {
        title: `${alert.name} ficou mais caro`,
        detail: `Era ${formatCurrencyBRL(alert.previous ?? 0)}, agora ${formatCurrencyBRL(alert.amount)}.`,
      };

export function SummaryTab({ data, onAskNilo, onOpenMovements }: Props) {
  const colors = useColors();

  return (
    <>
      {data.alerts.length > 0 ? (
        <Panel title="Fique de olho">
          {data.alerts.map((alert) => {
            const { title, detail } = describeAlert(alert);
            return (
              <View
                key={`${alert.type}-${alert.name}-${alert.date}`}
                style={[styles.alert, { backgroundColor: withAlpha(colors.warning, 0.12) }]}
              >
                <MaterialIcons name="error-outline" size={22} color={colors.warning} />
                <View style={styles.grow}>
                  <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                  <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text>
                </View>
              </View>
            );
          })}
        </Panel>
      ) : null}

      {buildHighlights(data)
        // The card above already asks about these.
        .filter((item) => item.id !== 'uncategorized' || data.to_review.length === 0)
        .map((item) => (
        <NiloCard key={item.id} text={item.text} onPress={() => onAskNilo(item.prompt)} />
      ))}

      {data.categories.length > 0 ? (
        <Panel title="Para onde foi o dinheiro">
          <CategoryBreakdown
            categories={data.categories}
            total={data.expense_total}
            onSelect={(item) => onOpenMovements(item.name)}
          />
        </Panel>
      ) : null}

      {data.recent.length > 0 ? (
        <Panel
          title="Últimas movimentações"
          action={{ label: 'Ver todas', onPress: () => onOpenMovements() }}
        >
          {data.recent.map((item) => (
            <ListRow
              key={item.id}
              title={item.title}
              detail={`${item.category ?? 'Sem categoria'} · ${shortDay(item.date)}`}
              value={`${item.kind === 'EXPENSE' ? '−' : '+'} ${formatCurrencyBRL(item.amount)}`}
              valueColor={item.kind === 'INCOME' ? colors.income : colors.text}
              category={item.category}
            />
          ))}
        </Panel>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.sm + spacing.xs,
  },
  grow: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  detail: {
    fontSize: 13,
  },
});
