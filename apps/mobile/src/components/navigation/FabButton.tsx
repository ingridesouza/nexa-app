import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { gradients } from '../../theme/tokens';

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
          backgroundColor: colors.nilo,
          shadowColor: colors.nilo,
        },
        pressed ? styles.pressed : null,
        style,
      ]}
      hitSlop={10}
    >
      <LinearGradient
        colors={gradients.nilo}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]}
      />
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
