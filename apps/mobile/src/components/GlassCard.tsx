import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { radius, shadow, spacing } from '../theme/tokens';

type GlassCardProps = {
  children: React.ReactNode;
  style?: ViewStyle;
};

export function GlassCard({ children, style }: GlassCardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    padding: spacing.lg,
    ...shadow.card,
  },
});
