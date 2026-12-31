import { Feather, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { gradients, radius, shadow, spacing } from '../../theme/tokens';
import { Text } from '../Text';

type Props = {
  text: string;
  onPress: () => void;
};

/** Something Nilo noticed; tapping it takes the question to the conversation. */
export function NiloCard({ text, onPress }: Props) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Abre a conversa com o Nilo"
      style={({ pressed }) => [
        styles.card,
        shadow.card,
        { backgroundColor: colors.surface },
        pressed && styles.pressed,
      ]}
    >
      <LinearGradient
        colors={gradients.nilo}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.avatar}
      >
        <MaterialIcons name="auto-awesome" size={18} color="#FFFFFF" />
      </LinearGradient>
      <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
      <Feather name="arrow-up-right" size={18} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg + 2,
  },
  pressed: {
    opacity: 0.8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
