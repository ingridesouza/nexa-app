import { MaterialIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BrandMark } from '../../components/BrandMark';
import { CategoryChip } from '../../components/CategoryChip';
import { DismissKeyboardView } from '../../components/DismissKeyboardView';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { useColors } from '../../contexts/ThemeContext';
import { useUpdateMeMutation } from '../../hooks/useMe';
import { fontFamily, spacing } from '../../theme/tokens';
import type { FinancialGoal, ReminderFrequency } from '../../types/user';
import { formatCurrencyBRLFromCents, parseDigitsToCents } from '../../utils/formatCurrencyBRL';

type BriefingScreenProps = { onFinish: () => void };

const GOAL_OPTIONS: { value: FinancialGoal; label: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { value: 'save', label: 'Guardar dinheiro', icon: 'savings' },
  { value: 'debt', label: 'Sair das dívidas', icon: 'money-off' },
  { value: 'organize', label: 'Organizar os gastos', icon: 'list-alt' },
  { value: 'invest', label: 'Começar a investir', icon: 'trending-up' },
  { value: 'other', label: 'Outro', icon: 'more-horiz' },
];

const FREQUENCY_OPTIONS: { value: ReminderFrequency; label: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { value: 'daily', label: 'Todo dia', icon: 'notifications-active' },
  { value: 'weekly', label: 'Toda semana', icon: 'view-week' },
  { value: 'monthly', label: 'Só o resumo do mês', icon: 'calendar-today' },
];

export function BriefingScreen({ onFinish }: BriefingScreenProps) {
  const colors = useColors();
  const updateMutation = useUpdateMeMutation();
  const [incomeCents, setIncomeCents] = useState(0);
  const [goal, setGoal] = useState<FinancialGoal | null>(null);
  const [frequency, setFrequency] = useState<ReminderFrequency | null>(null);
  const [city, setCity] = useState('');
  const [error, setError] = useState('');

  const formattedIncome = formatCurrencyBRLFromCents(incomeCents);

  const handleContinue = () => {
    if (!goal) {
      setError('Escolha o que mais faz sentido pra você agora.');
      return;
    }
    setError('');

    updateMutation.mutate(
      {
        monthly_income: incomeCents > 0 ? (incomeCents / 100).toFixed(2) : undefined,
        financial_goal: goal,
        reminder_frequency: frequency ?? undefined,
        city: city.trim() || undefined,
        complete_briefing: true,
      },
      {
        onSuccess: () => onFinish(),
        onError: () => setError('Não consegui salvar agora. Tente de novo.'),
      },
    );
  };

  return (
    <Screen scroll keyboardAvoiding contentStyle={styles.screen}>
      <DismissKeyboardView>
        <View style={styles.content}>
          <BrandMark />

          <View style={styles.intro}>
            <Text style={[styles.title, { color: colors.text }]}>Vamos te conhecer melhor.</Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>
              Essas respostas ajudam a personalizar o que você vê no dia a dia. Pode pular o que preferir não
              responder agora.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.muted }]}>Renda mensal (opcional)</Text>
            <TextInput
              style={[styles.incomeInput, { color: colors.primary, borderColor: colors.border }]}
              keyboardType="number-pad"
              value={formattedIncome}
              onChangeText={(text) => setIncomeCents(parseDigitsToCents(text))}
              accessibilityLabel="Renda mensal"
            />
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.muted }]}>Qual seu principal objetivo agora?</Text>
            <View style={styles.chips}>
              {GOAL_OPTIONS.map((option) => (
                <CategoryChip
                  key={option.value}
                  label={option.label}
                  iconName={option.icon}
                  color={colors.primary}
                  isSelected={goal === option.value}
                  onPress={() => setGoal(option.value)}
                />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.muted }]}>Com que frequência quer ser lembrado?</Text>
            <View style={styles.chips}>
              {FREQUENCY_OPTIONS.map((option) => (
                <CategoryChip
                  key={option.value}
                  label={option.label}
                  iconName={option.icon}
                  color={colors.primary}
                  isSelected={frequency === option.value}
                  onPress={() => setFrequency(option.value)}
                />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.muted }]}>Em que cidade você mora? (opcional)</Text>
            <TextInput
              style={[styles.cityInput, { color: colors.text, borderColor: colors.border }]}
              placeholder="Sua cidade"
              placeholderTextColor={colors.muted}
              value={city}
              onChangeText={setCity}
              accessibilityLabel="Cidade"
            />
          </View>

          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

          <View style={styles.footer}>
            <PrimaryButton
              label={updateMutation.isPending ? 'Salvando...' : 'Continuar'}
              onPress={handleContinue}
              disabled={updateMutation.isPending}
              accessibilityLabel="Continuar"
              buttonStyle={styles.button}
            />
          </View>
        </View>
      </DismissKeyboardView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  content: {
    gap: spacing.xl,
  },
  intro: {
    gap: spacing.xs,
  },
  title: {
    fontFamily: fontFamily.heading,
    fontSize: 24,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    lineHeight: 20,
  },
  section: {
    gap: spacing.sm,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  incomeInput: {
    fontSize: 28,
    fontWeight: '700',
    paddingVertical: spacing.sm,
    borderBottomWidth: 2,
  },
  cityInput: {
    fontSize: 16,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  error: {
    fontSize: 13,
  },
  footer: {
    paddingTop: spacing.sm,
  },
  button: {
    height: 56,
  },
});
