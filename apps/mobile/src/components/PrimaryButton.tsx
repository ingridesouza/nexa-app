import React from 'react';
import { Pressable, StyleProp, StyleSheet, TextStyle, View, ViewStyle } from 'react-native';
import { Text } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { fontFamily, radius, spacing } from '../theme/tokens';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  containerStyle?: StyleProp<ViewStyle>;
  buttonStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  /** Flat fill color. Kept as a tuple for backward compatibility with
   * screens still passing a two-stop gradient - only the first color
   * renders, since buttons are solid now, not gradient. */
  gradientColors?: readonly [string, string, ...string[]];
  pressScale?: number;
  rightIcon?: React.ReactNode;
};

export function PrimaryButton({
  label,
  onPress,
  disabled,
  accessibilityLabel,
  containerStyle,
  buttonStyle,
  textStyle,
  gradientColors,
  pressScale = 1,
  rightIcon,
}: PrimaryButtonProps) {
  const colors = useColors();
  const fillColor = gradientColors?.[0] ?? colors.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        containerStyle,
        disabled && styles.disabled,
        pressed && pressScale !== 1 && !disabled ? { transform: [{ scale: pressScale }] } : null,
      ]}
    >
      <View style={[styles.button, { backgroundColor: fillColor }, buttonStyle]}>
        <View style={styles.content}>
          <Text style={[styles.text, textStyle]}>{label}</Text>
          {rightIcon ? <View style={styles.icon}>{rightIcon}</View> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.full,
    minHeight: 56,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  icon: {
    marginLeft: spacing.xs,
  },
  text: {
    color: '#fff',
    fontFamily: fontFamily.bodySemibold,
    fontSize: 16,
  },
  disabled: {
    opacity: 0.6,
  },
});
