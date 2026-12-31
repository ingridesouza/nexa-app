import { MaterialIcons } from '@expo/vector-icons';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { useToast } from '../contexts/ToastContext';
import { Text, TextInput } from '../components/Text';

import { EditMovementSheet } from '../components/EditMovementSheet';
import { CategorizeCard } from '../components/insights/CategorizeCard';
import { ListRow } from '../components/insights/ListRow';
import { PageHeader } from '../components/PageHeader';
import { Pills } from '../components/Pills';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { useColors } from '../contexts/ThemeContext';
import { useInsights } from '../hooks/useInsights';
import { useTransactionsQuery, type TransactionsFilter } from '../hooks/useTransactionsQuery';
import type { AppTabsParamList } from '../navigation/AppTabs';
import { fetchCategories, setTransactionCategory } from '../services/finance';
import { contentFrame, radius, spacing, withAlpha } from '../theme/tokens';
import type { Transaction } from '../types/finance';
import { categoryColor } from '../utils/categoryColor';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { formatIsoDate } from '../utils/formatDate';
import { monthTitle } from '../utils/month';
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

type Row =
  | { type: 'day'; key: string; day: string; spent: number }
  | { type: 'movement'; key: string; item: Transaction };

/** Today as written in the data, in the person's own time zone. */
const today = () => {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};

/** Money moved between one's own accounts is neither income nor spending. */
const sumOf = (items: Transaction[], kind: Transaction['kind']) =>
  items.reduce(
    (sum, t) => sum + (t.kind === kind && t.nature !== 'TRANSFER' ? Number(t.amount) : 0),
    0,
  );

/** A list of one month: a line for each day, then what happened on it. */
function rowsOf(items: Transaction[]): Row[] {
  const days = new Map<string, Transaction[]>();
  items.forEach((item) => {
    const day = item.occurred_at.slice(0, 10);
    days.set(day, [...(days.get(day) ?? []), item]);
  });
  return Array.from(days.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .flatMap(([day, ofDay]): Row[] => [
      { type: 'day', key: day, day, spent: sumOf(ofDay, 'EXPENSE') },
      ...ofDay.map((item): Row => ({ type: 'movement', key: item.id, item })),
    ]);
}

function groupByMonth(items: Transaction[]) {
  const months = new Map<string, Transaction[]>();
  items.forEach((item) => {
    const month = item.occurred_at.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), item]);
  });
  return Array.from(months.entries()).sort(([a], [b]) => b.localeCompare(a));
}

