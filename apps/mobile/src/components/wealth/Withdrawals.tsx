import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing } from '../../theme/tokens';
import type { Reserve } from '../../types/wealth';
import { categoryColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { Panel } from '../insights/Panel';
import { Text } from '../Text';
import { page } from './WealthStyles';

export function Withdrawals({ reserve }: { reserve: Reserve }) {
  const colors = useColors();
  const top = Math.max(1, ...reserve.withdrawals_by_category.map((item) => Number(item.total)));

  return (
    <Panel title="Resgates nos últimos 12 meses">
      {reserve.withdrawals_by_category.length === 0 ? (
        <Text style={[page.small, { color: colors.muted }]}>
          Nenhum resgate da reserva nesse período.
        </Text>
      ) : (
        <>
          <Text style={[page.total, { color: colors.text }]}>
            {formatCurrencyBRL(reserve.withdrawn_12m)}
          </Text>
          {reserve.withdrawals_by_category.map((item) => (
            <View key={item.name} style={styles.category}>
              <View style={page.between}>
                <Text style={[page.name, { color: colors.text }]}>{item.name}</Text>
                <Text style={[page.name, { color: colors.text }]}>
                  {formatCurrencyBRL(item.total)}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: colors.borderLight }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${(Number(item.total) / top) * 100}%`,
                      backgroundColor: categoryColor(item.name),
                    },
                  ]}
                />
              </View>
            </View>
          ))}
          <Text style={[page.small, { color: colors.muted }]}>
            No mesmo período você guardou {formatCurrencyBRL(reserve.deposited_12m)} na reserva.
          </Text>
        </>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  category: {
    gap: spacing.xs,
  },
  track: {
    height: 10,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
});
