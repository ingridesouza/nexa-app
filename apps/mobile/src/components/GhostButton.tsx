import React from 'react';
import { Pressable, StyleProp, StyleSheet, TextStyle, View, ViewStyle } from 'react-native';
import { Text } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { fontFamily, radius, spacing } from '../theme/tokens';

type GhostButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  containerStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  tone?: 'default' | 'muted';
};

/** Outline secondary action, for pairing with PrimaryButton (e.g. Agree / Decline). */
export function GhostButton({
  label,
  onPress,
  disabled,
  accessibilityLabel,
  containerStyle,
  textStyle,
  tone = 'default',
}: GhostButtonProps) {
  const colors = useColors();
  const textColor = tone === 'muted' ? colors.muted : colors.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.button,
        { borderColor: colors.border, backgroundColor: colors.surface },
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
        containerStyle,
      ]}
    >
      <View style={styles.content}>
        <Text style={[styles.text, { color: textColor }, textStyle]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.full,
    borderWidth: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: fontFamily.bodySemibold,
    fontSize: 16,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
});
