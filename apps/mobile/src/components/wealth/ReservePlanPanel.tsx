import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing } from '../../theme/tokens';
import type { Arrival, Reserve } from '../../types/wealth';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { monthTitle } from '../../utils/month';
import { Panel } from '../insights/Panel';
import { Text } from '../Text';

const when = (arrival: Arrival) => monthTitle(arrival.month).toLowerCase();
const span = (months: number) => (months === 1 ? '1 mês' : `${months} meses`);

const SPANS: Record<number, string> = { 6: '6 meses', 12: '1 ano', 24: '2 anos' };

/** What it takes to get from what is saved to the target. */
export function ReservePlanPanel({ reserve }: { reserve: Reserve }) {
  const colors = useColors();
  const { plan } = reserve;

  if (!reserve.target) {
    return null;
  }
  if (!plan) {
    return (
      <Panel title="Para chegar lá">
        <Text style={[styles.text, { color: colors.textSecondary }]}>
          Você já chegou. Se usar a reserva, mostro aqui como completar de novo.
        </Text>
      </Panel>
    );
  }
  return (
    <Panel title="Para chegar lá">
      <Text style={[styles.small, { color: colors.muted }]}>Quanto guardar por mês</Text>
      {plan.options.map((option) => (
        <View key={option.months} style={[styles.option, { backgroundColor: colors.borderLight }]}>
          <Text style={[styles.text, { color: colors.textSecondary }]}>
            Para chegar em {SPANS[option.months] ?? span(option.months)}
          </Text>
          <Text style={[styles.value, { color: colors.text }]}>
            {formatCurrencyBRL(option.monthly)}
          </Text>
        </View>
      ))}
      {plan.pace ? (
        <Text style={[styles.text, { color: colors.text }]}>
          No seu ritmo dos últimos três meses ({formatCurrencyBRL(plan.pace.monthly)} por mês),
          você chega em {when(plan.pace)}, daqui a {span(plan.pace.months)}.
        </Text>
      ) : (
        <Text style={[styles.text, { color: colors.textSecondary }]}>
          Registre o que for guardando com o botão Guardei para eu calcular o seu ritmo.
        </Text>
      )}
      {plan.spare ? (
        <Text style={[styles.text, { color: colors.textSecondary }]}>
          Se guardar o que costuma sobrar ({formatCurrencyBRL(plan.spare.monthly)} por mês), chega
          em {when(plan.spare)}.
        </Text>
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    minHeight: 44,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
  },
  small: {
    fontSize: 12,
  },
});
