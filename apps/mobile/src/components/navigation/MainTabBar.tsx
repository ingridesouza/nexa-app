import { Feather, MaterialIcons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '../../contexts/ThemeContext';
import { gradients, shadow, spacing } from '../../theme/tokens';

type TabConfig = {
  label: string;
  icon: keyof typeof Feather.glyphMap;
};

const TAB_CONFIG: Record<string, TabConfig> = {
  Home: { label: 'Início', icon: 'home' },
  Movements: { label: 'Movimentações', icon: 'list' },
  Assistant: { label: 'Conversar com o Nilo', icon: 'message-circle' },
  Plan: { label: 'Planejar', icon: 'target' },
  Profile: { label: 'Perfil', icon: 'user' },
};

/** Nilo sits in the middle with the brand's color, since it is where the app is used. */
const CENTER_ROUTE = 'Assistant';

/** Lets the message box sit right on top of the keyboard. */
function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') {
      return undefined;
    }
    const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

export function MainTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const keyboardVisible = useKeyboardVisible();

  if (keyboardVisible) {
    return null;
  }

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.backgroundBottom,
          paddingBottom: Math.max(insets.bottom, spacing.md),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const center = route.name === CENTER_ROUTE;
        const config = TAB_CONFIG[route.name];
        const press = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };
        return (
          <Pressable
            key={route.key}
            onPress={press}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={descriptors[route.key].options.tabBarAccessibilityLabel ?? config.label}
            style={({ pressed }) => [
              styles.button,
              shadow.card,
              center && styles.center,
              { backgroundColor: focused ? colors.primary : colors.surface },
              pressed && styles.pressed,
            ]}
          >
            {center ? (
              <>
                <LinearGradient
                  colors={gradients.nilo}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[StyleSheet.absoluteFill, styles.center]}
                />
                <MaterialIcons name="auto-awesome" size={26} color="#FFFFFF" />
              </>
            ) : (
              <Feather name={config.icon} size={21} color={focused ? '#FFFFFF' : colors.text} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  pressed: {
    transform: [{ scale: 0.95 }],
  },
});
