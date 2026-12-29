import { MaterialIcons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../contexts/ThemeContext';
import { contentFrame, radius, shadow, spacing } from '../../theme/tokens';
import { FabButton } from './FabButton';
import { TabItem } from './TabItem';

type TabConfig = {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
};

const TAB_CONFIG: Record<string, TabConfig> = {
  Home: { label: 'Inicio', icon: 'home' },
  Plan: { label: 'Planejar', icon: 'show-chart' },
  Decision: { label: 'Decisao', icon: 'track-changes' },
  Profile: { label: 'Perfil', icon: 'person-outline' },
};

const BAR_HEIGHT = 74;
const FAB_SIZE = 62;
const FAB_OVERFLOW = 18;

export function MainTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useTheme();
  const [isActionOpen, setIsActionOpen] = useState(false);

  const actions = useMemo(
    () => [
      {
        key: 'expense',
        label: 'Registrar gasto',
        icon: 'remove' as const,
        kind: 'EXPENSE' as const,
        tint: `${colors.danger}20`,
        color: colors.danger,
      },
      {
        key: 'income',
        label: 'Registrar entrada',
        icon: 'add' as const,
        kind: 'INCOME' as const,
        tint: `${colors.success}20`,
        color: colors.success,
      },
    ],
    [colors],
  );

  const theme = useMemo(
    () => ({
      barBackground: isDark ? colors.surface : 'rgba(255, 255, 255, 0.96)',
      barBorder: isDark ? colors.border : 'rgba(148, 163, 184, 0.2)',
      activePill: isDark ? 'rgba(255, 255, 255, 0.08)' : `${colors.primary}15`,
      activeColor: isDark ? '#ffffff' : colors.primary,
      inactiveColor: isDark ? 'rgba(226, 232, 240, 0.7)' : colors.muted,
      sheetBackground: isDark ? colors.surface : '#ffffff',
      sheetText: colors.text,
      sheetSubtle: colors.border,
      overlay: colors.overlay,
    }),
    [isDark, colors],
  );

  const bottomPadding = Math.max(insets.bottom, spacing.md);
  const routes = state.routes;
  const centerIndex = Math.ceil(routes.length / 2);
  const leftRoutes = routes.slice(0, centerIndex);
  const rightRoutes = routes.slice(centerIndex);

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

  const handleImportPress = () => {
    setIsActionOpen(false);
    navigation.getParent()?.navigate({ name: 'Import' } as never);
  };

  const handleActionPress = (kind: 'INCOME' | 'EXPENSE') => {
    setIsActionOpen(false);
    const rootNavigation = navigation.getParent();
    if (rootNavigation) {
      rootNavigation.navigate({ name: 'CreateTransaction', params: { kind } } as never);
    }
  };

  return (
    <View style={[styles.container, { paddingBottom: bottomPadding, height: BAR_HEIGHT + FAB_OVERFLOW + bottomPadding }]}>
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
          {leftRoutes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const config = TAB_CONFIG[route.name] ?? {
              label: options.title ?? route.name,
              icon: 'circle',
            };
            return (
              <TabItem
                key={route.key}
                label={config.label}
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
          <View style={{ width: FAB_SIZE }} />
          {rightRoutes.map((route, index) => {
            const realIndex = index + centerIndex;
            const { options } = descriptors[route.key];
            const isFocused = state.index === realIndex;
            const config = TAB_CONFIG[route.name] ?? {
              label: options.title ?? route.name,
              icon: 'circle',
            };
            return (
              <TabItem
                key={route.key}
                label={config.label}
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
          onPress={() => setIsActionOpen(true)}
          size={FAB_SIZE}
          accessibilityLabel="Registrar movimentacao"
          style={styles.fab}
        />
      </View>

      <Modal visible={isActionOpen} transparent animationType="fade" onRequestClose={() => setIsActionOpen(false)}>
        <Pressable style={[styles.modalOverlay, { backgroundColor: theme.overlay }]} onPress={() => setIsActionOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: theme.sheetBackground }]} onPress={() => null}>
            <Text style={[styles.sheetTitle, { color: theme.sheetText }]}>Adicionar</Text>
            <Pressable
              style={({ pressed }) => [
                styles.sheetItem,
                { borderColor: colors.primary },
                pressed ? styles.sheetItemPressed : null,
              ]}
              onPress={handleImportPress}
              accessibilityRole="button"
              accessibilityLabel="Enviar extrato ou fatura"
            >
              <View style={[styles.sheetIconWrap, { backgroundColor: `${colors.primary}20` }]}>
                <MaterialIcons name="upload-file" size={18} color={theme.activeColor} />
              </View>
              <Text style={[styles.sheetLabel, { color: theme.sheetText }]}>Enviar extrato ou fatura</Text>
            </Pressable>
            {actions.map((action) => (
              <Pressable
                key={action.key}
                style={({ pressed }) => [
                  styles.sheetItem,
                  { borderColor: theme.sheetSubtle },
                  pressed ? styles.sheetItemPressed : null,
                ]}
                onPress={() => handleActionPress(action.kind)}
                accessibilityRole="button"
                accessibilityLabel={action.label}
              >
                <View style={[styles.sheetIconWrap, { backgroundColor: action.tint }]}>
                  <MaterialIcons name={action.icon} size={18} color={action.color} />
                </View>
                <Text style={[styles.sheetLabel, { color: theme.sheetText }]}>{action.label}</Text>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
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
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  sheet: {
    ...contentFrame,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  sheetItemPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  sheetIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
