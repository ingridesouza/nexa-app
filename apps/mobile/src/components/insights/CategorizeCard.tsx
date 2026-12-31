import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../Text';

import { useColors } from '../../contexts/ThemeContext';
import { fetchCategories, setTransactionCategory } from '../../services/finance';
import { radius, shadow, spacing, withAlpha } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { categoryVisual } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { STALE_AFTER_IMPORT } from '../../utils/staleAfterImport';
import { CategoryIcon } from '../CategoryIcon';

type Props = {
  places: Insights['to_review'];
  /** Movements still without a category, to say how far there is to go. */
  left: number;
  onAskNilo: (prompt: string) => void;
  /** Shows one line until tapped, where a list is what matters. */
  startClosed?: boolean;
};

/** One place at a time: a tap says what it was, no form to fill in. */
export function CategorizeCard({ places, left, onAskNilo, startClosed }: Props) {
  const colors = useColors();
  const queryClient = useQueryClient();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [done, setDone] = useState('');
  const [open, setOpen] = useState(!startClosed);
  const current = places.find((item) => !skipped.includes(item.id));
  const categories = useQuery({
    queryKey: ['categories', 'EXPENSE'],
    queryFn: () => fetchCategories('EXPENSE'),
  });
  const save = useMutation({
    mutationFn: ({ id, categoryId }: { id: string; categoryId: string; label: string }) =>
      setTransactionCategory(id, categoryId, true),
    onSuccess: async (_result, { label }) => {
      await Promise.all(
        STALE_AFTER_IMPORT.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
      setDone(label);
    },
  });

  if (!current) {
    return null;
  }

  if (!open) {
    return (
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        style={[styles.closed, { backgroundColor: withAlpha(colors.nilo, 0.12) }]}
      >
        <MaterialIcons name="help-outline" size={20} color={colors.nilo} />
        <Text style={[styles.closedText, { color: colors.text }]}>{left} sem categoria</Text>
        <Text style={[styles.linkText, { color: colors.nilo }]}>Organizar agora</Text>
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }, shadow.card]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
          O que foi isso?
        </Text>
        <View style={[styles.badge, { backgroundColor: withAlpha(colors.nilo, 0.14) }]}>
          <Text style={[styles.badgeText, { color: colors.nilo }]}>faltam {left}</Text>
        </View>
      </View>

      <View style={styles.place}>
        <CategoryIcon category={null} name={current.name} size={52} />
        <View style={styles.grow}>
          <Text numberOfLines={2} style={[styles.name, { color: colors.text }]}>
            {current.name}
          </Text>
          <Text style={[styles.detail, { color: colors.muted }]}>
            {current.channel ? `${current.channel} · ` : ''}
            {current.count} {current.count > 1 ? 'vezes' : 'vez'} ·{' '}
            {formatCurrencyBRL(current.total)}
          </Text>
        </View>
        {save.isPending ? <ActivityIndicator color={colors.primary} /> : null}
      </View>

      <View style={styles.options}>
        {(categories.data ?? []).map((item) => {
          const visual = categoryVisual(item.name);
          return (
            <Pressable
              key={item.id}
              onPress={() =>
                save.mutate({
                  id: current.id,
                  categoryId: item.id,
                  label: `${current.name} agora é ${item.name}`,
                })
              }
              disabled={save.isPending}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.option,
                { backgroundColor: pressed ? withAlpha(visual.color, 0.2) : colors.borderLight },
              ]}
            >
              <Ionicons name={visual.icon} size={17} color={visual.color} />
              <Text style={[styles.optionText, { color: colors.text }]}>{item.name}</Text>
            </Pressable>
          );
        })}
      </View>

      {save.isError ? (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          Não foi possível salvar. Toque de novo.
        </Text>
      ) : done ? (
        <Text accessibilityLiveRegion="polite" style={[styles.detail, { color: colors.success }]}>
          Anotado: {done}.
        </Text>
      ) : null}

      <View style={styles.footer}>
        <Pressable
          onPress={() => setSkipped((ids) => [...ids, current.id])}
          accessibilityRole="button"
          style={styles.link}
        >
          <Text style={[styles.linkText, { color: colors.muted }]}>Pular</Text>
        </Pressable>
        <Pressable
          onPress={() => onAskNilo('Quais movimentações estão sem categoria?')}
          accessibilityRole="button"
          style={styles.link}
        >
          <Text style={[styles.linkText, { color: colors.nilo }]}>Responder ao Nilo</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  closed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  closedText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  card: {
    borderRadius: radius.xl - 4,
    padding: spacing.md + 2,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: {
    fontSize: 16,
    fontWeight: '500',
  },
  badge: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + spacing.xs,
    paddingVertical: spacing.xs,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
  },
  grow: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '500',
  },
  detail: {
    fontSize: 13,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + spacing.xs,
    minHeight: 44,
  },
  optionText: {
    fontSize: 13,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
