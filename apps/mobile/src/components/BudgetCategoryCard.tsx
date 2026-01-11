import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from './Card';
import { colors, radius, spacing } from '../theme/tokens';

type BudgetCategoryCardProps = {
  name: string;
  percentUsed: number;
  spentLabel: string;
  limitLabel: string;
  accentColor: string;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  isLoading?: boolean;
  onPress?: () => void;
};

const clampPercent = (value: number) => {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(Math.round(value), 100));
};

export function BudgetCategoryCard({
  name,
  percentUsed,
  spentLabel,
  limitLabel,
  accentColor,
  iconName = 'insights',
  isLoading = false,
  onPress,
}: BudgetCategoryCardProps) {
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

  const clampedPercent = clampPercent(percentUsed);
  const progressWidth = `${clampedPercent}%`;
  const content = (
    <>
      <View style={styles.header}>
        <View style={[styles.iconWrapper, { backgroundColor: `${accentColor}1f` }]}>
          <MaterialIcons name={iconName} size={18} color={accentColor} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>{name}</Text>
          <Text style={[styles.percent, { color: accentColor }]}>{clampedPercent}% usado</Text>
        </View>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: progressWidth, backgroundColor: accentColor }]} />
      </View>
      <Text style={styles.amount}>
        {spentLabel} / {limitLabel}
      </Text>
    </>
  );

  if (!onPress) {
    return <Card style={styles.card}>{content}</Card>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Editar limite de ${name}`}
    >
      {({ pressed }) => (
        <Card style={[styles.card, pressed && styles.cardPressed]}>{content}</Card>
      )}
    </Pressable>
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
  cardPressed: {
    transform: [{ scale: 0.98 }],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconWrapper: {
    width: 38,
    height: 38,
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
    fontSize: 12,
    fontWeight: '600',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(148, 163, 184, 0.18)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  amount: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  skeletonIcon: {
    width: 38,
    height: 38,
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
