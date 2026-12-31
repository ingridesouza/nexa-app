import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { fontFamily, spacing } from '../theme/tokens';

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  /** For screens opened on top of the tabs. */
  onBack?: () => void;
};

/** Page title shown at the top of every screen, since the tab bar is icon-only. */
export function PageHeader({ title, subtitle, action, onBack }: PageHeaderProps) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={[styles.back, { backgroundColor: colors.surface }]}
        >
          <MaterialIcons name="chevron-left" size={24} color={colors.text} />
        </Pressable>
      ) : null}
      <View style={styles.texts}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 44,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: 30,
    fontFamily: fontFamily.heading,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
  },
});
