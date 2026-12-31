import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors, useTheme } from '../../contexts/ThemeContext';
import { radius, shadow, spacing } from '../../theme/tokens';
import { Aurora } from '../Aurora';

/** Colors for text and controls sitting on the card's color. */
export function useOnBand() {
  const { colors, isDark } = useTheme();
  return {
    text: colors.text,
    muted: colors.textSecondary,
    fill: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.72)',
    income: colors.income,
    expense: colors.expense,
  };
}

/** The card that holds a screen's one main number, washed with the brand color. */
export function HeroBand({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.card, shadow.card, { backgroundColor: colors.surface }]}>
      <Aurora style={styles.wash} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: spacing.lg - 4,
    gap: spacing.sm,
    overflow: 'hidden',
  },
  wash: {
    bottom: '30%',
  },
});
