import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { colors, spacing } from '../theme/tokens';

type ProgressDotsProps = {
  total: number;
  activeIndex: number;
  style?: ViewStyle;
};

export function ProgressDots({ total, activeIndex, style }: ProgressDotsProps) {
  return (
    <View style={[styles.container, style]}>
      {Array.from({ length: total }).map((_, index) => (
        <View
          key={`dot-${index}`}
          style={[styles.dot, index === activeIndex && styles.dotActive]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
});
