import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, shadow, spacing, withAlpha } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { nameColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { Panel } from '../insights/Panel';
import { Text } from '../Text';

type Props = {
  accounts: Insights['accounts'];
  hidden: boolean;
  onAdd: () => void;
};

/** One small card per bank or credit card, with what was spent on it. */
export function AccountsStrip({ accounts, hidden, onAdd }: Props) {
  const colors = useColors();
  if (accounts.length === 0) {
    return null;
  }

  return (
    <Panel bare title="Seus bancos e cartões">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {accounts.map((account) => (
          <View
            key={`${account.name}-${account.type}`}
            style={[styles.card, shadow.card, { backgroundColor: colors.surface }]}
          >
            <View style={styles.head}>
              <View
                style={[styles.badge, { backgroundColor: withAlpha(nameColor(account.name), 0.12) }]}
              >
                <Feather
                  name={account.type === 'CREDIT_CARD' ? 'credit-card' : 'briefcase'}
                  size={15}
                  color={nameColor(account.name)}
                />
              </View>
              <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                {account.name}
              </Text>
            </View>
            <Text style={[styles.value, { color: colors.text }]}>
              {hidden ? 'R$ ••••' : formatCurrencyBRL(account.spent)}
            </Text>
            <Text style={[styles.detail, { color: colors.muted }]}>
              saíram · {account.type === 'CREDIT_CARD' ? 'cartão' : 'conta'}
            </Text>
          </View>
        ))}
        <Pressable
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel="Anexar extrato de outro banco"
          style={[styles.add, { borderColor: colors.placeholder }]}
        >
          <Feather name="plus" size={20} color={colors.muted} />
        </Pressable>
      </ScrollView>
    </Panel>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
    paddingBottom: spacing.xs,
  },
  card: {
    width: 172,
    borderRadius: radius.lg + 2,
    padding: spacing.md,
    gap: spacing.xs,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  value: {
    fontSize: 18,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  detail: {
    fontSize: 12,
  },
  add: {
    width: 52,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.lg + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
