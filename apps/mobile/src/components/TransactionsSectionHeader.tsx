import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { spacing } from '../theme/tokens';

type TransactionsSectionHeaderProps = {
  title: string;
};

export function TransactionsSectionHeader({ title }: TransactionsSectionHeaderProps) {
  const colors = useColors();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.muted }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
  },
});
