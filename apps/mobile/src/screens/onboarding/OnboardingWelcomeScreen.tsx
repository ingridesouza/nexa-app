import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Aurora } from '../../components/Aurora';
import { BrandMark } from '../../components/BrandMark';
import { Screen } from '../../components/Screen';
import { Text } from '../../components/Text';
import { useColors } from '../../contexts/ThemeContext';
import { contentFrame, spacing, withAlpha } from '../../theme/tokens';

type OnboardingWelcomeScreenProps = {
  onNext?: () => void;
};

export function OnboardingWelcomeScreen({ onNext }: OnboardingWelcomeScreenProps) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const titleSize = width < 360 ? 36 : 44;

  return (
    <Screen
      contentStyle={styles.screen}
      backdrop={<Aurora style={styles.backdrop} fadeTo={colors.backgroundBottom} pattern />}
    >
      <BrandMark size={32} />

      <View style={styles.main}>
        <View style={[styles.badge, { borderColor: withAlpha(colors.text, 0.4) }]}>
          <Feather name="credit-card" size={22} color={colors.text} />
        </View>
        <Text
          accessibilityRole="header"
          style={[
            styles.title,
            { color: colors.text, fontSize: titleSize, lineHeight: titleSize * 1.12 },
          ]}
        >
          Entenda para onde seu dinheiro vai
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Sem julgamentos, no seu tempo.
        </Text>
      </View>

      <Pressable
        onPress={() => onNext?.()}
        accessibilityRole="button"
        accessibilityLabel="Próximo"
        style={({ pressed }) => [styles.next, pressed && styles.pressed]}
      >
        <Text style={[styles.nextText, { color: colors.text }]}>Próximo</Text>
        <View style={[styles.arrow, { backgroundColor: colors.primary }]}>
          <Feather name="arrow-right" size={24} color="#FFFFFF" />
        </View>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...contentFrame,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  backdrop: {
    bottom: '30%',
  },
  main: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    letterSpacing: -1.6,
  },
  subtitle: {
    fontSize: 16,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pressed: {
    opacity: 0.7,
  },
  nextText: {
    fontSize: 18,
    fontWeight: '500',
  },
  arrow: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
