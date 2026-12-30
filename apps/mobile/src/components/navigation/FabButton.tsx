import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';

type FabButtonProps = {
  onPress: () => void;
  size?: number;
  accessibilityLabel?: string;
  style?: ViewStyle;
  icon?: keyof typeof MaterialIcons.glyphMap;
  selected?: boolean;
};

export function FabButton({
  onPress,
  size = 60,
  accessibilityLabel = 'Registrar',
  style,
  icon = 'add',
  selected,
}: FabButtonProps) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.primary,
          shadowColor: colors.primary,
        },
        pressed ? styles.pressed : null,
        style,
      ]}
      hitSlop={10}
    >
      <MaterialIcons name={icon} size={28} color="#fff" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
});
