import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, shadow, spacing } from '../../theme/tokens';

export type Shortcut = {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  color: string;
  onPress: () => void;
};

export function Shortcuts({ items }: { items: Shortcut[] }) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <Pressable
          key={item.label}
          onPress={item.onPress}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.item,
            { backgroundColor: colors.surface },
            shadow.card,
            pressed && styles.pressed,
          ]}
        >
          <View style={[styles.circle, { backgroundColor: item.color }]}>
            <MaterialIcons name={item.icon} size={22} color="#FFFFFF" />
          </View>
          <Text style={[styles.label, { color: colors.text }]}>{item.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg + 4,
    paddingVertical: spacing.md,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
