import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius, shadow, spacing } from '../theme/tokens';

type CardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, style }: CardProps) {
  const colors = useColors();

  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground }, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl - 4,
    padding: spacing.md + 2,
    ...shadow.card,
  },
});
