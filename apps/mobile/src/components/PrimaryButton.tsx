import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius, spacing } from '../theme/tokens';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  containerStyle?: StyleProp<ViewStyle>;
  buttonStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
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
      <LinearGradient
        colors={gradientColors ?? ([colors.primary, colors.primaryLight] as const)}
        style={[styles.button, buttonStyle]}
      >
        <View style={styles.content}>
          <Text style={[styles.text, textStyle]}>{label}</Text>
          {rightIcon ? <View style={styles.icon}>{rightIcon}</View> : null}
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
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
    fontWeight: '600',
    fontSize: 16,
  },
  disabled: {
    opacity: 0.6,
  },
});
