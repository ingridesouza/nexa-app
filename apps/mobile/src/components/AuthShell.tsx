import { Feather } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { contentFrame, shadow, spacing } from '../theme/tokens';
import { Aurora } from './Aurora';
import { BrandMark } from './BrandMark';
import { DismissKeyboardView } from './DismissKeyboardView';
import { ProgressBar } from './ProgressBar';
import { Screen } from './Screen';
import { Text } from './Text';

type Props = {
  title: string;
  hint: string;
  onBack?: () => void;
  /** 0 to 1, for flows with steps. */
  progress?: number;
  footer: React.ReactNode;
  children: React.ReactNode;
};

/** Sign in and sign up: the brand color on top, one big question, one action. */
export function AuthShell({ title, hint, onBack, progress, footer, children }: Props) {
  const colors = useColors();
  const enter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, [enter]);

  return (
    <Screen
      scroll
      keyboardAvoiding
      contentStyle={styles.screen}
      backdrop={<Aurora style={styles.backdrop} fadeTo={colors.backgroundBottom} pattern />}
    >
      <DismissKeyboardView>
        <View style={styles.wrapper}>
          <View style={styles.topBar}>
            {onBack ? (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                style={[styles.back, shadow.card, { backgroundColor: colors.surface }]}
              >
                <Feather name="arrow-left" size={20} color={colors.text} />
              </Pressable>
            ) : null}
            <BrandMark size={28} />
          </View>
          {progress === undefined ? null : <ProgressBar progress={progress} />}

          <Animated.View
            style={[
              styles.body,
              {
                opacity: enter,
                transform: [
                  { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
                ],
              },
            ]}
          >
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
              {title}
            </Text>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>{hint}</Text>
            <View style={styles.fields}>{children}</View>
          </Animated.View>

          <View style={styles.footer}>{footer}</View>
        </View>
      </DismissKeyboardView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...contentFrame,
    flexGrow: 1,
  },
  backdrop: {
    bottom: '45%',
  },
  wrapper: {
    flexGrow: 1,
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  back: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -1.2,
  },
  hint: {
    fontSize: 15,
    lineHeight: 22,
  },
  fields: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  footer: {
    gap: spacing.md,
  },
});
