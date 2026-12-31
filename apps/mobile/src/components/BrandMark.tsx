import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { fontFamily } from '../theme/tokens';

type BrandMarkProps = {
  size?: number;
};

/** Small persistent brand lockup shown at the top of onboarding/auth screens. */
export function BrandMark({ size = 24 }: BrandMarkProps) {
  const colors = useColors();

  return (
    <View style={styles.row} accessible accessibilityLabel="Nexa">
      <View style={[styles.dot, { backgroundColor: colors.primary }]} />
      <Text style={[styles.text, { color: colors.text, fontSize: size }]}>Nexa.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  text: {
    fontFamily: fontFamily.brand,
  },
});
