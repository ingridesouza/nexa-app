import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../contexts/ThemeContext';
import { radius, spacing } from '../../theme/tokens';

/** Colors for text and controls sitting on the band, the same in both themes. */
export const onBand = {
  text: '#FFFFFF',
  muted: 'rgba(255, 255, 255, 0.76)',
  fill: 'rgba(255, 255, 255, 0.14)',
  income: '#8EE0B0',
  expense: '#FFB4A8',
};

/** Solid block at the top of a screen, holding its one main number. */
export function HeroBand({ children }: { children: React.ReactNode }) {
  const { colors, isDark } = useTheme();
  return (
    <View
      style={[styles.band, { backgroundColor: isDark ? colors.surfaceElevated : colors.primary }]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
  },
});
