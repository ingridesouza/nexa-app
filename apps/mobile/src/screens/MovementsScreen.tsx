import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GhostButton } from '../components/GhostButton';
import { ListRow } from '../components/insights/ListRow';
import { MonthSwitcher } from '../components/insights/MonthSwitcher';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { useColors } from '../contexts/ThemeContext';
import { useDeleteTransactionMutation } from '../hooks/useDeleteTransactionMutation';
import { useInsights } from '../hooks/useInsights';
import { useTransactionsQuery, type TransactionsFilter } from '../hooks/useTransactionsQuery';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchCategories, setTransactionCategory } from '../services/finance';
import { contentFrame, radius, spacing, withAlpha } from '../theme/tokens';
import type { Transaction } from '../types/finance';
import { categoryColor } from '../utils/categoryColor';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { formatIsoDate } from '../utils/formatDate';
import { STALE_AFTER_IMPORT } from '../utils/staleAfterImport';

const NO_CATEGORY = 'Sem categoria';
const FILTERS: { value: TransactionsFilter; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'INCOME', label: 'Entradas' },
  { value: 'EXPENSE', label: 'Saídas' },
];
const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const titleOf = (item: Transaction) =>
  item.note?.trim() || item.category_name?.trim() || 'Movimentação';

const amountOf = (item: Transaction) =>
  `${item.kind === 'EXPENSE' ? '−' : '+'} ${formatCurrencyBRL(item.amount)}`;

/** Only the date matters; reading it as a moment would move it to the day before. */
const dayLabel = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return `${formatIsoDate(day).slice(0, 5)}, ${WEEKDAYS[new Date(year, month - 1, date).getDay()]}`;
};

function groupByDay(items: Transaction[]) {
  const days = new Map<string, Transaction[]>();
  items.forEach((item) => {
    const day = item.occurred_at.slice(0, 10);
    days.set(day, [...(days.get(day) ?? []), item]);
  });
  return Array.from(days.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([day, data]) => ({
      day,
      data,
      spent: data.reduce((sum, t) => sum + (t.kind === 'EXPENSE' ? Number(t.amount) : 0), 0),
    }));
}

