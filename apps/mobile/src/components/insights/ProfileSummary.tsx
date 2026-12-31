import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../Text';

import { useColors } from '../../contexts/ThemeContext';
import { useInsights } from '../../hooks/useInsights';
import type { AppStackParamList } from '../../navigation/AppStack';
import { GOAL_OPTIONS } from '../../screens/onboarding/briefingOptions';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import type { User } from '../../types/user';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { monthName } from '../../utils/month';
import { GhostButton } from '../GhostButton';
import { Panel } from './Panel';

/** What Nexa knows about the person: their goals and the data already brought in. */
export function ProfileSummary({ user }: { user?: User | null }) {
  const colors = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { data } = useInsights();

  const goals = GOAL_OPTIONS.filter((goal) => user?.financial_goals?.includes(goal.value));
  const facts = [
    {
      label: 'Renda por mês',
      value: user?.monthly_income ? formatCurrencyBRL(user.monthly_income) : 'Não informada',
    },
    {
      label: 'Meses com dados',
      value: String(data?.months.length ?? 0),
    },
    {
      label: data?.months.length ? `Gasto em ${monthName(data.month)}` : 'Gasto do mês',
      value: data?.months.length ? formatCurrencyBRL(data.expense_total) : '—',
    },
    {
      label: 'Cidade',
      value: user?.city ? `${user.city}${user.state ? `, ${user.state}` : ''}` : 'Não informada',
    },
  ];

  return (
    <Panel title="Seu retrato no Nexa">
      <View style={styles.grid}>
        {facts.map((fact) => (
          <View
            key={fact.label}
            style={[styles.fact, { backgroundColor: colors.inputBackground }]}
          >
            <Text style={[styles.label, { color: colors.muted }]}>{fact.label}</Text>
            <Text style={[styles.value, { color: colors.text }]}>{fact.value}</Text>
          </View>
        ))}
      </View>
      {goals.length > 0 ? (
        <View style={styles.goals}>
          {goals.map((goal) => (
            <View
              key={goal.value}
              style={[styles.goal, { backgroundColor: withAlpha(colors.accent, 0.12) }]}
            >
              <Text style={[styles.goalText, { color: colors.text }]}>{goal.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <GhostButton label="Ver movimentações" onPress={() => navigation.navigate('Tabs', { screen: 'Movements' })} />
    </Panel>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  fact: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: radius.lg,
    padding: spacing.sm + spacing.xs,
    gap: 2,
  },
  label: {
    fontSize: 12,
  },
  value: {
    fontSize: 16,
    fontWeight: '500',
  },
  goals: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  goal: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  goalText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
