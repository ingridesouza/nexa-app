import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';

import { colors, radius, spacing } from '../theme/tokens';


type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  containerStyle?: ViewStyle;
  buttonStyle?: ViewStyle;
  textStyle?: TextStyle;
  gradientColors?: string[];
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
      <LinearGradient colors={gradientColors ?? [colors.primary, colors.accent]} style={[styles.button, buttonStyle]}>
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
