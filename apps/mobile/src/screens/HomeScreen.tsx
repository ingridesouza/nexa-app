import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AppStackParamList } from '../navigation/AppStack';
import { fetchMonthSummary } from '../services/finance';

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
    <View style={styles.container}>
      <Text style={styles.title}>Inicio</Text>

      <View style={styles.cards}>
        <View style={[styles.card, styles.cardIncome]}>
          <Text style={styles.cardLabel}>Entrou</Text>
          <Text style={styles.cardValue}>R$ {summary.income_total}</Text>
        </View>
        <View style={[styles.card, styles.cardExpense]}>
          <Text style={styles.cardLabel}>Saiu</Text>
          <Text style={styles.cardValue}>R$ {summary.expense_total}</Text>
        </View>
        <View style={[styles.card, styles.cardNet]}>
          <Text style={styles.cardLabel}>Saldo do mes</Text>
          <Text style={styles.cardValue}>R$ {summary.net_total}</Text>
        </View>
      </View>

      {summaryQuery.isLoading ? (
        <Text style={styles.helper}>Carregando resumo...</Text>
      ) : null}

      {summaryQuery.isError ? (
        <Text style={styles.error}>Nao foi possivel carregar o resumo.</Text>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          style={[styles.actionButton, styles.actionExpense]}
          onPress={() => navigation.navigate('CreateTransaction', { kind: 'EXPENSE' })}
        >
          <Text style={styles.actionText}>Registrar gasto</Text>
        </Pressable>
        <Pressable
          style={[styles.actionButton, styles.actionIncome]}
          onPress={() => navigation.navigate('CreateTransaction', { kind: 'INCOME' })}
        >
          <Text style={styles.actionText}>Registrar entrada</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 16,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  cards: {
    gap: 12,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  cardIncome: {
    backgroundColor: '#ecfdf3',
    borderColor: '#86efac',
  },
  cardExpense: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  cardNet: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
  },
  cardLabel: {
    color: '#475569',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  cardValue: {
    fontSize: 20,
    fontWeight: '600',
  },
  actions: {
    gap: 12,
  },
  actionButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionExpense: {
    backgroundColor: '#dc2626',
  },
  actionIncome: {
    backgroundColor: '#16a34a',
  },
  actionText: {
    color: '#fff',
    fontWeight: '600',
  },
  helper: {
    color: '#64748b',
  },
  error: {
    color: '#b91c1c',
  },
});
