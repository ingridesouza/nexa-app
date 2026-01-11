import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from './Card';
import { colors, radius, spacing } from '../theme/tokens';

type BudgetCategoryItemProps = {
  name: string;
  percentUsed: number;
  spentLabel: string;
  limitLabel: string;
  accentColor: string;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  isLoading?: boolean;
};

export function BudgetCategoryItem({
  name,
  percentUsed,
  spentLabel,
  limitLabel,
  accentColor,
  iconName = 'insights',
  isLoading = false,
}: BudgetCategoryItemProps) {
  if (isLoading) {
    return (
      <Card style={styles.card}>
        <View style={styles.skeletonHeader}>
          <View style={styles.skeletonIcon} />
          <View style={styles.skeletonTitle} />
        </View>
        <View style={styles.skeletonBar} />
        <View style={styles.skeletonLine} />
      </Card>
    );
  }

  const progress = Math.max(0, Math.min(percentUsed / 100, 1));

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.iconWrapper, { backgroundColor: `${accentColor}22` }]}>
          <MaterialIcons name={iconName} size={18} color={accentColor} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>{name}</Text>
          <Text style={styles.percent}>{percentUsed}% usado</Text>
        </View>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: accentColor }]} />
      </View>
      <Text style={styles.amount}>
        {spentLabel} / {limitLabel}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  percent: {
    color: colors.muted,
    fontSize: 12,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  amount: {
    color: colors.text,
    fontWeight: '600',
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  skeletonIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  skeletonTitle: {
    height: 12,
    width: '40%',
    borderRadius: 6,
    backgroundColor: colors.border,
  },
  skeletonBar: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.border,
  },
  skeletonLine: {
    height: 12,
    width: '55%',
    borderRadius: 6,
    backgroundColor: colors.border,
  },
});
