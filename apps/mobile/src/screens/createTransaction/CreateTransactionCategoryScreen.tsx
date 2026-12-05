import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { CategoryChip } from '../../components/CategoryChip';
import { CategoryGridItem } from '../../components/CategoryGridItem';
import { ProgressDots } from '../../components/ProgressDots';
import { Screen } from '../../components/Screen';
import { SearchInput } from '../../components/SearchInput';
import { useCreateTransactionFlow } from '../../contexts/CreateTransactionFlowContext';
import { useCategoriesQuery } from '../../hooks/useCategoriesQuery';
import { useRecentCategories } from '../../hooks/useRecentCategories';
import type { CreateTransactionFlowParamList } from '../../navigation/CreateTransactionFlow';
import type { Category, Transaction } from '../../types/finance';
import { useColors } from '../../contexts/ThemeContext';
import { radius, shadow, spacing, withAlpha } from '../../theme/tokens';
import { formatCurrencyBRLFromCents } from '../../utils/formatCurrencyBRL';
import { getCategoryColor } from '../../utils/categoryColorMap';
import { getCategoryIcon } from '../../utils/categoryIconMap';
import { normalizeText } from '../../utils/normalizeText';

type CategoryOption = Category | { id: 'none'; name: 'Sem categoria' };

const NONE_CATEGORY: CategoryOption = { id: 'none', name: 'Sem categoria' };

