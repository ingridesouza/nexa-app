import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { radius, spacing } from '../../theme/tokens';

type TabItemProps = {
  label: string;
  iconName: keyof typeof MaterialIcons.glyphMap;
  isFocused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  activeBackground: string;
  activeColor: string;
  inactiveColor: string;
  accessibilityLabel?: string;
};

export function TabItem({
  label,
  iconName,
  isFocused,
  onPress,
  onLongPress,
  activeBackground,
  activeColor,
  inactiveColor,
  accessibilityLabel,
}: TabItemProps) {
  const progress = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: isFocused ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [isFocused, progress]);

  const pillScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });
  const labelTranslate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [4, 0],
  });
  const inactiveOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });
  const inactiveScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.96],
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: isFocused }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.container}
      hitSlop={8}
    >
      <Animated.View
        style={[
          styles.pill,
          {
            backgroundColor: activeBackground,
            opacity: progress,
            transform: [{ scale: pillScale }],
          },
        ]}
      >
        <MaterialIcons name={iconName} size={20} color={activeColor} />
        <Animated.Text
          style={[
            styles.label,
            {
              color: activeColor,
              opacity: progress,
              transform: [{ translateY: labelTranslate }],
            },
          ]}
        >
          {label}
        </Animated.Text>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.iconOnly,
          {
            opacity: inactiveOpacity,
            transform: [{ scale: inactiveScale }],
          },
        ]}
      >
        <MaterialIcons name={iconName} size={22} color={inactiveColor} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  iconOnly: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
