import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import type { PendingLine, Wealth } from '../../types/wealth';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { shortDay } from '../../utils/month';
import { Panel } from '../insights/Panel';
import { Text } from '../Text';

const SHOWN = 4;

type Props = {
  data: Wealth;
  onAnswer: (line: PendingLine, accept?: boolean) => void;
};

/** Statement lines still waiting for "where did it go" or "where did it come from". */
export function PendingLines({ data, onAnswer }: Props) {
  const colors = useColors();
  if (data.pending_count === 0) {
    return null;
  }
  const names = new Map(data.investments.map((item) => [item.id, item.name]));

  return (
    <Panel title="Do seu extrato, falta dizer">
      {data.pending_lines.slice(0, SHOWN).map((line) => {
        const guess = line.suggested ? names.get(line.suggested) : undefined;
        const out = line.kind === 'WITHDRAWAL';
        return (
          <View key={line.id} style={styles.item}>
            <Pressable
              onPress={() => onAnswer(line)}
              accessibilityRole="button"
              style={styles.row}
            >
              <View style={styles.grow}>
                <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                  {out ? 'Resgate' : 'Aplicação'} de {formatCurrencyBRL(line.amount)}
                </Text>
                <Text style={[styles.small, { color: colors.muted }]}>
                  {line.institution ?? line.description} · {shortDay(line.date)}
                </Text>
              </View>
              <Text style={[styles.link, { color: colors.accent }]}>
                {out ? 'De onde saiu?' : 'Para onde foi?'}
              </Text>
            </Pressable>
            {guess ? (
              <Pressable
                onPress={() => onAnswer(line, true)}
                accessibilityRole="button"
                style={[styles.guess, { backgroundColor: colors.borderLight }]}
              >
                <Text style={[styles.small, { color: colors.text }]}>
                  {out ? `Saiu de ${guess}` : `Foi para ${guess}`} · como da última vez
                </Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
      {data.pending_count > SHOWN ? (
        <Text style={[styles.small, { color: colors.muted }]}>
          E mais {data.pending_count - SHOWN}.
        </Text>
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  item: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
  },
  grow: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: '500',
  },
  small: {
    fontSize: 12,
  },
  link: {
    fontSize: 13,
    fontWeight: '500',
  },
  guess: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    minHeight: 36,
    justifyContent: 'center',
  },
});
