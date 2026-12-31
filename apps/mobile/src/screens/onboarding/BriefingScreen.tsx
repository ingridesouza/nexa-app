import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { BrandMark } from '../../components/BrandMark';
import { DismissKeyboardView } from '../../components/DismissKeyboardView';
import { Aurora } from '../../components/Aurora';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { useAuth } from '../../contexts/AuthContext';
import { useColors } from '../../contexts/ThemeContext';
import { BRIEFING_STEPS, useBriefingFlow, type BriefingFlow } from '../../hooks/useBriefingFlow';
import { fontFamily, spacing } from '../../theme/tokens';
import { INCOME_HINT_BY_GOAL, SUMMARY_BY_GOAL } from './briefingOptions';
import { FrequencyStep, GoalStep, IncomeStep, SummaryStep } from './BriefingSteps';
import { LocationStep } from './LocationStep';

function getCopy(flow: BriefingFlow, firstName: string) {
  const onlyGoal = flow.goals.length === 1 ? flow.goals[0] : null;

  switch (flow.step) {
    case 'goal':
      return {
        title: firstName ? `Oi, ${firstName}! O que você quer conquistar?` : 'O que você quer conquistar?',
        hint: 'Leva menos de um minuto. Pode escolher mais de um.',
      };
    case 'income':
      return {
        title: 'Quanto entra por mês?',
        hint: onlyGoal ? INCOME_HINT_BY_GOAL[onlyGoal] : 'Um valor aproximado já ajuda bastante.',
      };
    case 'frequency':
      return { title: 'Como quer que eu te acompanhe?', hint: 'Você escolhe o ritmo.' };
    case 'location':
      return { title: 'Onde você está?', hint: 'O custo de vida muda de um lugar pra outro.' };
    case 'summary':
      return {
        title: firstName ? `Prontinho, ${firstName}!` : 'Prontinho!',
        hint: onlyGoal
          ? SUMMARY_BY_GOAL[onlyGoal]
          : `Anotei seus ${flow.goals.length} objetivos. O primeiro passo é registrar o que entra e o que sai.`,
      };
  }
}

export function BriefingScreen() {
  const colors = useColors();
  const { user } = useAuth();
  const flow = useBriefingFlow();
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    entrance.setValue(0);
    Animated.timing(entrance, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [flow.step, entrance]);

  const firstName = (user?.nickname || user?.full_name || '').trim().split(' ')[0];
  const copy = getCopy(flow, firstName);
  const skip = {
    goal: undefined,
    income: flow.skipIncome,
    frequency: flow.skipFrequency,
    location: flow.skipLocation,
    summary: undefined,
  }[flow.step];
  const canContinue =
    (flow.step === 'goal' && flow.goals.length > 0) ||
    (flow.step === 'income' && flow.income !== null) ||
    (flow.step === 'location' && (flow.city.trim() !== '' || flow.countryCode !== 'br'));

  return (
    <Screen
      scroll
      keyboardAvoiding
      contentStyle={styles.screen}
      backdrop={<Aurora style={styles.backdrop} fadeTo={colors.backgroundBottom} />}
    >
      <DismissKeyboardView>
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerRow}>
              {flow.stepIndex > 0 ? (
                <Pressable
                  onPress={flow.back}
                  accessibilityRole="button"
                  accessibilityLabel="Voltar"
                  hitSlop={spacing.sm}
                  style={styles.backButton}
                >
                  <MaterialIcons name="arrow-back" size={24} color={colors.text} />
                </Pressable>
              ) : null}
              <BrandMark />
            </View>
            <ProgressBar progress={(flow.stepIndex + 1) / BRIEFING_STEPS.length} />
          </View>

          <Animated.View
            style={[
              styles.body,
              {
                opacity: entrance,
                transform: [{ translateX: entrance.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
              },
            ]}
          >
            <View style={styles.intro}>
              <Text style={[styles.title, { color: colors.text }]}>{copy.title}</Text>
              <Text style={[styles.hint, { color: colors.muted }]}>{copy.hint}</Text>
            </View>

            {flow.step === 'goal' ? <GoalStep flow={flow} /> : null}
            {flow.step === 'income' ? <IncomeStep flow={flow} /> : null}
            {flow.step === 'frequency' ? <FrequencyStep flow={flow} /> : null}
            {flow.step === 'location' ? <LocationStep flow={flow} /> : null}
            {flow.step === 'summary' ? <SummaryStep flow={flow} /> : null}
          </Animated.View>

          <View style={styles.footer}>
            {flow.error ? <Text style={[styles.error, { color: colors.danger }]}>{flow.error}</Text> : null}
            {canContinue ? <PrimaryButton label="Continuar" onPress={flow.advance} /> : null}
            {flow.step === 'summary' ? (
              <PrimaryButton
                label={flow.isSaving ? 'Salvando...' : 'Começar'}
                onPress={flow.submit}
                disabled={flow.isSaving}
              />
            ) : null}
            {skip ? (
              <Pressable onPress={skip} accessibilityRole="button" style={styles.skip}>
                <Text style={[styles.skipText, { color: colors.muted }]}>Prefiro pular</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </DismissKeyboardView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    bottom: '60%',
  },
  screen: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  content: {
    flexGrow: 1,
    gap: spacing.xl,
  },
  header: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 32,
  },
  backButton: {
    paddingRight: spacing.xs,
  },
  body: {
    gap: spacing.xl,
  },
  intro: {
    gap: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.heading,
    fontSize: 28,
    lineHeight: 34,
  },
  hint: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    lineHeight: 22,
  },
  footer: {
    marginTop: 'auto',
    gap: spacing.sm,
  },
  error: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    textAlign: 'center',
  },
  skip: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: fontFamily.bodySemibold,
    fontSize: 14,
  },
});
