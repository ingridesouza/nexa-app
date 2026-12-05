import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';

type OnboardingStep3ScreenProps = {
  onFinish: () => void;
};

export function OnboardingStep3Screen({ onFinish }: OnboardingStep3ScreenProps) {
  const colors = useColors();

  return (
    <Screen contentStyle={styles.screen}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Tudo pronto para começar?</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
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
  },
  subtitle: {
    fontSize: 16,
  },
});