export function MovementsScreen() {
  const { params } = useRoute<RouteProp<AppTabsParamList, 'Movements'>>();
  const colors = useColors();
  const navigation = useNavigation<BottomTabNavigationProp<AppTabsParamList>>();
  // Months the person opened or closed; the others follow the default.
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [asked, setAsked] = useState(params?.month);
  const [category, setCategory] = useState(params?.category);
  const [filter, setFilter] = useState<TransactionsFilter>('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Transaction | null>(null);

  // The tab stays open, so a new request from another screen arrives here.
  useEffect(() => {
    if (params) {
      setAsked(params.month);
      setOpened({});
      setCategory(params.category);
    }
  }, [params]);

  const insights = useInsights();
  // Every month at once: the list is grouped here.
  const query = useTransactionsQuery('all', filter);
  const [applyToSimilar, setApplyToSimilar] = useState(true);
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: ['categories', selected?.kind],
    queryFn: () => fetchCategories(selected?.kind),
    enabled: !!selected,
  });
  const toast = useToast();
  const changeCategory = useMutation({
    mutationFn: ({ id, categoryId }: { id: string; categoryId: string }) =>
      setTransactionCategory(id, categoryId, applyToSimilar),
    onSuccess: async () => {
      await Promise.all(
        STALE_AFTER_IMPORT.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
      close();
      toast('Categoria alterada.');
    },
  });

  const wanted = normalize(search.trim());
  const filtered = query.data.filter(
    (item) =>
      (!category || (item.category_name || NO_CATEGORY) === category) &&
      (!wanted ||
        normalize(`${titleOf(item)} ${item.category_name ?? ''} ${item.amount}`).includes(wanted)),
  );
  const months = groupByMonth(filtered);
  const current = today().slice(0, 7);
  const latestPast = months.find(([month]) => month <= current)?.[0];
  const searching = !!wanted || !!category;
  // Open: what is being looked for, the month asked for, or this month and ahead.
  const isOpen = (month: string) =>
    opened[month] ??
    (searching || (asked ? month === asked : month >= current || month === latestPast));
  const sections = months.map(([month, items]) => ({
    month,
    income: sumOf(items, 'INCOME'),
    expense: sumOf(items, 'EXPENSE'),
    count: items.length,
    open: isOpen(month),
    data: isOpen(month) ? rowsOf(items) : [],
  }));

  const close = () => {
    setSelected(null);
    changeCategory.reset();
  };

  const header = (
    <View style={styles.header}>
      <PageHeader title="Movimentações" />

      <View
        style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.surface }]}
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

      <Pills options={FILTERS} value={filter} onChange={setFilter} />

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

      {!category && !wanted && insights.data && insights.data.to_review.length > 0 ? (
        <CategorizeCard
          startClosed
          places={insights.data.to_review}
          left={insights.data.uncategorized_count}
          onAskNilo={(prompt) => navigation.navigate('Assistant', { prompt })}
        />
      ) : null}
    </View>
  );

  const empty = query.isLoading ? (
    <ActivityIndicator color={colors.primary} />
  ) : query.isError ? (
    <PrimaryButton label="Tentar carregar de novo" onPress={query.refetch} />
  ) : (
    <Text style={[styles.empty, { color: colors.muted }]}>
      {wanted || category || filter !== 'ALL'
        ? 'Nada encontrado com esses filtros.'
        : 'Nenhuma movimentação ainda.'}
    </Text>
  );

  return (
    <Screen contentStyle={styles.screen}>
      <SectionList
        sections={sections}
        keyExtractor={(row) => row.key}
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
          <Pressable
            onPress={() => setOpened((all) => ({ ...all, [section.month]: !section.open }))}
            accessibilityRole="button"
            accessibilityState={{ expanded: section.open }}
            accessibilityLabel={monthTitle(section.month)}
            style={[styles.month, { backgroundColor: colors.surface }]}
          >
            <View style={styles.monthText}>
              <Text style={[styles.monthName, { color: colors.text }]}>
                {monthTitle(section.month)}
                {section.month > current ? ' · previsto' : ''}
              </Text>
              <Text style={[styles.monthTotals, { color: colors.muted }]}>
                {section.count} {section.count > 1 ? 'movimentações' : 'movimentação'}
              </Text>
              <Text style={[styles.monthTotals, { color: colors.textSecondary }]}>
                {section.income > 0 ? `Entrou ${formatCurrencyBRL(section.income)} · ` : ''}
                Saiu {formatCurrencyBRL(section.expense)}
              </Text>
            </View>
            <MaterialIcons
              name={section.open ? 'expand-less' : 'expand-more'}
              size={24}
              color={colors.muted}
            />
          </Pressable>
        )}
        renderItem={({ item: row }) =>
          row.type === 'day' ? (
            <View style={styles.dayRow}>
              <Text style={[styles.day, { color: colors.muted }]}>{dayLabel(row.day)}</Text>
              {row.spent > 0 ? (
                <Text style={[styles.day, { color: colors.muted }]}>
                  saiu {formatCurrencyBRL(row.spent)}
                </Text>
              ) : null}
            </View>
          ) : (
            <Pressable
              onPress={() => setSelected(row.item)}
              accessibilityRole="button"
              style={styles.item}
            >
              <ListRow
                boxed
                title={titleOf(row.item)}
                detail={[
                  row.item.occurred_at.slice(0, 10) > today() ? 'Previsto' : '',
                  row.item.set_aside ? 'Para guardar' : '',
                  row.item.channel,
                  row.item.set_aside ? '' : row.item.category_name || NO_CATEGORY,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                value={amountOf(row.item)}
                valueColor={row.item.kind === 'INCOME' ? colors.income : colors.text}
                category={row.item.category_name}
              />
            </Pressable>
          )
        }
      />

      {selected ? (
        <EditMovementSheet
          key={selected.id}
          movement={{
            id: selected.id,
            name: titleOf(selected),
            amount: selected.amount,
            day: selected.occurred_at.slice(0, 10),
            fromBank: selected.from_bank,
          }}
          onClose={close}
        >
          {selected.set_aside ? null : (
            <>
              <Text style={[styles.pickTitle, { color: colors.text }]}>Categoria</Text>
              <View style={styles.pick}>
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
              </View>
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
            </>
          )}
        </EditMovementSheet>
      ) : null}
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
  month: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  monthText: {
    flex: 1,
    gap: 2,
  },
  monthName: {
    fontSize: 17,
    fontWeight: '600',
  },
  monthTotals: {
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
    marginBottom: spacing.sm - 2,
  },
  pickTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: spacing.sm,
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
});
