import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, shadow, spacing, withAlpha } from '../../theme/tokens';
import type { Bank } from '../../types/wealth';
import { accountLabel } from '../../utils/accountLabel';
import { nameColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { Panel } from '../insights/Panel';
import { Text } from '../Text';

type Props = {
  banks: Bank[];
  hidden: boolean;
  /** A card opens on itself; the bank's account opens the whole bank. */
  onOpen: (bank: string, cardId?: string) => void;
  onAdd: () => void;
};

/** One small card per bank account or credit card. */
export function AccountsStrip({ banks, hidden, onOpen, onAdd }: Props) {
  const colors = useColors();
  const items = banks.flatMap((bank) => {
    if (bank.accounts.length === 0) {
      return [
        {
          key: bank.name,
          bank: bank.name,
          cardId: undefined,
          label: 'Guardado',
          value: bank.invested,
          card: false,
        },
      ];
    }
    return bank.accounts.map((account) => ({
      key: account.id,
      bank: bank.name,
      cardId: account.type === 'CREDIT_CARD' ? account.id : undefined,
      label: account.type === 'CREDIT_CARD' ? accountLabel(account) : 'Saíram da conta',
      value: account.spent,
      card: account.type === 'CREDIT_CARD',
    }));
  });
  if (items.length === 0) {
    return null;
  }

  return (
    <Panel bare title="Seus bancos e cartões">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {items.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => onOpen(item.bank, item.cardId)}
            accessibilityRole="button"
            accessibilityLabel={`${item.bank}, ${item.label}`}
            style={[styles.card, shadow.card, { backgroundColor: colors.surface }]}
          >
            <View style={styles.head}>
              <View
                style={[styles.badge, { backgroundColor: withAlpha(nameColor(item.bank), 0.12) }]}
              >
                <Feather
                  name={item.card ? 'credit-card' : 'briefcase'}
                  size={15}
                  color={nameColor(item.bank)}
                />
              </View>
              <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                {item.bank}
              </Text>
            </View>
            <Text style={[styles.value, { color: colors.text }]}>
              {hidden ? 'R$ ••••' : formatCurrencyBRL(item.value)}
            </Text>
            <Text numberOfLines={1} style={[styles.detail, { color: colors.muted }]}>
              {item.label}
            </Text>
          </Pressable>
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
    width: 196,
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
