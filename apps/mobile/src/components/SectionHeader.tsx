import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../theme/tokens';


type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onPress?: () => void;
};

export function SectionHeader({ title, subtitle, actionLabel, onPress }: SectionHeaderProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.textGroup}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {actionLabel && onPress ? (
        <Pressable onPress={onPress}>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  textGroup: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  },
  subtitle: {
    color: colors.muted,
  },
  action: {
    color: colors.primary,
    fontWeight: '600',
  },
});
