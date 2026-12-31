import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius, spacing } from '../theme/tokens';
import { Text } from './Text';

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  role?: 'tab' | 'button';
};

/** A choice between a few views; the chosen one is filled with ink. */
export function Pills<T extends string>({ options, value, onChange, role = 'button' }: Props<T>) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {options.map((item) => {
        const active = value === item.value;
        return (
          <Pressable
            key={item.value}
            onPress={() => onChange(item.value)}
            accessibilityRole={role}
            accessibilityState={{ selected: active }}
            style={[styles.pill, { backgroundColor: active ? colors.primary : colors.surface }]}
          >
            <Text style={[styles.label, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pill: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
});