export function MovementsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { params } = useRoute<RouteProp<AppStackParamList, 'Movements'>>();
  const colors = useColors();
  const [chosenMonth, setChosenMonth] = useState(params?.month);
  const [category, setCategory] = useState(params?.category);
  const [filter, setFilter] = useState<TransactionsFilter>('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const insights = useInsights(chosenMonth);
  const month = chosenMonth ?? insights.data?.month;
  const query = useTransactionsQuery(month ?? '', filter);
  const remove = useDeleteTransactionMutation();
  const [applyToSimilar, setApplyToSimilar] = useState(true);
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: ['categories', selected?.kind],
    queryFn: () => fetchCategories(selected?.kind),
    enabled: !!selected,
  });
  const changeCategory = useMutation({
    mutationFn: ({ id, categoryId }: { id: string; categoryId: string }) =>
      setTransactionCategory(id, categoryId, applyToSimilar),
    onSuccess: async () => {
      await Promise.all(
        STALE_AFTER_IMPORT.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
      close();
    },
  });

  const wanted = normalize(search.trim());
  const filtered = query.data.filter(
    (item) =>
      (!category || (item.category_name || NO_CATEGORY) === category) &&
      (!wanted ||
        normalize(`${titleOf(item)} ${item.category_name ?? ''} ${item.amount}`).includes(wanted)),
  );
  const total = filtered.reduce(
    (sum, item) => sum + (item.kind === 'INCOME' ? 1 : -1) * Number(item.amount),
    0,
  );

  const close = () => {
    setSelected(null);
    setConfirmDelete(false);
    remove.reset();
    changeCategory.reset();
  };

  const deleteSelected = async () => {
    if (!selected) {
      return;
    }
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    try {
      await remove.mutateAsync(selected.id);
      close();
    } catch {
      setConfirmDelete(false);
    }
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={[styles.back, { backgroundColor: colors.surface }]}
        >
          <MaterialIcons name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          Movimentações
        </Text>
        <View style={styles.back} />
      </View>

      {month ? (
        <MonthSwitcher
          month={month}
          months={insights.data?.months ?? []}
          onChange={setChosenMonth}
          color={colors.text}
        />
      ) : null}

      <View
        style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <MaterialIcons name="search" size={20} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar nome, categoria ou valor"
          placeholderTextColor={colors.placeholder}
          accessibilityLabel="Buscar movimentações"
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      <View style={styles.filters}>
        {FILTERS.map((item) => {
          const active = filter === item.value;
          return (
            <Pressable
              key={item.value}
              onPress={() => setFilter(item.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.filter, { backgroundColor: active ? colors.primary : colors.surface }]}
            >
              <Text style={[styles.filterText, { color: active ? colors.surface : colors.text }]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {category ? (
        <Pressable
          onPress={() => setCategory(undefined)}
          accessibilityRole="button"
          accessibilityLabel={`Tirar o filtro ${category}`}
          style={[styles.chip, { backgroundColor: withAlpha(categoryColor(category), 0.24) }]}
        >
          <Text style={[styles.filterText, { color: colors.text }]}>{category}</Text>
          <MaterialIcons name="close" size={16} color={colors.text} />
        </Pressable>
      ) : null}

      {filtered.length > 0 ? (
        <Text style={[styles.count, { color: colors.muted }]}>
          {filtered.length} {filtered.length > 1 ? 'movimentações' : 'movimentação'} · saldo{' '}
          {total < 0 ? '−' : '+'} {formatCurrencyBRL(Math.abs(total))}
        </Text>
      ) : null}
    </View>
  );

  const empty =
    query.isLoading || insights.isLoading ? (
      <ActivityIndicator color={colors.primary} />
    ) : query.isError ? (
      <PrimaryButton label="Tentar carregar de novo" onPress={query.refetch} />
    ) : (
      <Text style={[styles.empty, { color: colors.muted }]}>
        {wanted || category || filter !== 'ALL'
          ? 'Nada encontrado com esses filtros.'
          : 'Nenhuma movimentação neste mês.'}
      </Text>
    );

  return (
    <Screen contentStyle={styles.screen}>
      <SectionList
        sections={groupByDay(filtered)}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={query.isFetching}
            onRefresh={query.refetch}
            tintColor={colors.primary}
          />
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.dayRow}>
            <Text style={[styles.day, { color: colors.muted }]}>{dayLabel(section.day)}</Text>
            {section.spent > 0 ? (
              <Text style={[styles.day, { color: colors.muted }]}>
                saiu {formatCurrencyBRL(section.spent)}
              </Text>
            ) : null}
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setSelected(item)}
            accessibilityRole="button"
            style={[styles.item, { backgroundColor: colors.surface }]}
          >
            <ListRow
              title={titleOf(item)}
              detail={item.category_name || NO_CATEGORY}
              value={amountOf(item)}
              valueColor={item.kind === 'INCOME' ? colors.income : colors.text}
              color={categoryColor(item.category_name)}
            />
          </Pressable>
        )}
      />

      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={close}>
        <Pressable style={[styles.overlay, { backgroundColor: colors.overlay }]} onPress={close}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]}>
            {selected ? (
              <>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>{titleOf(selected)}</Text>
                <Text
                  style={[
                    styles.sheetAmount,
                    { color: selected.kind === 'INCOME' ? colors.income : colors.text },
                  ]}
                >
                  {amountOf(selected)}
                </Text>
                <Text style={{ color: colors.muted }}>{formatIsoDate(selected.occurred_at)}</Text>
                <Text style={[styles.pickTitle, { color: colors.text }]}>Categoria</Text>
                <ScrollView style={styles.pickList} contentContainerStyle={styles.pick}>
                  {(categories.data ?? []).map((item) => {
                    const active = item.id === selected.category;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() =>
                          changeCategory.mutate({ id: selected.id, categoryId: item.id })
                        }
                        disabled={changeCategory.isPending}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[
                          styles.option,
                          {
                            backgroundColor: withAlpha(categoryColor(item.name), 0.22),
                            borderColor: active ? colors.primary : 'transparent',
                          },
                        ]}
                      >
                        <Text style={[styles.filterText, { color: colors.text }]}>{item.name}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <View style={styles.similar}>
                  <Text style={[styles.similarText, { color: colors.textSecondary }]}>
                    Usar também nas outras deste lugar
                  </Text>
                  <Switch
                    value={applyToSimilar}
                    onValueChange={setApplyToSimilar}
                    accessibilityLabel="Usar também nas outras deste lugar"
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </View>
                {changeCategory.isError ? (
                  <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                    Não foi possível mudar a categoria. Tente de novo.
                  </Text>
                ) : null}
                {remove.isError ? (
                  <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                    Não foi possível excluir. Tente de novo.
                  </Text>
                ) : null}
                <GhostButton
                  label={confirmDelete ? 'Toque de novo para excluir' : 'Excluir'}
                  onPress={deleteSelected}
                  disabled={remove.isPending}
                />
                <GhostButton label="Fechar" tone="muted" onPress={close} />
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...contentFrame,
    paddingBottom: 0,
  },
  list: {
    paddingBottom: spacing.xl,
  },
  header: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  filters: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  filter: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  chip: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    minHeight: 36,
  },
  count: {
    fontSize: 13,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  day: {
    fontSize: 12,
    fontWeight: '600',
  },
  item: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.xs,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  sheet: {
    ...contentFrame,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  pickTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  pickList: {
    maxHeight: 150,
  },
  pick: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    borderRadius: radius.full,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    minHeight: 40,
    justifyContent: 'center',
  },
  similar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  similarText: {
    flex: 1,
    fontSize: 13,
  },
  sheetAmount: {
    fontSize: 28,
    fontWeight: '800',
  },
});
