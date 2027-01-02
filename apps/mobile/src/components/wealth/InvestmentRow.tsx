import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing, withAlpha } from '../../theme/tokens';
import type { Investment } from '../../types/wealth';
import { nameColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { shortDay } from '../../utils/month';
import { Text } from '../Text';

export function InvestmentRow({ item, onPress }: { item: Investment; onPress: () => void }) {
  const colors = useColors();
  const color = nameColor(item.institution);
  let note = `${item.type_label} · ${item.institution}`;
  if (item.goal) {
    note = item.goal.reached
      ? `Meta batida · ${item.institution}`
      : `${item.goal.percent}% da meta · ${item.institution}`;
  }

  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.row}>
      <View style={[styles.badge, { backgroundColor: withAlpha(color, 0.12) }]}>
        <Feather name={item.is_reserve ? 'shield' : 'trending-up'} size={18} color={color} />
      </View>
      <View style={styles.grow}>
        <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
          {item.name}
        </Text>
        <Text numberOfLines={1} style={[styles.small, { color: colors.muted }]}>
          {note}
        </Text>
      </View>
      <View style={styles.end}>
        <Text style={[styles.name, { color: colors.text }]}>
          {formatCurrencyBRL(item.balance)}
        </Text>
        <Text style={[styles.small, { color: item.stale ? colors.warning : colors.muted }]}>
          {item.stale ? 'atualizar' : `em ${shortDay(item.balance_on)}`}
        </Text>
      </View>
      <Feather name="chevron-right" size={16} color={colors.placeholder} />
    </Pressable>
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
  end: {
    alignItems: 'flex-end',
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: '500',
  },
  small: {
    fontSize: 12,
  },
});
