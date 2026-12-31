import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing, withAlpha } from '../../theme/tokens';
import type { ReserveMove } from '../../types/wealth';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { shortDay } from '../../utils/month';
import { Panel } from '../insights/Panel';
import { Text } from '../Text';

type Props = {
  title: string;
  moves: ReserveMove[];
  onUndo: (id: string) => void;
};

/** What went in and out; tapping one offers to undo it. */
export function MoveHistory({ title, moves, onUndo }: Props) {
  const colors = useColors();
  const [open, setOpen] = useState<string | null>(null);

  if (moves.length === 0) {
    return null;
  }
  return (
    <Panel title={title}>
      {moves.map((move) => {
        const out = move.kind === 'WITHDRAWAL';
        const tone = out ? colors.expense : colors.income;
        return (
          <View key={move.id}>
            <Pressable
              onPress={() => setOpen((current) => (current === move.id ? null : move.id))}
              accessibilityRole="button"
              style={styles.row}
            >
              <View style={[styles.badge, { backgroundColor: withAlpha(tone, 0.12) }]}>
                <Feather
                  name={out ? 'arrow-up-right' : 'arrow-down-left'}
                  size={18}
                  color={tone}
                />
              </View>
              <View style={styles.grow}>
                <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                  {out ? `Resgate · ${move.category ?? 'Sem categoria'}` : 'Guardado'}
                </Text>
                <Text numberOfLines={1} style={[styles.small, { color: colors.muted }]}>
                  {move.investment} · {shortDay(move.date)}
                </Text>
              </View>
              <Text style={[styles.name, { color: tone }]}>
                {out ? '−' : '+'} {formatCurrencyBRL(move.amount)}
              </Text>
            </Pressable>
            {open === move.id ? (
              <Pressable
                onPress={() => onUndo(move.id)}
                accessibilityRole="button"
                style={styles.undo}
              >
                <Text style={[styles.small, { color: colors.danger }]}>Desfazer este registro</Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </Panel>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    minHeight: 52,
  },
  badge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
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
  undo: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
  },
});
