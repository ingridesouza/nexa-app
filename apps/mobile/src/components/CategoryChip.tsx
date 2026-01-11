import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../theme/tokens';

type CategoryChipProps = {
  label: string;
  iconName: keyof typeof MaterialIcons.glyphMap;
  color: string;
  isSelected?: boolean;
  onPress?: () => void;
};

export function CategoryChip({
  label,
  iconName,
  color,
  isSelected = false,
  onPress,
}: CategoryChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.chip,
        isSelected && styles.chipSelected,
        pressed && styles.chipPressed,
      ]}
    >
      <View style={[styles.iconWrapper, { backgroundColor: `${color}22` }]}>
        <MaterialIcons name={iconName} size={14} color={color} />
      </View>
      <Text style={[styles.label, isSelected && styles.labelSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(67, 56, 202, 0.08)',
  },
  chipPressed: {
    transform: [{ scale: 0.98 }],
  },
  iconWrapper: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    maxWidth: 120,
  },
  labelSelected: {
    color: colors.primary,
  },
});
