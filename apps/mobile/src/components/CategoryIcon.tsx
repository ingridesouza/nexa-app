import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { withAlpha } from '../theme/tokens';
import { categoryVisual, nameColor } from '../utils/categoryColor';

type Props = {
  category: string | null | undefined;
  /** Without a category, the first letter of this tells who it was. */
  name?: string;
  size?: number;
  solid?: boolean;
};

export function CategoryIcon({ category, name, size = 44, solid }: Props) {
  const known = !!category && category.toLowerCase() !== 'sem categoria';
  const visual = categoryVisual(category);
  const color = !known && name ? nameColor(name) : visual.color;
  const ink = solid ? '#FFFFFF' : color;

  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: size * 0.34,
          backgroundColor: solid ? color : withAlpha(color, 0.16),
        },
      ]}
      importantForAccessibility="no-hide-descendants"
    >
      {!known && name ? (
        <Text style={[styles.letter, { color: ink, fontSize: size * 0.42 }]}>
          {name.trim().charAt(0).toUpperCase() || '?'}
        </Text>
      ) : (
        <MaterialIcons name={visual.icon} size={Math.round(size * 0.52)} color={ink} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontWeight: '800',
  },
});
