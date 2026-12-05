import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius, shadow, spacing } from '../theme/tokens';

type TipCardProps = {
  title: string;
  body: string;
};

export function TipCard({ title, body }: TipCardProps) {
  const colors = useColors();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: `${colors.primary}08`,
          borderColor: `${colors.primary}20`,
        },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: `${colors.primary}15` }]}>
        <MaterialIcons name="tips-and-updates" size={18} color={colors.primary} />
      </View>
      <View style={styles.texts}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.body, { color: colors.muted }]}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    ...shadow.card,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  body: {
    fontSize: 13,
  },
});