const getCurrentMonth = () => {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${today.getFullYear()}-${month}`;
};

const buildMostUsed = (
  categories: Category[],
  transactions: Transaction[],
  kind: 'INCOME' | 'EXPENSE',
): CategoryOption[] => {
  if (transactions.length === 0) {
    return [];
  }
  const counts = new Map<string, number>();
  transactions.forEach((transaction) => {
    if (transaction.kind !== kind) {
      return;
    }
    const id = transaction.category ?? 'none';
    counts.set(id, (counts.get(id) ?? 0) + 1);
  });

  if (counts.size === 0) {
    return [];
  }

  const categoryMap = new Map(categories.map((category) => [category.id, category]));
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => (id === 'none' ? NONE_CATEGORY : categoryMap.get(id)))
    .filter((item): item is CategoryOption => Boolean(item))
    .slice(0, 6);
};

export function CreateTransactionCategoryScreen() {
  const colors = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<CreateTransactionFlowParamList>>();
  const { state, setCategory } = useCreateTransactionFlow();
  const queryClient = useQueryClient();
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const month = getCurrentMonth();

  const categoriesQuery = useCategoriesQuery(state.kind);
  const recentCategories = useRecentCategories(state.kind);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchValue.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchValue]);

  const categories = useMemo(() => {
    const list = [...categoriesQuery.data];
    list.sort((a, b) => normalizeText(a.name).localeCompare(normalizeText(b.name)));
    return list;
  }, [categoriesQuery.data]);

  const options = useMemo(() => [NONE_CATEGORY, ...categories], [categories]);

  const normalizedQuery = normalizeText(debouncedSearch);
  const filteredOptions = useMemo(() => {
    if (!normalizedQuery) {
      return options;
    }
    return options.filter((option) => normalizeText(option.name).includes(normalizedQuery));
  }, [normalizedQuery, options]);

  const recentOptions = useMemo(() => {
    if (recentCategories.recentIds.length === 0) {
      return [];
    }
    const map = new Map(categories.map((item) => [item.id, item]));
    return recentCategories.recentIds
      .map((id) => (id === 'none' ? NONE_CATEGORY : map.get(id)))
      .filter((item): item is CategoryOption => Boolean(item));
  }, [categories, recentCategories.recentIds]);

  const cachedTransactions = useMemo(() => {
    const fromKind = queryClient.getQueryData<Transaction[]>(['transactions', month, state.kind]);
    if (fromKind) {
      return fromKind;
    }
    return queryClient.getQueryData<Transaction[]>(['transactions', month, 'ALL']) ?? [];
  }, [month, queryClient, state.kind]);

  const mostUsedOptions = useMemo(() => {
    const list = buildMostUsed(categories, cachedTransactions, state.kind);
    const recentIds = new Set(recentOptions.map((item) => item.id));
    return list.filter((item) => !recentIds.has(item.id));
  }, [cachedTransactions, categories, recentOptions, state.kind]);

  const showShortcuts = debouncedSearch.length === 0;
  const isSelected = (option: CategoryOption) =>
    option.id === 'none' ? state.category === null : state.category?.id === option.id;

  const getOptionIcon = (option: CategoryOption) =>
    option.id === 'none' ? 'remove-circle-outline' : getCategoryIcon(option.name);

  const getOptionColor = (option: CategoryOption, index: number) =>
    option.id === 'none' ? colors.muted : getCategoryColor(option.name, index, state.kind);

  const handleSelect = async (option: CategoryOption) => {
    if (option.id === 'none') {
      setCategory(null);
      await recentCategories.addRecent('none');
    } else {
      setCategory(option as Category);
      await recentCategories.addRecent(option.id);
    }
    navigation.navigate('CreateTransactionDetails');
  };

  const isLoading = categoriesQuery.isLoading;
  const isError = categoriesQuery.isError;
  const gridData = isLoading
    ? Array.from({ length: 9 }).map((_, index) => ({ id: `skeleton-${index}`, name: '' }))
    : filteredOptions;

  const emptyState =
    !isLoading && !isError && filteredOptions.length === 0 ? (
      <Text style={[styles.helper, { color: colors.muted }]}>Nenhuma categoria encontrada.</Text>
    ) : null;

  return (
    <Screen
      contentStyle={styles.screen}
      gradientColors={[colors.surface, colors.backgroundTop]}
      gradientStart={{ x: 0.5, y: 0 }}
      gradientEnd={{ x: 0.5, y: 1 }}
    >
      <FlatList
        data={gridData}
        keyExtractor={(item) => item.id}
        numColumns={3}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnWrapper}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={(
          <View style={styles.header}>
            <View style={styles.topBar}>
              <Pressable
                style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => navigation.goBack()}
              >
                <MaterialIcons name="chevron-left" size={24} color={colors.text} />
              </Pressable>
              <Text style={[styles.title, { color: colors.text }]}>Escolha uma categoria</Text>
              <View style={styles.backPlaceholder} />
            </View>
            <Text style={[styles.subtitle, { color: colors.muted }]}>Você pode mudar depois.</Text>

            <ProgressDots total={3} activeIndex={1} style={styles.progress} />

            <View
              style={[
                styles.summary,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Valor</Text>
              <Text style={[styles.summaryValue, { color: colors.primary }]}>{formatCurrencyBRLFromCents(state.amountCents)}</Text>
            </View>

            <SearchInput
              value={searchValue}
              onChangeText={setSearchValue}
              placeholder="Buscar categoria..."
            />

            {isError ? (
              <View
                style={[
                  styles.errorCard,
                  { backgroundColor: colors.surface, borderColor: withAlpha(colors.danger, 0.3) },
                ]}
              >
                <Text style={[styles.errorText, { color: colors.text }]}>
                  Não consegui carregar as categorias. Tente de novo.
                </Text>
                <Pressable
                  style={[styles.retryButton, { borderColor: withAlpha(colors.primary, 0.3) }]}
                  onPress={categoriesQuery.refetch}
                >
                  <Text style={[styles.retryText, { color: colors.primary }]}>Tentar de novo</Text>
                </Pressable>
              </View>
            ) : null}

            {showShortcuts && recentOptions.length > 0 ? (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Recentes</Text>
                <View style={styles.chips}>
                  {recentOptions.map((option, index) => (
                    <CategoryChip
                      key={option.id}
                      label={option.name}
                      iconName={getOptionIcon(option)}
                      color={getOptionColor(option, index)}
                      isSelected={isSelected(option)}
                      onPress={() => handleSelect(option)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {showShortcuts && mostUsedOptions.length > 0 ? (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Mais usadas</Text>
                <View style={styles.chips}>
                  {mostUsedOptions.map((option, index) => (
                    <CategoryChip
                      key={option.id}
                      label={option.name}
                      iconName={getOptionIcon(option)}
                      color={getOptionColor(option, index + 2)}
                      isSelected={isSelected(option)}
                      onPress={() => handleSelect(option)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            <Text style={[styles.sectionTitle, { color: colors.text }]}>Todas</Text>
          </View>
        )}
        ListEmptyComponent={emptyState}
        renderItem={({ item, index }) => {
          const option = item as CategoryOption;
          return (
            <View style={styles.gridItem}>
              <CategoryGridItem
                label={option.name}
                iconName={getOptionIcon(option)}
                color={getOptionColor(option, index)}
                isSelected={isSelected(option)}
                isLoading={isLoading}
                onPress={() => handleSelect(option)}
              />
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    paddingTop: spacing.lg,
  },
  columnWrapper: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  gridItem: {
    flex: 1,
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
  },
  progress: {
    marginTop: spacing.xs,
  },
  summary: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    ...shadow.card,
  },
  summaryLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  helper: {
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  errorCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    ...shadow.card,
  },
  errorText: {
    fontSize: 13,
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  retryText: {
    fontWeight: '600',
  },
});
