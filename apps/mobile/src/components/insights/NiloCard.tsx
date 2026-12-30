import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';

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
        { backgroundColor: withAlpha(colors.accent, 0.1) },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
        <MaterialIcons name="auto-awesome" size={18} color={colors.surface} />
      </View>
      <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
      <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  pressed: {
    opacity: 0.8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
