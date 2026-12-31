import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import { Card } from '../Card';
import { Text } from '../Text';

type Props = {
  title: string;
  action?: { label: string; onPress: () => void };
  /** For lists whose rows are cards themselves: the title sits on the page. */
  bare?: boolean;
  children: React.ReactNode;
};

export function Panel({ title, action, bare, children }: Props) {
  const colors = useColors();
  const header = (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {title}
      </Text>
      {action ? (
        <Pressable onPress={action.onPress} accessibilityRole="button" hitSlop={12}>
          <Text style={[styles.action, { color: colors.textSecondary }]}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );

  if (bare) {
    return (
      <View style={styles.bare}>
        {header}
        {children}
      </View>
    );
  }
  return (
    <Card style={styles.card}>
      {header}
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  bare: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '500',
  },
  action: {
    fontSize: 13,
  },
});
