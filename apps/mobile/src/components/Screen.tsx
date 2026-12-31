import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControlProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useColors } from '../contexts/ThemeContext';
import { spacing } from '../theme/tokens';

type ScreenProps = {
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  gradientColors?: readonly [string, string, ...string[]];
  gradientLocations?: readonly [number, number, ...number[]];
  gradientStart?: { x: number; y: number };
  gradientEnd?: { x: number; y: number };
  keyboardAvoiding?: boolean;
  keyboardVerticalOffset?: number;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  stickyHeaderIndices?: number[];
  /** Drawn behind everything, up to the very edges of the screen. */
  backdrop?: React.ReactNode;
};

export function Screen({
  children,
  scroll = false,
  contentStyle,
  gradientColors,
  gradientLocations,
  gradientStart,
  gradientEnd,
  keyboardAvoiding = false,
  keyboardVerticalOffset = 0,
  refreshControl,
  stickyHeaderIndices,
  backdrop,
}: ScreenProps) {
  const colors = useColors();
  const colorsToRender = gradientColors ?? ([colors.backgroundTop, colors.backgroundBottom] as const);
  const keyboardBehavior = Platform.OS === 'ios' ? 'padding' : 'height';
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.contentScroll, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={refreshControl}
      stickyHeaderIndices={stickyHeaderIndices}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.contentView, contentStyle]}>{children}</View>
  );
  return (
    <LinearGradient
      colors={colorsToRender}
      locations={gradientLocations}
      start={gradientStart}
      end={gradientEnd}
      style={styles.gradient}
    >
      {backdrop}
      <SafeAreaView style={styles.safeArea}>
        {keyboardAvoiding ? (
          <KeyboardAvoidingView
            style={styles.keyboardAvoiding}
            behavior={keyboardBehavior}
            keyboardVerticalOffset={keyboardVerticalOffset}
          >
            {content}
          </KeyboardAvoidingView>
        ) : (
          content
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  contentScroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  contentView: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  keyboardAvoiding: {
    flex: 1,
  },
});
