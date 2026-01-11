import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { GlassCard } from './GlassCard';
import { colors, spacing } from '../theme/tokens';

type GlassSectionCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  style?: ViewStyle;
  action?: React.ReactNode;
};

export function GlassSectionCard({ title, subtitle, children, style, action }: GlassSectionCardProps) {
  return (
    <GlassCard style={[styles.card, style]}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {action ? <View>{action}</View> : null}
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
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
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.muted,
  },
  content: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
});
