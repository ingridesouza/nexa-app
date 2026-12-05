import React from 'react';
import { StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { withAlpha } from '../theme/tokens';

type MeshBackgroundProps = {
  style?: StyleProp<ViewStyle>;
};

export function MeshBackground({ style }: MeshBackgroundProps) {
  const { width } = useWindowDimensions();
  const colors = useColors();

  const topLeftSize = Math.min(width * 0.85, 360);
  const topRightSize = Math.min(width * 0.95, 440);
  const bottomLeftSize = Math.min(width * 0.8, 320);
  const bottomRightSize = Math.min(width * 0.9, 420);

  return (
    <View pointerEvents="none" style={[styles.container, style]}>
      <View
        style={[
          styles.blob,
          {
            top: -140,
            left: -160,
            backgroundColor: withAlpha(colors.accent, 0.16),
            width: topLeftSize,
            height: topLeftSize,
            borderRadius: topLeftSize / 2,
          },
        ]}
      />
      <View
        style={[
          styles.blob,
          {
            top: -180,
            right: -180,
            backgroundColor: withAlpha(colors.primary, 0.18),
            width: topRightSize,
            height: topRightSize,
            borderRadius: topRightSize / 2,
          },
        ]}
      />
      <View
        style={[
          styles.blob,
          {
            bottom: -160,
            left: -120,
            backgroundColor: withAlpha(colors.success, 0.14),
            width: bottomLeftSize,
            height: bottomLeftSize,
            borderRadius: bottomLeftSize / 2,
          },
        ]}
      />
      <View
        style={[
          styles.blob,
          {
            bottom: -200,
            right: -160,
            backgroundColor: withAlpha(colors.accent, 0.12),
            width: bottomRightSize,
            height: bottomRightSize,
            borderRadius: bottomRightSize / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
  },
  blob: {
    position: 'absolute',
    opacity: 0.6,
  },
});
