import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchMonthSummary } from '../services/finance';
import { colors, radius, spacing } from '../theme/tokens';

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const summaryQuery = useQuery({
    queryKey: ['summary'],
    queryFn: fetchMonthSummary,
  });

  const summary = summaryQuery.data ?? {
    income_total: '0.00',
    expense_total: '0.00',
    net_total: '0.00',
  };

  return (
    <Screen contentStyle={styles.container}>
      <SectionHeader
        title="Bom te ver por aqui"
        subtitle="Seu mes mais leve com escolhas claras."
      />

      <View style={styles.cards}>
        <Card>
          <Text style={styles.cardLabel}>Entrou</Text>
          <Text style={styles.cardValue}>R$ {summary.income_total}</Text>
        </Card>
        <Card>
          <Text style={styles.cardLabel}>Saiu</Text>
          <Text style={styles.cardValue}>R$ {summary.expense_total}</Text>
        </Card>
        <Card>
          <Text style={styles.cardLabel}>Saldo do mes</Text>
          <Text style={styles.cardValue}>R$ {summary.net_total}</Text>
        </Card>
      </View>

      {summaryQuery.isLoading ? (
        <Text style={styles.helper}>Carregando resumo...</Text>
      ) : null}

      {summaryQuery.isError ? (
        <Text style={styles.error}>Nao foi possivel carregar o resumo.</Text>
      ) : null}

      <View style={styles.actions}>
        <PrimaryButton
          label="Registrar gasto"
          onPress={() => navigation.navigate('CreateTransaction', { kind: 'EXPENSE' })}
        />
        <Pressable
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('CreateTransaction', { kind: 'INCOME' })}
        >
          <Text style={styles.secondaryText}>Registrar entrada</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  cards: {
    gap: spacing.md,
  },
  cardLabel: {
    color: colors.muted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  cardValue: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.text,
  },
  actions: {
    gap: spacing.md,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  secondaryText: {
    color: colors.primary,
    fontWeight: '600',
  },
  helper: {
    color: colors.muted,
  },
  error: {
    color: colors.danger,
  },
});
