import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { withAlpha } from '../theme/tokens';
import { categoryVisual, nameColor } from '../utils/categoryColor';
import { Text } from './Text';

type Props = {
  category: string | null | undefined;
  /** Without a category, the first letter of this tells who it was. */
  name?: string;
  size?: number;
};

export function CategoryIcon({ category, name, size = 44 }: Props) {
  const known = !!category && category.toLowerCase() !== 'sem categoria';
  const visual = categoryVisual(category);
  const color = !known && name ? nameColor(name) : visual.color;

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: withAlpha(color, 0.12),
        },
      ]}
      importantForAccessibility="no-hide-descendants"
    >
      {!known && name ? (
        <Text style={[styles.letter, { color, fontSize: size * 0.38 }]}>
          {name.trim().charAt(0).toUpperCase() || '?'}
        </Text>
      ) : (
        <Ionicons name={visual.icon} size={Math.round(size * 0.46)} color={color} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontWeight: '600',
  },
});
