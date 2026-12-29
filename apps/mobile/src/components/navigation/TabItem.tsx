import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { radius } from '../../theme/tokens';

type TabItemProps = {
  iconName: keyof typeof MaterialIcons.glyphMap;
  isFocused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  activeBackground: string;
  activeColor: string;
  inactiveColor: string;
  accessibilityLabel: string;
};

export function TabItem({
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
      accessibilityLabel={accessibilityLabel}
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
        <MaterialIcons name={iconName} size={22} color={activeColor} />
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
    width: 48,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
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
