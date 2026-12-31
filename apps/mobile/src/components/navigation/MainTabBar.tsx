import { MaterialIcons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React, { useEffect, useMemo, useState } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../contexts/ThemeContext';
import { shadow, spacing } from '../../theme/tokens';
import { FabButton } from './FabButton';
import { TabItem } from './TabItem';

type TabConfig = {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
};

const TAB_CONFIG: Record<string, TabConfig> = {
  Home: { label: 'Início', icon: 'home' },
  Movements: { label: 'Movimentações', icon: 'receipt-long' },
  Plan: { label: 'Planejar', icon: 'show-chart' },
  Assistant: { label: 'Conversar com o Nilo', icon: 'auto-awesome' },
  Profile: { label: 'Perfil', icon: 'person-outline' },
};

/** Raised in the middle of the bar, since it is where the app is used. */
const CENTER_ROUTE = 'Assistant';

const BAR_HEIGHT = 74;
const FAB_SIZE = 62;
const FAB_OVERFLOW = 18;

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
  const { isDark, colors } = useTheme();
  const keyboardVisible = useKeyboardVisible();

  const theme = useMemo(
    () => ({
      barBackground: isDark ? colors.surface : 'rgba(255, 255, 255, 0.96)',
      barBorder: isDark ? colors.border : 'rgba(148, 163, 184, 0.2)',
      activePill: isDark ? 'rgba(255, 255, 255, 0.08)' : `${colors.primary}15`,
      activeColor: isDark ? '#ffffff' : colors.primary,
      inactiveColor: isDark ? 'rgba(226, 232, 240, 0.7)' : colors.muted,
    }),
    [isDark, colors],
  );

  const bottomPadding = Math.max(insets.bottom, spacing.md);

  const handleNavigate = (routeName: string, routeKey: string, isFocused: boolean) => {
    const event = navigation.emit({
      type: 'tabPress',
      target: routeKey,
      canPreventDefault: true,
    });
    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(routeName);
    }
  };

  if (keyboardVisible) {
    return null;
  }

  const centerIndex = state.routes.findIndex((route) => route.name === CENTER_ROUTE);
  const center = state.routes[centerIndex];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.backgroundBottom,
          paddingBottom: bottomPadding,
          height: BAR_HEIGHT + FAB_OVERFLOW + bottomPadding,
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: theme.barBackground,
            borderColor: theme.barBorder,
          },
          !isDark ? shadow.card : null,
        ]}
      >
        <View style={styles.items}>
          {state.routes.map((route, index) => {
            if (route.name === CENTER_ROUTE) {
              return <View key={route.key} style={{ width: FAB_SIZE }} />;
            }
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const config = TAB_CONFIG[route.name] ?? {
              label: options.title ?? route.name,
              icon: 'circle',
            };
            return (
              <TabItem
                key={route.key}
                iconName={config.icon}
                isFocused={isFocused}
                onPress={() => handleNavigate(route.name, route.key, isFocused)}
                onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
                activeBackground={theme.activePill}
                activeColor={theme.activeColor}
                inactiveColor={theme.inactiveColor}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? config.label}
              />
            );
          })}
        </View>
        <FabButton
          onPress={() => handleNavigate(center.name, center.key, state.index === centerIndex)}
          size={FAB_SIZE}
          icon={TAB_CONFIG[CENTER_ROUTE].icon}
          selected={state.index === centerIndex}
          accessibilityLabel={TAB_CONFIG[CENTER_ROUTE].label}
          style={styles.fab}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'visible',
  },
  items: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  fab: {
    position: 'absolute',
    top: -FAB_OVERFLOW,
    left: '50%',
    transform: [{ translateX: -FAB_SIZE / 2 }],
  },
});
