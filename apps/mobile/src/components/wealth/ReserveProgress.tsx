import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import type { Reserve } from '../../types/wealth';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { Text } from '../Text';

/** How far the emergency reserve is: saved, target, what is missing. */
export function ReserveProgress({ reserve, hidden }: { reserve: Reserve; hidden?: boolean }) {
  const colors = useColors();
  const money = (value: string) => (hidden ? 'R$ ••••' : formatCurrencyBRL(value));
  const tone = reserve.reached ? colors.success : colors.accent;
  const status = reserve.reached ? 'Meta alcançada' : `${reserve.percent ?? 0}% da meta`;

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Text style={[styles.saved, { color: colors.text }]}>{money(reserve.saved)}</Text>
        {reserve.target ? (
          <View style={[styles.tag, { backgroundColor: withAlpha(tone, 0.14) }]}>
            <Text style={[styles.tagText, { color: tone }]}>{status}</Text>
          </View>
        ) : null}
      </View>
      {reserve.target ? (
        <>
          <View style={[styles.track, { backgroundColor: colors.borderLight }]}>
            <View
              style={[styles.fill, { width: `${reserve.percent ?? 0}%`, backgroundColor: tone }]}
            />
          </View>
          <View style={styles.top}>
            <Text style={[styles.detail, { color: colors.textSecondary }]}>
              Meta {money(reserve.target)}
            </Text>
            {reserve.reached ? null : (
              <Text style={[styles.missing, { color: colors.text }]}>
                Faltam {money(reserve.missing ?? '0')}
              </Text>
            )}
          </View>
        </>
      ) : (
        <Text style={[styles.detail, { color: colors.muted }]}>
          Escolha um valor de meta, ou anexe um extrato para eu calcular pelos seus gastos.
        </Text>
      )}
      {reserve.covers_months && Number(reserve.saved) > 0 ? (
        <Text style={[styles.detail, { color: colors.textSecondary }]}>
          Hoje cobre {reserve.covers_months.replace('.', ',')} meses dos seus gastos.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  saved: {
    fontSize: 34,
    fontWeight: '600',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  tag: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  track: {
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 7,
  },
  detail: {
    fontSize: 13,
  },
  missing: {
    fontSize: 13,
    fontWeight: '600',
  },
});
