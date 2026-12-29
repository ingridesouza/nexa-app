import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { TransactionRowCard } from '../components/TransactionRowCard';
import { TransactionsSearchBar } from '../components/TransactionsSearchBar';
import { TransactionsSectionHeader } from '../components/TransactionsSectionHeader';
import { useColors } from '../contexts/ThemeContext';
import { useDeleteTransactionMutation } from '../hooks/useDeleteTransactionMutation';
import { useTransactionsQuery, type TransactionsFilter } from '../hooks/useTransactionsQuery';
import type { AppStackParamList } from '../navigation/AppStack';
import type { Transaction } from '../types/finance';
import { contentFrame, radius, shadow, spacing, withAlpha } from '../theme/tokens';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { formatDayLabel } from '../utils/formatDayLabel';

const incomeColor = '#14b8a6';
const expenseColor = '#DC2626';

type TransactionListItem = Transaction | { id: string; __loading: true };

type SectionData = {
  title: string;
  data: TransactionListItem[];
  timestamp: number;
};

const normalizeText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const getCurrentMonth = () => {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${today.getFullYear()}-${month}`;
};

const resolveTransactionTitle = (transaction: Transaction) => {
  if (transaction.note?.trim()) {
    return transaction.note.trim();
  }
  if (transaction.category_name?.trim()) {
    return transaction.category_name.trim();
  }
  return 'Movimentação';
};

const resolveCategoryLabel = (transaction: Transaction) =>
  (transaction.category_name || 'Sem categoria').toUpperCase();

const resolveAmountLabel = (transaction: Transaction) => {
  const prefix = transaction.kind === 'EXPENSE' ? '-' : '+';
  return `${prefix} ${formatCurrencyBRL(transaction.amount)}`;
};

const resolveIcon = (transaction: Transaction): keyof typeof MaterialIcons.glyphMap => {
  const label = transaction.category_name?.toLowerCase() ?? '';
  if (label.includes('mercado') || label.includes('super')) {
    return 'shopping-basket';
  }
  if (label.includes('transp') || label.includes('uber') || label.includes('taxi')) {
    return 'directions-car';
  }
  if (label.includes('rest') || label.includes('food') || label.includes('aliment')) {
    return 'restaurant';
  }
  if (label.includes('sal') || transaction.kind === 'INCOME') {
    return 'savings';
  }
  return 'receipt-long';
};

const matchesSearch = (transaction: Transaction, searchValue: string) => {
  const query = searchValue.trim();
  if (!query) {
    return true;
  }
  const normalizedQuery = normalizeText(query);
  const title = normalizeText(resolveTransactionTitle(transaction));
  const category = normalizeText(transaction.category_name ?? '');
  const note = normalizeText(transaction.note ?? '');
  const queryDigits = normalizedQuery.replace(/[^\d]/g, '');
  const amountDigits = String(transaction.amount ?? '').replace(/[^\d]/g, '');

  return (
    title.includes(normalizedQuery) ||
    category.includes(normalizedQuery) ||
    note.includes(normalizedQuery) ||
    (queryDigits.length > 0 && amountDigits.includes(queryDigits))
  );
};

const buildSections = (transactions: Transaction[]): SectionData[] => {
  const map = new Map<string, SectionData>();

  transactions.forEach((transaction) => {
    const date = new Date(transaction.occurred_at);
    if (Number.isNaN(date.getTime())) {
      const key = 'unknown';
      if (!map.has(key)) {
        map.set(key, { title: 'Data indefinida', data: [], timestamp: 0 });
      }
      map.get(key)?.data.push(transaction);
      return;
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const key = `${year}-${month}-${day}`;
    const dayDate = new Date(year, date.getMonth(), date.getDate());

    if (!map.has(key)) {
      map.set(key, {
        title: formatDayLabel(dayDate),
        data: [],
        timestamp: dayDate.getTime(),
      });
    }
    map.get(key)?.data.push(transaction);
  });

  const sections = Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);
  sections.forEach((section) => {
    (section.data as Transaction[]).sort((left, right) => {
      const leftDate = new Date(left.occurred_at).getTime();
      const rightDate = new Date(right.occurred_at).getTime();
      return rightDate - leftDate;
    });
  });

  return sections;
};

const skeletonSections: SectionData[] = [
  {
    title: '',
    timestamp: 0,
    data: Array.from({ length: 5 }).map((_, index) => ({
      id: `skeleton-${index}`,
      __loading: true,
    })),
  },
];

export function MovementsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const colors = useColors();
  const [filter, setFilter] = useState<TransactionsFilter>('ALL');
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [modalMessage, setModalMessage] = useState('');
  const month = getCurrentMonth();

  const transactionsQuery = useTransactionsQuery(month, filter);
  const deleteMutation = useDeleteTransactionMutation();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchValue);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue]);

  const filteredTransactions = useMemo(
    () => transactionsQuery.data.filter((transaction) => matchesSearch(transaction, debouncedSearch)),
    [debouncedSearch, transactionsQuery.data],
  );

  const groupedSections = useMemo(() => buildSections(filteredTransactions), [filteredTransactions]);

  const sections = transactionsQuery.isLoading ? skeletonSections : groupedSections;
  const showError = transactionsQuery.isError;
  const showEmpty = !transactionsQuery.isLoading && !showError && groupedSections.length === 0;
  const isSearching = debouncedSearch.trim().length > 0;

  const handleCloseModal = () => {
    setSelectedTransaction(null);
    setModalMessage('');
  };

  const handleEdit = () => {
    if (!selectedTransaction) {
      return;
    }
    handleCloseModal();
    navigation.navigate('CreateTransaction', { kind: selectedTransaction.kind });
  };

  const handleDelete = async () => {
    if (!selectedTransaction) {
      return;
    }
    setModalMessage('');
    try {
      await deleteMutation.mutateAsync(selectedTransaction.id);
      handleCloseModal();
    } catch {
      setModalMessage('Em breve: a exclusão estará disponível.');
    }
  };

  const listHeader = (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        {navigation.canGoBack() ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            style={[styles.backButton, { backgroundColor: withAlpha(colors.primary, 0.12) }]}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons name="chevron-left" size={22} color={colors.primary} />
          </Pressable>
        ) : (
          <View style={styles.backButtonSpacer} />
        )}
        <Text style={[styles.headerTitle, { color: colors.text }]}>Movimentações</Text>
        <View style={styles.backButtonSpacer} />
      </View>

      <TransactionsSearchBar value={searchValue} onChangeText={setSearchValue} />

      <View style={styles.segmented}>
        {(['ALL', 'INCOME', 'EXPENSE'] as TransactionsFilter[]).map((value) => {
          const isActive = filter === value;
          const label = value === 'ALL' ? 'Todas' : value === 'INCOME' ? 'Entradas' : 'Saídas';
          return (
            <Pressable
              key={value}
              style={[
                styles.segmentButton,
                { backgroundColor: colors.surface, borderColor: colors.border },
                isActive && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => setFilter(value)}
            >
              <Text style={[styles.segmentText, { color: colors.primary }, isActive && styles.segmentTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <>
      <Screen contentStyle={styles.container}>
        <SectionList
          sections={showError ? [] : sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={(
            <RefreshControl
              refreshing={transactionsQuery.isFetching}
              onRefresh={transactionsQuery.refetch}
              tintColor={colors.primary}
            />
          )}
          ListHeaderComponent={listHeader}
          ListFooterComponent={
            showError ? null : (
              <Text style={[styles.footerText, { color: colors.muted }]}>Tudo sob controle, um registro de cada vez.</Text>
            )
          }
          ListEmptyComponent={
            showError ? (
              <View style={[styles.stateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.stateTitle, { color: colors.muted }]}>
                  Não consegui carregar suas movimentações. Tente novamente.
                </Text>
                <PrimaryButton label="Tentar de novo" onPress={transactionsQuery.refetch} />
              </View>
            ) : showEmpty ? (
              <View style={[styles.stateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.stateTitle, { color: colors.muted }]}>
                  {isSearching
                    ? 'Nenhuma movimentação encontrada para sua busca.'
                    : 'Ainda não há movimentações neste mês.'}
                </Text>
                {!isSearching ? (
                  <PrimaryButton
                    label="Registrar agora"
                    onPress={() => navigation.navigate('CreateTransaction')}
                  />
                ) : null}
              </View>
            ) : null
          }
          renderSectionHeader={({ section }) =>
            section.title ? <TransactionsSectionHeader title={section.title} /> : null
          }
          renderItem={({ item }) =>
            '__loading' in item ? (
              <TransactionRowCard
                title=""
                categoryLabel=""
                amountLabel=""
                kind="EXPENSE"
                isLoading
              />
            ) : (
              <TransactionRowCard
                title={resolveTransactionTitle(item)}
                categoryLabel={resolveCategoryLabel(item)}
                amountLabel={resolveAmountLabel(item)}
                kind={item.kind}
                iconName={resolveIcon(item)}
                accentColor={item.kind === 'INCOME' ? incomeColor : expenseColor}
                onPress={() => setSelectedTransaction(item)}
              />
            )
          }
        />
      </Screen>

      <Modal visible={!!selectedTransaction} transparent animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Detalhes da movimentação</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                onPress={handleCloseModal}
              >
                <MaterialIcons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>

            {selectedTransaction ? (
              <View style={styles.modalContent}>
                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.muted }]}>Valor</Text>
                  <Text
                    style={[
                      styles.modalValue,
                      {
                        color:
                          selectedTransaction.kind === 'INCOME' ? incomeColor : expenseColor,
                      },
                    ]}
                  >
                    {resolveAmountLabel(selectedTransaction)}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.muted }]}>Categoria</Text>
                  <Text style={[styles.modalValue, { color: colors.text }]}>
                    {selectedTransaction.category_name || 'Sem categoria'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.muted }]}>Data</Text>
                  <Text style={[styles.modalValue, { color: colors.text }]}>
                    {new Date(selectedTransaction.occurred_at).toLocaleDateString('pt-BR')}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.muted }]}>Observação</Text>
                  <Text style={[styles.modalValue, { color: colors.text }]}>
                    {selectedTransaction.note?.trim() || 'Sem observação'}
                  </Text>
                </View>
              </View>
            ) : null}

            {modalMessage ? <Text style={[styles.modalHint, { color: colors.muted }]}>{modalMessage}</Text> : null}

            <View style={styles.modalActions}>
              <Pressable
                style={[
                  styles.modalActionSecondary,
                  { borderColor: colors.border },
                  deleteMutation.isPending && styles.modalActionDisabled,
                ]}
                onPress={handleDelete}
                disabled={deleteMutation.isPending}
              >
                <Text style={[styles.modalActionSecondaryText, { color: colors.text }]}>
                  {deleteMutation.isPending ? 'Excluindo...' : 'Excluir'}
                </Text>
              </Pressable>
              <Pressable style={[styles.modalActionPrimary, { backgroundColor: colors.primary }]} onPress={handleEdit}>
                <Text style={styles.modalActionPrimaryText}>Editar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonSpacer: {
    width: 36,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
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
    alignItems: 'center',
  },
  segmentText: {
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#fff',
  },
  listContent: {
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  stateCard: {
    marginTop: spacing.lg,
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    ...shadow.card,
  },
  stateTitle: {
    fontSize: 14,
  },
  footerText: {
    marginTop: spacing.lg,
    textAlign: 'center',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  modalCard: {
    ...contentFrame,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadow.card,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalContent: {
    gap: spacing.sm,
  },
  modalRow: {
    gap: spacing.xs,
  },
  modalLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  modalValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  modalHint: {
    fontSize: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  modalActionPrimary: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  modalActionPrimaryText: {
    color: '#fff',
    fontWeight: '600',
  },
  modalActionSecondary: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  modalActionSecondaryText: {
    fontWeight: '600',
  },
  modalActionDisabled: {
    opacity: 0.6,
  },
});
