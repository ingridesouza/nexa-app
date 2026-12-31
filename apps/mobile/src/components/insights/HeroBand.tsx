import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../contexts/ThemeContext';
import { gradients, radius, spacing } from '../../theme/tokens';

/** Colors for text and controls sitting on the band, the same in both themes. */
export const onBand = {
  text: '#FFFFFF',
  muted: 'rgba(255, 255, 255, 0.82)',
  fill: 'rgba(255, 255, 255, 0.15)',
  highlight: '#D9FF70',
  income: '#C5F77A',
  expense: '#FFC9BC',
};

/** Solid block at the top of a screen, holding its one main number. */
export function HeroBand({ children }: { children: React.ReactNode }) {
  const { isDark } = useTheme();
  return (
    <LinearGradient
      colors={isDark ? gradients.heroDark : gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.band}
    >
      <View pointerEvents="none" style={[styles.shape, styles.ring]} />
      <View pointerEvents="none" style={[styles.shape, styles.dot]} />
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  band: {
    borderRadius: radius.xl + 4,
    padding: spacing.lg,
    gap: spacing.sm,
    overflow: 'hidden',
  },
  shape: {
    position: 'absolute',
    borderRadius: radius.full,
  },
  ring: {
    width: 190,
    height: 190,
    top: -80,
    right: -60,
    borderWidth: 28,
    borderColor: 'rgba(217, 255, 112, 0.16)',
  },
  dot: {
    width: 110,
    height: 110,
    bottom: -55,
    left: -35,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
});
