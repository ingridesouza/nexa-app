import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius, spacing } from '../theme/tokens';
import { Card } from './Card';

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
  const colors = useColors();

  if (isLoading) {
    return (
      <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.skeletonHeader}>
          <View style={[styles.skeletonIcon, { backgroundColor: colors.border }]} />
          <View style={[styles.skeletonTitle, { backgroundColor: colors.border }]} />
        </View>
        <View style={[styles.skeletonBar, { backgroundColor: colors.border }]} />
        <View style={[styles.skeletonLine, { backgroundColor: colors.border }]} />
      </Card>
    );
  }

  const clampedPercent = clampPercent(percentUsed);
  const progressWidth: `${number}%` = `${clampedPercent}%`;
  const content = (
    <>
      <View style={styles.header}>
        <View style={[styles.iconWrapper, { backgroundColor: `${accentColor}1f` }]}>
          <MaterialIcons name={iconName} size={18} color={accentColor} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>{name}</Text>
          <Text style={[styles.percent, { color: accentColor }]}>{clampedPercent}% usado</Text>
        </View>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
        <View style={[styles.progressFill, { width: progressWidth, backgroundColor: accentColor }]} />
      </View>
      <Text style={[styles.amount, { color: colors.muted }]}>
        {spentLabel} / {limitLabel}
      </Text>
    </>
  );

  if (!onPress) {
    return (
      <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {content}
      </Card>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Editar limite de ${name}`}
    >
      {({ pressed }) => (
        <Card
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && styles.cardPressed,
          ]}
        >
          {content}
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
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
  },
  percent: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  amount: {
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
  },
  skeletonTitle: {
    height: 12,
    width: '40%',
    borderRadius: 6,
  },
  skeletonBar: {
    height: 8,
    borderRadius: 999,
  },
  skeletonLine: {
    height: 12,
    width: '55%',
    borderRadius: 6,
  },
});
