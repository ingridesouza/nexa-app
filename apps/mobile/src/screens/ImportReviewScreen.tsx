import { RouteProp, useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useColors } from '../contexts/ThemeContext';
import { fetchImportTransactions } from '../services/imports';
import { spacing } from '../theme/tokens';
import type { AppStackParamList } from '../navigation/AppStack';

const NATURE_LABEL: Record<string, string> = {
  NORMAL: '',
  TRANSFER: 'Transferencia',
  BILL_PAYMENT: 'Pagamento de fatura',
};

export function ImportReviewScreen() {
  const colors = useColors();
  const route = useRoute<RouteProp<AppStackParamList, 'ImportReview'>>();
  const { importId } = route.params;

  const transactionsQuery = useQuery({
    queryKey: ['import-transactions', importId],
    queryFn: () => fetchImportTransactions(importId),
  });

  const transactions = transactionsQuery.data ?? [];

  return (
    <Screen scroll contentStyle={styles.container}>
      <SectionHeader
        title="Movimentacoes importadas"
        subtitle="Confira o que foi trazido do seu extrato."
      />

      {transactions.map((transaction) => (
        <Card key={transaction.id} style={styles.row}>
          <Text style={[styles.description, { color: colors.text }]}>
            {transaction.original_description || 'Sem descricao'}
          </Text>
          <Text style={{ color: colors.muted }}>
            {new Date(transaction.occurred_at).toLocaleDateString('pt-BR')}
            {NATURE_LABEL[transaction.nature]
              ? ` - ${NATURE_LABEL[transaction.nature]}`
              : ''}
          </Text>
          <Text
            style={{
              color: transaction.kind === 'INCOME' ? colors.success : colors.danger,
              fontWeight: '600',
            }}
          >
            {transaction.kind === 'INCOME' ? '+' : '-'} R$ {transaction.amount}
          </Text>
        </Card>
      ))}

      {!transactionsQuery.isLoading && transactions.length === 0 ? (
        <Text style={{ color: colors.muted }}>
          Nenhuma movimentacao nova nesta importacao.
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  row: {
    gap: spacing.xs,
  },
  description: {
    fontWeight: '600',
  },
});
