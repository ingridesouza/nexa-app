import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../theme/tokens';

type CategoryChipProps = {
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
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
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: colors.cardBackground, borderColor: colors.cardBackground },
        isSelected && [styles.chipSelected, { borderColor: colors.primary, backgroundColor: `${colors.primary}12` }],
        pressed && styles.chipPressed,
      ]}
    >
      <View style={[styles.iconWrapper, { backgroundColor: withAlpha(color, 0.12) }]}>
        <Ionicons name={iconName} size={14} color={color} />
      </View>
      <Text
        style={[
          styles.label,
          { color: colors.text },
          isSelected && { color: colors.primary },
        ]}
        numberOfLines={1}
      >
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
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipSelected: {},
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
    fontWeight: '500',
    maxWidth: 120,
  },
});
