import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius } from '../theme/tokens';

type ProgressBarProps = {
  /** 0 to 1. */
  progress: number;
};

/** Thin top progress bar for step-by-step wizard flows (onboarding, register). */
export function ProgressBar({ progress }: ProgressBarProps) {
  const colors = useColors();
  const value = useRef(new Animated.Value(progress)).current;

  useEffect(() => {
    Animated.timing(value, {
      toValue: progress,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, value]);

  return (
    <View
      style={[styles.track, { backgroundColor: colors.border }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: colors.primary,
            width: value.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 4,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
});
