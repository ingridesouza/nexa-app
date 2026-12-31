import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { fontFamily, radius, spacing, withAlpha } from '../theme/tokens';

type OptionCardProps = {
  label: string;
  description: string;
  iconName: keyof typeof MaterialIcons.glyphMap;
  isSelected: boolean;
  /** Shows a checkbox, so the card reads as "pick as many as you like". */
  multiple?: boolean;
  onPress: () => void;
};

/** Large tap target for one-question-at-a-time flows. */
export function OptionCard({
  label,
  description,
  iconName,
  isSelected,
  multiple = false,
  onPress,
}: OptionCardProps) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={multiple ? 'checkbox' : 'button'}
      accessibilityState={multiple ? { checked: isSelected } : { selected: isSelected }}
      accessibilityLabel={`${label}. ${description}`}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.cardBackground, borderColor: colors.border },
        isSelected && { borderColor: colors.primary, backgroundColor: withAlpha(colors.primary, 0.07) },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.icon,
          { backgroundColor: isSelected ? colors.primary : withAlpha(colors.primary, 0.1) },
        ]}
      >
        <MaterialIcons name={iconName} size={22} color={isSelected ? colors.surface : colors.primary} />
      </View>
      <View style={styles.texts}>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.description, { color: colors.muted }]}>{description}</Text>
      </View>
      {multiple ? (
        <MaterialIcons
          name={isSelected ? 'check-box' : 'check-box-outline-blank'}
          size={22}
          color={isSelected ? colors.primary : colors.placeholder}
        />
      ) : isSelected ? (
        <MaterialIcons name="check-circle" size={22} color={colors.primary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontFamily: fontFamily.bodySemibold,
    fontSize: 16,
  },
  description: {
    fontFamily: fontFamily.body,
    fontSize: 13,
  },
});
