import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing } from '../../theme/tokens';
import type { Wealth } from '../../types/wealth';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { Panel } from '../insights/Panel';
import { Text } from '../Text';
import { DistributionBar } from '../wealth/DistributionBar';
import { ReserveProgress } from '../wealth/ReserveProgress';

type Props = {
  data: Wealth;
  hidden: boolean;
  onReserve: (add?: boolean) => void;
  onInvestments: () => void;
};

/** The emergency reserve always; investments once there is something kept. */
export function SavingsCards({ data, hidden, onReserve, onInvestments }: Props) {
  const colors = useColors();
  const { reserve } = data;
  const last = reserve.moves.find((move) => move.kind === 'WITHDRAWAL');

  return (
    <>
      <Panel title="Reserva de emergência" action={{ label: 'Ver', onPress: () => onReserve() }}>
        {reserve.places > 0 ? (
          <Pressable onPress={() => onReserve()} accessibilityRole="button">
            <ReserveProgress reserve={reserve} hidden={hidden} />
          </Pressable>
        ) : (
          <Pressable
            onPress={() => onReserve(true)}
            accessibilityRole="button"
            style={[styles.start, { backgroundColor: colors.borderLight }]}
          >
            <Feather name="shield" size={20} color={colors.text} />
            <Text style={[styles.startText, { color: colors.text }]}>
              Quanto você já tem guardado para imprevistos?
            </Text>
            <Feather name="arrow-up-right" size={18} color={colors.text} />
          </Pressable>
        )}
        {last ? (
          <Text style={[styles.small, { color: colors.muted }]}>
            Último resgate: {hidden ? 'R$ ••••' : formatCurrencyBRL(last.amount)} para{' '}
            {(last.category ?? 'sem categoria').toLowerCase()}.
          </Text>
        ) : null}
        {data.pending_count > 0 ? (
          <Pressable onPress={() => onReserve()} accessibilityRole="button">
            <Text style={[styles.link, { color: colors.accent }]}>
              {data.pending_count} aplicações e resgates do extrato sem destino
            </Text>
          </Pressable>
        ) : null}
      </Panel>

      {data.investments.length > 0 ? (
        <Panel title="Investimentos" action={{ label: 'Ver', onPress: onInvestments }}>
          <View>
            <Text style={[styles.total, { color: colors.text }]}>
              {hidden ? 'R$ ••••' : formatCurrencyBRL(data.total)}
            </Text>
            <Text style={[styles.small, { color: colors.muted }]}>por banco</Text>
          </View>
          <DistributionBar
            hidden={hidden}
            parts={data.by_bank.map((bank) => ({ name: bank.name, total: Number(bank.total) }))}
          />
        </Panel>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  startText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  small: {
    fontSize: 12,
  },
  link: {
    fontSize: 13,
    fontWeight: '500',
  },
  total: {
    fontSize: 28,
    fontWeight: '600',
    letterSpacing: -0.6,
  },
});
