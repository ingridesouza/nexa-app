import React from 'react';
import { StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';

type MeshBackgroundProps = {
  style?: ViewStyle;
};

export function MeshBackground({ style }: MeshBackgroundProps) {
  const { width } = useWindowDimensions();

  const topLeftSize = Math.min(width * 0.85, 360);
  const topRightSize = Math.min(width * 0.95, 440);
  const bottomLeftSize = Math.min(width * 0.8, 320);
  const bottomRightSize = Math.min(width * 0.9, 420);

  return (
    <View pointerEvents="none" style={[styles.container, style]}>
      <View
        style={[
          styles.blob,
          styles.blobTopLeft,
          { width: topLeftSize, height: topLeftSize, borderRadius: topLeftSize / 2 },
        ]}
      />
      <View
        style={[
          styles.blob,
          styles.blobTopRight,
          { width: topRightSize, height: topRightSize, borderRadius: topRightSize / 2 },
        ]}
      />
      <View
        style={[
          styles.blob,
          styles.blobBottomLeft,
          { width: bottomLeftSize, height: bottomLeftSize, borderRadius: bottomLeftSize / 2 },
        ]}
      />
      <View
        style={[
          styles.blob,
          styles.blobBottomRight,
          { width: bottomRightSize, height: bottomRightSize, borderRadius: bottomRightSize / 2 },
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
  blobTopLeft: {
    top: -140,
    left: -160,
    backgroundColor: 'rgba(124, 58, 237, 0.16)',
  },
  blobTopRight: {
    top: -180,
    right: -180,
    backgroundColor: 'rgba(79, 70, 229, 0.18)',
  },
  blobBottomLeft: {
    bottom: -160,
    left: -120,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  blobBottomRight: {
    bottom: -200,
    right: -160,
    backgroundColor: 'rgba(124, 58, 237, 0.12)',
  },
});
