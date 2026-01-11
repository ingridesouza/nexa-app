import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../theme/tokens';

type TransactionsSectionHeaderProps = {
  title: string;
};

export function TransactionsSectionHeader({ title }: TransactionsSectionHeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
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
    color: colors.muted,
  },
});
