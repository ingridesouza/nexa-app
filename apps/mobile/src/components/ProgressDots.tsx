import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';

import { colors, spacing } from '../theme/tokens';

type ProgressDotsProps = {
  total: number;
  activeIndex: number;
  style?: ViewStyle;
};

export function ProgressDots({ total, activeIndex, style }: ProgressDotsProps) {
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    scaleAnim.setValue(0.8);
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      tension: 100,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, scaleAnim]);

  return (
    <View style={[styles.container, style]}>
      {Array.from({ length: total }).map((_, index) => {
        const isCompleted = index < activeIndex;
        const isActive = index === activeIndex;
        const isPending = index > activeIndex;

        return (
          <Animated.View
            key={`dot-${index}`}
            style={[
              styles.dot,
              isCompleted && styles.dotCompleted,
              isActive && styles.dotActive,
              isPending && styles.dotPending,
              isActive && { transform: [{ scale: scaleAnim }] },
            ]}
          >
            {isCompleted && (
              <MaterialIcons name="check" size={10} color="#fff" />
            )}
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotPending: {
    backgroundColor: colors.border,
  },
  dotCompleted: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.success,
  },
  dotActive: {
    width: 32,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
});
