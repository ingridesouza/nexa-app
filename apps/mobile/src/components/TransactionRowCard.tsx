import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius, spacing } from '../theme/tokens';
import { Card } from './Card';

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

const toRgba = (hex: string, opacity: number) => {
  const sanitized = hex.replace('#', '');
  if (sanitized.length !== 6) {
    return `rgba(15, 118, 110, ${opacity})`;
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
  const colors = useColors();

  if (isLoading) {
    return (
      <Card style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <View style={styles.skeletonRow}>
          <View style={[styles.skeletonIcon, { backgroundColor: colors.border }]} />
          <View style={styles.skeletonTextGroup}>
            <View style={[styles.skeletonTitle, { backgroundColor: colors.border }]} />
            <View style={[styles.skeletonSubtitle, { backgroundColor: colors.border }]} />
          </View>
        </View>
        <View style={[styles.skeletonAmount, { backgroundColor: colors.border }]} />
      </Card>
    );
  }

  const resolvedAccent = accentColor ?? (kind === 'INCOME' ? colors.income : colors.expense);
  const amountColor = kind === 'INCOME' ? colors.income : colors.expense;

  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {({ pressed }) => (
        <Card style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }, pressed && styles.cardPressed]}>
          <View style={styles.content}>
            <View style={[styles.iconWrapper, { backgroundColor: toRgba(resolvedAccent, 0.16) }]}>
              <MaterialIcons name={iconName} size={18} color={resolvedAccent} />
            </View>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                {title}
              </Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>{categoryLabel}</Text>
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
  },
  subtitle: {
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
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
  },
  skeletonTextGroup: {
    flex: 1,
    gap: spacing.xs,
  },
  skeletonTitle: {
    width: '60%',
    height: 12,
    borderRadius: 6,
  },
  skeletonSubtitle: {
    width: '35%',
    height: 10,
    borderRadius: 6,
  },
  skeletonAmount: {
    width: 70,
    height: 12,
    borderRadius: 6,
  },
});
