import { useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { fetchTransactions } from '../services/finance';
import type { Transaction } from '../types/finance';

export function MovementsScreen() {
  const [filter, setFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');

  const queryKey = useMemo(() => ['transactions', filter], [filter]);
  const transactionsQuery = useQuery({
    queryKey,
    queryFn: () => fetchTransactions(filter === 'ALL' ? undefined : filter),
  });

  const transactions = transactionsQuery.data ?? [];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Movimentacoes</Text>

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
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <TransactionItem transaction={item} />}
      />
    </View>
  );
}

function TransactionItem({ transaction }: { transaction: Transaction }) {
  const amount = Number(transaction.amount || 0).toFixed(2);
  const occurredAt = new Date(transaction.occurred_at);
  const dateLabel = Number.isNaN(occurredAt.getTime())
    ? transaction.occurred_at
    : occurredAt.toLocaleDateString('pt-BR');

  return (
    <View style={styles.item}>
      <View>
        <Text style={styles.itemTitle}>{transaction.category_name || 'Sem categoria'}</Text>
        <Text style={styles.itemSubtitle}>{dateLabel}</Text>
      </View>
      <Text style={styles.itemAmount}>
        {transaction.kind === 'EXPENSE' ? '-' : '+'} R$ {amount}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 12,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  segmented: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5f5',
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: '#1e3a8a',
    borderColor: '#1e3a8a',
  },
  segmentText: {
    color: '#1e3a8a',
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#fff',
  },
  list: {
    gap: 12,
    paddingBottom: 40,
  },
  item: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  itemSubtitle: {
    color: '#64748b',
    marginTop: 2,
  },
  itemAmount: {
    fontWeight: '600',
    color: '#0f172a',
  },
  helper: {
    color: '#64748b',
  },
  error: {
    color: '#b91c1c',
  },
  empty: {
    color: '#475569',
  },
});
