import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { colors, spacing } from '../../theme/tokens';

type OnboardingStep3ScreenProps = {
  onFinish: () => void;
};

export function OnboardingStep3Screen({ onFinish }: OnboardingStep3ScreenProps) {
  return (
    <Screen contentStyle={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>Tudo pronto para começar?</Text>
        <Text style={styles.subtitle}>
          Ajuste suas metas e acompanhe o que importa, com clareza e tranquilidade.
        </Text>
      </View>
      <PrimaryButton label="Começar" onPress={onFinish} accessibilityLabel="Começar" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 16,
    color: colors.muted,
  },
});
