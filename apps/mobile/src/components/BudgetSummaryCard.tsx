import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing } from '../theme/tokens';

type BudgetSummaryCardProps = {
  title: string;
  subtitle: string;
  percentUsed: number;
  isLoading?: boolean;
};

export function BudgetSummaryCard({
  title,
  subtitle,
  percentUsed,
  isLoading = false,
}: BudgetSummaryCardProps) {
  const progress = Math.max(0, Math.min(percentUsed / 100, 1));

  return (
    <LinearGradient colors={['#5b4bff', '#7c3aed']} style={styles.card}>
      <View style={styles.bubble} />
      <Text style={styles.label}>ORÇAMENTO TOTAL</Text>
      {isLoading ? (
        <View style={styles.skeletonGroup}>
          <View style={styles.skeletonTitle} />
          <View style={styles.skeletonSubtitle} />
        </View>
      ) : (
        <>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </>
      )}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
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
  },
  bubble: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    top: -80,
    right: -40,
  },
  label: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.25)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#f5f3ff',
    shadowColor: '#fff',
    shadowOpacity: 0.6,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  skeletonGroup: {
    gap: spacing.xs,
  },
  skeletonTitle: {
    height: 18,
    width: '75%',
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  skeletonSubtitle: {
    height: 14,
    width: '50%',
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
});
