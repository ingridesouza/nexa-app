import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';

type OnboardingStep2ScreenProps = {
  onNext?: () => void;
};

export function OnboardingStep2Screen({ onNext }: OnboardingStep2ScreenProps) {
  const colors = useColors();

  return (
    <Screen contentStyle={styles.screen}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Registre sem esforço.</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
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
  },
  subtitle: {
    fontSize: 16,
  },
});
