import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { fontFamily, radius, spacing } from '../theme/tokens';

type SelectFieldProps = {
  label: string;
  value?: string;
  placeholder?: string;
  leading?: React.ReactNode;
  disabled?: boolean;
  onPress: () => void;
};

/** Row that shows the current choice and opens a picker. */
export function SelectField({ label, value, placeholder, leading, disabled, onPress }: SelectFieldProps) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value || placeholder || ''}`}
      style={[
        styles.field,
        { backgroundColor: colors.cardBackground, borderColor: colors.border },
        disabled && styles.disabled,
      ]}
    >
      {leading}
      <View style={styles.texts}>
        <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
        <Text style={[styles.value, { color: value ? colors.text : colors.placeholder }]} numberOfLines={1}>
          {value || placeholder}
        </Text>
      </View>
      <MaterialIcons name="expand-more" size={22} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 60,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  disabled: {
    opacity: 0.5,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontFamily: fontFamily.body,
    fontSize: 12,
  },
  value: {
    fontFamily: fontFamily.bodySemibold,
    fontSize: 16,
  },
});
