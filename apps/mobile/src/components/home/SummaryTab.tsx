import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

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
import { Text } from '../Text';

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
      {data.categories.length > 0 ? (
        <Panel title="Para onde foi o dinheiro">
          <CategoryBreakdown
            categories={data.categories}
            total={data.expense_total}
            onSelect={(item) => onOpenMovements(item.name)}
          />
        </Panel>
      ) : null}

      {data.alerts.length > 0 ? (
        <Panel title="Fique de olho">
          {data.alerts.map((alert) => {
            const { title, detail } = describeAlert(alert);
            return (
              <View key={`${alert.type}-${alert.name}-${alert.date}`} style={styles.alert}>
                <View style={[styles.mark, { backgroundColor: withAlpha(colors.warning, 0.12) }]}>
                  <Feather name="alert-circle" size={18} color={colors.warning} />
                </View>
                <View style={styles.grow}>
                  <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                  <Text style={[styles.detail, { color: colors.muted }]}>{detail}</Text>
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

      {data.recent.length > 0 ? (
        <Panel
          bare
          title="Últimas movimentações"
          action={{ label: 'Ver todas', onPress: () => onOpenMovements() }}
        >
          {data.recent.map((item) => (
            <ListRow
              boxed
              key={item.id}
              title={item.title}
              detail={item.category ?? 'Sem categoria'}
              value={`${item.kind === 'EXPENSE' ? '−' : '+'} ${formatCurrencyBRL(item.amount)}`}
              valueColor={item.kind === 'INCOME' ? colors.income : colors.text}
              note={shortDay(item.date)}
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
    gap: spacing.sm + spacing.xs,
  },
  mark: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: '500',
  },
  detail: {
    fontSize: 13,
  },
});
