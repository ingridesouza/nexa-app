import { useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { fetchTransactions } from '../services/finance';
import type { Transaction } from '../types/finance';
import { colors, radius, spacing } from '../theme/tokens';

export function MovementsScreen() {
  const [filter, setFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');

  const queryKey = useMemo(() => ['transactions', filter], [filter]);
  const transactionsQuery = useQuery({
    queryKey,
    queryFn: () => fetchTransactions(filter === 'ALL' ? undefined : filter),
  });

  const transactions = transactionsQuery.data ?? [];

  return (
    <Screen contentStyle={styles.container}>
      <SectionHeader
        title="Movimentacoes"
        subtitle="Tudo que entrou e saiu neste mes."
      />

      <View style={styles.segmented}>
        <Pressable
          style={[styles.segmentButton, filter === 'ALL' && styles.segmentActive]}
          onPress={() => setFilter('ALL')}
        >
          <Text style={[styles.segmentText, filter === 'ALL' && styles.segmentTextActive]}>Todas</Text>
        </Pressable>
        <Pressable
          style={[styles.segmentButton, filter === 'INCOME' && styles.segmentActive]}
          onPress={() => setFilter('INCOME')}
        >
          <Text style={[styles.segmentText, filter === 'INCOME' && styles.segmentTextActive]}>
            Entradas
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentButton, filter === 'EXPENSE' && styles.segmentActive]}
          onPress={() => setFilter('EXPENSE')}
        >
          <Text style={[styles.segmentText, filter === 'EXPENSE' && styles.segmentTextActive]}>
            Saidas
          </Text>
        </Pressable>
      </View>

      {transactionsQuery.isLoading ? (
        <Text style={styles.helper}>Carregando movimentacoes...</Text>
      ) : null}

      {transactionsQuery.isError ? (
        <Text style={styles.error}>Nao foi possivel carregar as movimentacoes.</Text>
      ) : null}

      {!transactionsQuery.isLoading && transactions.length === 0 ? (
        <Text style={styles.empty}>Nenhuma movimentacao neste periodo.</Text>
      ) : null}

      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        style={styles.listView}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <TransactionItem transaction={item} />}
      />
    </Screen>
  );
}

function TransactionItem({ transaction }: { transaction: Transaction }) {
  const amount = Number(transaction.amount || 0).toFixed(2);
  const occurredAt = new Date(transaction.occurred_at);
  const dateLabel = Number.isNaN(occurredAt.getTime())
    ? transaction.occurred_at
    : occurredAt.toLocaleDateString('pt-BR');

  return (
    <Card style={styles.item}>
      <View>
        <Text style={styles.itemTitle}>{transaction.category_name || 'Sem categoria'}</Text>
        <Text style={styles.itemSubtitle}>{dateLabel}</Text>
      </View>
      <Text style={styles.itemAmount}>
        {transaction.kind === 'EXPENSE' ? '-' : '+'} R$ {amount}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  segmented: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  segmentActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    color: colors.primary,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#fff',
  },
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  listView: {
    flex: 1,
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  itemSubtitle: {
    color: colors.muted,
    marginTop: 2,
  },
  itemAmount: {
    fontWeight: '600',
    color: colors.text,
  },
  helper: {
    color: colors.muted,
  },
  error: {
    color: colors.danger,
  },
  empty: {
    color: colors.muted,
  },
});
