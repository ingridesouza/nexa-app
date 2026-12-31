import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import { Text } from '../Text';

export type Shortcut = {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
};

/** The few things done most, as round buttons with a fine line drawing. */
export function Shortcuts({ items }: { items: Shortcut[] }) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <Pressable
          key={item.label}
          onPress={item.onPress}
          accessibilityRole="button"
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <View style={[styles.circle, { backgroundColor: colors.borderLight }]}>
            <Feather name={item.icon} size={20} color={colors.text} />
          </View>
          <Text numberOfLines={2} style={[styles.label, { color: colors.textSecondary }]}>
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
  },
  pressed: {
    transform: [{ scale: 0.95 }],
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    lineHeight: 15,
    textAlign: 'center',
  },
});
