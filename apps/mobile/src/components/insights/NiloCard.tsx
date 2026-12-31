import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { gradients, radius, spacing } from '../../theme/tokens';

type Props = {
  text: string;
  onPress: () => void;
};

/** Something Nilo noticed; tapping it takes the question to the conversation. */
export function NiloCard({ text, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Abre a conversa com o Nilo"
      style={({ pressed }) => pressed && styles.pressed}
    >
      <LinearGradient
        colors={gradients.nilo}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.avatar}>
          <MaterialIcons name="auto-awesome" size={18} color="#FFFFFF" />
        </View>
        <Text style={styles.text}>{text}</Text>
        <MaterialIcons name="chevron-right" size={22} color="#FFFFFF" />
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg + 4,
  },
  pressed: {
    opacity: 0.85,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  text: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
});
