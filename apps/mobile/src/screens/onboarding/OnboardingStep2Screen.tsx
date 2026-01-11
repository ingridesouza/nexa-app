import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { colors, spacing } from '../../theme/tokens';

type OnboardingStep2ScreenProps = {
  onNext?: () => void;
};

export function OnboardingStep2Screen({ onNext }: OnboardingStep2ScreenProps) {
  return (
    <Screen contentStyle={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>Registre sem esforço.</Text>
        <Text style={styles.subtitle}>
          Entradas e gastos em segundos, com a flexibilidade que o seu ritmo precisa.
        </Text>
      </View>
      <PrimaryButton label="Continuar" onPress={() => onNext?.()} accessibilityLabel="Continuar" />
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
