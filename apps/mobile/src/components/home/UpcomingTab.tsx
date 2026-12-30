import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing, withAlpha } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { monthName } from '../../utils/month';
import { ListRow } from '../insights/ListRow';
import { NiloCard } from '../insights/NiloCard';
import { Panel } from '../insights/Panel';

type Props = {
  data: Insights;
  onAskNilo: (prompt: string) => void;
};

/** What is already spoken for, so the next month does not come as a surprise. */
export function UpcomingTab({ data, onAskNilo }: Props) {
  const colors = useColors();
  const next = data.upcoming;
  const month = monthName(next.month);
  const income = Number(next.income ?? 0);
  const committed = Number(next.committed);
  const share = income > 0 ? Math.min(100, Math.round((committed / income) * 100)) : 0;
  const nothing = data.recurring.length === 0 && data.installments.length === 0;

  return (
    <>
      <Panel title={`Previsão de ${month}`}>
        {next.income ? (
          <>
            <View style={styles.line}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {next.income_source === 'declared' ? 'Sua renda informada' : 'Média das entradas'}
              </Text>
              <Text style={[styles.value, { color: colors.income }]}>
                {formatCurrencyBRL(next.income)}
              </Text>
            </View>
            <View style={styles.line}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Já comprometido</Text>
              <Text style={[styles.value, { color: colors.text }]}>
                − {formatCurrencyBRL(committed)}
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: withAlpha(colors.success, 0.25) }]}>
              <View
                style={[styles.fill, { width: `${share}%`, backgroundColor: colors.warning }]}
              />
            </View>
            <View style={styles.line}>
              <Text style={[styles.strong, { color: colors.text }]}>Para o dia a dia</Text>
              <Text style={[styles.big, { color: colors.text }]}>
                {formatCurrencyBRL(next.free ?? 0)}
              </Text>
            </View>
          </>
        ) : (
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Já comprometido: {formatCurrencyBRL(committed)}. Informe sua renda ao Nilo para saber
            quanto fica livre.
          </Text>
        )}
      </Panel>

      <NiloCard
        text={`Quer planejar ${month} comigo?`}
        onPress={() => onAskNilo(`Me ajude a planejar o mês de ${month}.`)}
      />

      {data.installments.length > 0 ? (
        <Panel title="Parcelas em andamento">
          {data.installments.map((item) => (
            <ListRow
              key={`${item.name}-${item.total}-${item.amount}`}
              title={item.name}
              detail={`${item.current} de ${item.total} · faltam ${formatCurrencyBRL(
                Number(item.amount) * (item.total - item.current),
              )}`}
              value={formatCurrencyBRL(item.amount)}
              color={colors.primary}
            />
          ))}
        </Panel>
      ) : null}

      {data.recurring.length > 0 ? (
        <Panel title="Assinaturas e contas fixas">
          {data.recurring.map((item) => (
            <ListRow
              key={item.name}
              title={item.name}
              detail={`Dia ${item.day} · ${formatCurrencyBRL(Number(item.amount) * 12)} por ano`}
              value={formatCurrencyBRL(item.amount)}
              color={colors.accent}
            />
          ))}
        </Panel>
      ) : null}

      {nothing ? (
        <Panel title="Parcelas e assinaturas">
          <Text style={[styles.label, { color: colors.muted }]}>
            Aparecem aqui quando houver faturas com parcelas ou cobranças repetidas em dois meses.
          </Text>
        </Panel>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    fontSize: 14,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  strong: {
    fontSize: 15,
    fontWeight: '700',
  },
  big: {
    fontSize: 24,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
