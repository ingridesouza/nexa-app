import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { spacing } from '../theme/tokens';
import { GlassCard } from './GlassCard';

type GlassSectionCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  action?: React.ReactNode;
};

export function GlassSectionCard({ title, subtitle, children, style, action }: GlassSectionCardProps) {
  const colors = useColors();

  return (
    <GlassCard style={[styles.card, style]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {action ? <View>{action}</View> : null}
      </View>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text> : null}
      <View style={styles.content}>{children}</View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
  },
  content: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
});
