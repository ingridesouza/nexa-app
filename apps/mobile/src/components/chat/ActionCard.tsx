import { MaterialIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import type { ActionStatus, AssistantAction } from '../../types/assistant';
import { Card } from '../Card';
import { GhostButton } from '../GhostButton';
import { PrimaryButton } from '../PrimaryButton';

const PREVIEW_LINES = 5;

const OUTCOME: Record<Exclude<ActionStatus, 'PENDING'>, string> = {
  DONE: 'Feito, já está no seu Nexa.',
  REJECTED: 'Você recusou. Nada foi alterado.',
  EXPIRED: 'Essa sugestão venceu. Peça de novo.',
  FAILED: 'Não deu certo. Peça de novo.',
};

type ActionCardProps = {
  action: AssistantAction;
  busy: boolean;
  onDecide: (approve: boolean) => void;
};

/** What would change, shown in full before the user allows it. */
export function ActionCard({ action, busy, onDecide }: ActionCardProps) {
  const colors = useColors();
  const [showAll, setShowAll] = useState(false);
  const lines = showAll ? action.lines : action.lines.slice(0, PREVIEW_LINES);
  const hidden = action.lines.length - lines.length;
  const done = action.status === 'DONE';

  return (
    <Card style={styles.card}>
      <Text style={[styles.title, { color: colors.text }]}>{action.title}</Text>
      {lines.map((line) => (
        <Text key={line} style={[styles.line, { color: colors.textSecondary }]}>
          {line}
        </Text>
      ))}
      {hidden > 0 ? (
        <Pressable onPress={() => setShowAll(true)} accessibilityRole="button" style={styles.more}>
          <Text style={[styles.line, { color: colors.accent }]}>Ver mais {hidden}</Text>
        </Pressable>
      ) : null}

      {action.status === 'PENDING' ? (
        <View style={styles.buttons}>
          <PrimaryButton
            label="Permitir"
            onPress={() => onDecide(true)}
            disabled={busy}
            containerStyle={styles.button}
          />
          <GhostButton
            label="Agora não"
            tone="muted"
            onPress={() => onDecide(false)}
            disabled={busy}
            containerStyle={styles.button}
          />
        </View>
      ) : (
        <View style={styles.outcome}>
          <MaterialIcons
            name={done ? 'check-circle' : 'info-outline'}
            size={18}
            color={done ? colors.success : colors.muted}
          />
          <Text style={[styles.line, { color: done ? colors.success : colors.muted }]}>
            {OUTCOME[action.status]}
          </Text>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  line: {
    fontSize: 13,
    lineHeight: 19,
  },
  more: {
    minHeight: 32,
    justifyContent: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  button: {
    flex: 1,
  },
  outcome: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
