import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius, shadow, spacing } from '../theme/tokens';

type BudgetGradientCardProps = {
  percentUsed: number;
  spentLabel: string;
  limitLabel: string;
  isLoading?: boolean;
};

const clampPercent = (value: number) => {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(Math.round(value), 100));
};

export function BudgetGradientCard({
  percentUsed,
  spentLabel,
  limitLabel,
  isLoading = false,
}: BudgetGradientCardProps) {
  const colors = useColors();
  const clampedPercent = clampPercent(percentUsed);
  const progress = clampedPercent / 100;
  const progressWidth: `${number}%` = `${(isLoading ? 0.35 : progress) * 100}%`;

  return (
    <LinearGradient
      colors={[colors.primary, colors.primaryLight]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.bubble} />
      <View style={styles.bubbleSmall} />

      <View style={styles.labelRow}>
        <View style={styles.labelIcon}>
          <MaterialIcons name="account-balance-wallet" size={16} color="rgba(255,255,255,0.9)" />
        </View>
        <Text style={styles.label}>ORÇAMENTO TOTAL</Text>
      </View>

      {isLoading ? (
        <View style={styles.skeletonGroup}>
          <View style={styles.skeletonTitle} />
          <View style={styles.skeletonSubtitle} />
        </View>
      ) : (
        <>
          <Text style={styles.title}>Você já usou {clampedPercent}% do que planejou</Text>
          <Text style={styles.subtitle}>
            {spentLabel} de {limitLabel}
          </Text>
        </>
      )}

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: progressWidth }]} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    overflow: 'hidden',
    ...shadow.card,
  },
  bubble: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    top: -85,
    right: -50,
  },
  bubbleSmall: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    bottom: -30,
    right: 30,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  labelIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
  },
  progressTrack: {
    height: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.25)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  skeletonGroup: {
    gap: spacing.xs,
  },
  skeletonTitle: {
    height: 18,
    width: '80%',
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  skeletonSubtitle: {
    height: 14,
    width: '55%',
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
});
