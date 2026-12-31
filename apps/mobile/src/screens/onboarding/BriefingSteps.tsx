import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { OptionCard } from '../../components/OptionCard';
import { useColors } from '../../contexts/ThemeContext';
import { COUNTRIES } from '../../data/countries';
import { LANGUAGES } from '../../data/regions';
import type { BriefingFlow, BriefingStep } from '../../hooks/useBriefingFlow';
import { fontFamily, radius, spacing, withAlpha } from '../../theme/tokens';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import {
  FREQUENCY_OPTIONS,
  GOAL_OPTIONS,
  INCOME_PRESETS,
  INCOME_STEP,
} from './briefingOptions';

type StepProps = { flow: BriefingFlow };

export function GoalStep({ flow }: StepProps) {
  return (
    <View style={styles.list}>
      {GOAL_OPTIONS.map((option) => (
        <OptionCard
          key={option.value}
          label={option.label}
          description={option.description}
          iconName={option.icon}
          multiple
          isSelected={flow.goals.includes(option.value)}
          onPress={() => flow.toggleGoal(option.value)}
        />
      ))}
    </View>
  );
}

export function FrequencyStep({ flow }: StepProps) {
  return (
    <View style={styles.list}>
      {FREQUENCY_OPTIONS.map((option) => (
        <OptionCard
          key={option.value}
          label={option.label}
          description={option.description}
          iconName={option.icon}
          isSelected={flow.frequency === option.value}
          onPress={() => flow.selectFrequency(option.value)}
        />
      ))}
    </View>
  );
}

function Pill({ label, isSelected, onPress }: { label: string; isSelected: boolean; onPress: () => void }) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      style={[
        styles.pill,
        { borderColor: colors.border, backgroundColor: colors.cardBackground },
        isSelected && { borderColor: colors.primary, backgroundColor: colors.primary },
      ]}
    >
      <Text style={[styles.pillText, { color: isSelected ? colors.surface : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

export function IncomeStep({ flow }: StepProps) {
  const colors = useColors();

  const nudge = (delta: number) => {
    flow.setIncome(Math.max(INCOME_STEP, (flow.income ?? 0) + delta));
  };

  const stepper = (icon: 'remove' | 'add', delta: number, label: string) => (
    <Pressable
      onPress={() => nudge(delta)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.stepper, { backgroundColor: withAlpha(colors.primary, 0.1) }]}
    >
      <MaterialIcons name={icon} size={24} color={colors.primary} />
    </Pressable>
  );

  return (
    <View style={styles.block}>
      <View style={styles.amountRow}>
        {stepper('remove', -INCOME_STEP, 'Diminuir valor')}
        <Text
          style={[styles.amount, { color: flow.income === null ? colors.placeholder : colors.primary }]}
          accessibilityLiveRegion="polite"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatCurrencyBRL(flow.income ?? 0)}
        </Text>
        {stepper('add', INCOME_STEP, 'Aumentar valor')}
      </View>
      <View style={styles.pills}>
        {INCOME_PRESETS.map((value) => (
          <Pill
            key={value}
            label={`R$ ${value.toLocaleString('pt-BR')}`}
            isSelected={flow.income === value}
            onPress={() => flow.setIncome(value)}
          />
        ))}
      </View>
    </View>
  );
}

export function SummaryStep({ flow }: StepProps) {
  const colors = useColors();
  const rows: { step: BriefingStep; title: string; value: string | undefined }[] = [
    {
      step: 'goal',
      title: 'Objetivos',
      value: GOAL_OPTIONS.filter((o) => flow.goals.includes(o.value))
        .map((o) => o.label)
        .join(', '),
    },
    {
      step: 'income',
      title: 'Renda aproximada',
      value: flow.income === null ? undefined : formatCurrencyBRL(flow.income),
    },
    {
      step: 'frequency',
      title: 'Acompanhamento',
      value: FREQUENCY_OPTIONS.find((o) => o.value === flow.frequency)?.description,
    },
    {
      step: 'location',
      title: 'Onde você está',
      value: [flow.city.trim(), flow.state, COUNTRIES.find((c) => c.code === flow.countryCode)?.name]
        .filter(Boolean)
        .join(', '),
    },
    { step: 'location', title: 'Idioma', value: LANGUAGES.find((l) => l.code === flow.language)?.name },
  ];

  return (
    <View style={styles.list}>
      {rows.map((row) => (
        <Pressable
          key={row.title}
          onPress={() => flow.goTo(row.step)}
          accessibilityRole="button"
          accessibilityLabel={`Alterar ${row.title}: ${row.value ?? 'não informado'}`}
          style={[styles.row, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}
        >
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, { color: colors.muted }]}>{row.title}</Text>
            <Text style={[styles.rowValue, { color: row.value ? colors.text : colors.placeholder }]}>
              {row.value ?? 'Não informado'}
            </Text>
          </View>
          <MaterialIcons name="edit" size={18} color={colors.muted} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  block: {
    gap: spacing.xl,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  amount: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fontFamily.heading,
    fontSize: 36,
  },
  stepper: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pill: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pillText: {
    fontFamily: fontFamily.bodySemibold,
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  rowTexts: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: fontFamily.body,
    fontSize: 12,
  },
  rowValue: {
    fontFamily: fontFamily.bodySemibold,
    fontSize: 16,
  },
});
