import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from './Card';
import { colors, radius, spacing } from '../theme/tokens';

type TransactionRowCardProps = {
  title: string;
  categoryLabel: string;
  amountLabel: string;
  kind: 'INCOME' | 'EXPENSE';
  iconName?: keyof typeof MaterialIcons.glyphMap;
  accentColor?: string;
  isLoading?: boolean;
  onPress?: () => void;
};

const incomeColor = '#14b8a6';
const expenseColor = '#7c3aed';

const toRgba = (hex: string, opacity: number) => {
  const sanitized = hex.replace('#', '');
  if (sanitized.length !== 6) {
    return `rgba(67, 56, 202, ${opacity})`;
  }
  const r = Number.parseInt(sanitized.slice(0, 2), 16);
  const g = Number.parseInt(sanitized.slice(2, 4), 16);
  const b = Number.parseInt(sanitized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

export function TransactionRowCard({
  title,
  categoryLabel,
  amountLabel,
  kind,
  iconName = 'receipt-long',
  accentColor,
  isLoading = false,
  onPress,
}: TransactionRowCardProps) {
  if (isLoading) {
    return (
      <Card style={styles.card}>
        <View style={styles.skeletonRow}>
          <View style={styles.skeletonIcon} />
          <View style={styles.skeletonTextGroup}>
            <View style={styles.skeletonTitle} />
            <View style={styles.skeletonSubtitle} />
          </View>
        </View>
        <View style={styles.skeletonAmount} />
      </Card>
    );
  }

  const resolvedAccent = accentColor ?? (kind === 'INCOME' ? incomeColor : expenseColor);
  const amountColor = kind === 'INCOME' ? incomeColor : expenseColor;

  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {({ pressed }) => (
        <Card style={[styles.card, pressed && styles.cardPressed]}>
          <View style={styles.content}>
            <View style={[styles.iconWrapper, { backgroundColor: toRgba(resolvedAccent, 0.16) }]}>
              <MaterialIcons name={iconName} size={18} color={resolvedAccent} />
            </View>
            <View style={styles.texts}>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
              <Text style={styles.subtitle}>{categoryLabel}</Text>
            </View>
          </View>
          <Text style={[styles.amount, { color: amountColor }]}>{amountLabel}</Text>
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  subtitle: {
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: 'rgba(100, 116, 139, 0.7)',
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  skeletonIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.border,
  },
  skeletonTextGroup: {
    flex: 1,
    gap: spacing.xs,
  },
  skeletonTitle: {
    width: '60%',
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.border,
  },
  skeletonSubtitle: {
    width: '35%',
    height: 10,
    borderRadius: 6,
    backgroundColor: colors.border,
  },
  skeletonAmount: {
    width: 70,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.border,
  },
});
