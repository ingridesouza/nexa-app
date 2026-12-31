import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';

import { CategoryIcon } from '../components/CategoryIcon';
import { FirstSteps } from '../components/insights/FirstSteps';
import { HeroBand, useOnBand } from '../components/insights/HeroBand';
import { ListRow } from '../components/insights/ListRow';
import { Panel } from '../components/insights/Panel';
import { LimitSheet, type LimitDraft } from '../components/LimitSheet';
import { PageHeader } from '../components/PageHeader';
import { Screen } from '../components/Screen';
import { useColors } from '../contexts/ThemeContext';
import { useBudgetProgress } from '../hooks/useBudgetProgress';
import { useInsights } from '../hooks/useInsights';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchCategories, upsertBudget } from '../services/finance';
import { contentFrame, radius, spacing, withAlpha } from '../theme/tokens';
import type { CategorySpending } from '../types/insights';
import { categoryColor, nameColor } from '../utils/categoryColor';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { currentMonth, monthName } from '../utils/month';
import { useToast } from '../contexts/ToastContext';

const SUGGESTIONS = 4;

/** A round limit a little above what is usually spent. */
const suggestedLimit = (item: CategorySpending) => {
  // A category that is new this month has no usual value to go back to.
  const usual = Number(item.average ?? 0);
  return Math.ceil((usual > 0 ? usual : Number(item.spent)) / 10) * 10;
};

export function PlanScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const colors = useColors();
  const onBand = useOnBand();
  const queryClient = useQueryClient();
  const month = currentMonth();
  const [draft, setDraft] = useState<LimitDraft | null>(null);

  const insights = useInsights();
  const budgets = useBudgetProgress(month);
  const categories = useQuery({
    queryKey: ['categories', 'EXPENSE'],
    queryFn: () => fetchCategories('EXPENSE'),
  });

  const toast = useToast();
  const save = useMutation({
    mutationFn: ({ categoryId, cents }: { categoryId: string; cents: number }) =>
      upsertBudget({ category_id: categoryId, month, limit_amount: (cents / 100).toFixed(2) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['budgets-progress'] });
      setDraft(null);
      toast('Limite salvo.');
    },
  });

  const data = insights.data;
  const hasData = !!data && data.months.length > 0;
  const limits = budgets.data?.categories ?? [];
  const planned = limits.reduce((sum, item) => sum + Number(item.limit), 0);
  const used = limits.reduce((sum, item) => sum + Number(item.spent), 0);
  const left = planned - used;

  const limited = new Set(limits.map((item) => item.category_id));
  const suggestions = (data?.categories ?? [])
    .filter((item) => item.category_id && !limited.has(item.category_id))
    .slice(0, SUGGESTIONS);

  const usualMonth = Number(data?.average_expense ?? data?.expense_total ?? 0);
  const repeating = (data?.recurring ?? []).reduce((sum, item) => sum + Number(item.amount), 0);

  const open = (categoryId: string | null, value: number) => {
    save.reset();
    setDraft({ categoryId, cents: Math.round(value * 100) });
  };

  const reload = () => {
    void budgets.refetch();
    void insights.refetch();
  };

  return (
    <>
      <Screen
        scroll
        contentStyle={styles.screen}
        refreshControl={
          <RefreshControl
            refreshing={budgets.isRefetching}
            onRefresh={reload}
            tintColor={colors.primary}
          />
        }
      >
        <PageHeader title="Planejar" />

        <HeroBand>
          {planned > 0 ? (
            <>
              <Text style={[styles.bandLabel, { color: onBand.muted }]}>
                {left < 0 ? 'Passou do planejado em' : 'Ainda cabe no plano de'} {monthName(month)}
              </Text>
              <Text style={[styles.bandValue, { color: onBand.text }]}>
                {formatCurrencyBRL(Math.abs(left))}
              </Text>
              <View style={[styles.track, { backgroundColor: onBand.fill }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.min(100, Math.round((used / planned) * 100))}%`,
                      backgroundColor: left < 0 ? onBand.expense : onBand.income,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.bandLabel, { color: onBand.muted }]}>
                {formatCurrencyBRL(used)} de {formatCurrencyBRL(planned)}
              </Text>
            </>
          ) : (
            <>
              <Text style={[styles.bandTitle, { color: onBand.text }]}>
                Seu plano de {monthName(month)}
              </Text>
              <Text style={[styles.bandLabel, { color: onBand.muted }]}>
                Escolha um limite por categoria e acompanhe quanto ainda cabe.
              </Text>
            </>
          )}
        </HeroBand>

        {budgets.isError || insights.isError ? (
          <Pressable onPress={reload} accessibilityRole="button">
            <Text style={{ color: colors.danger }}>
              Não foi possível carregar. Toque para tentar de novo.
            </Text>
          </Pressable>
        ) : null}

        {limits.length > 0 ? (
          <Panel title="Seus limites" action={{ label: 'Novo', onPress: () => open(null, 0) }}>
            {limits.map((item) => {
              const over = Number(item.remaining) < 0;
              return (
                <Pressable
                  key={item.category_id}
                  onPress={() => open(item.category_id, Number(item.limit))}
                  accessibilityRole="button"
                  style={styles.limit}
                >
                  <View style={styles.between}>
                    <View style={styles.titled}>
                      <CategoryIcon category={item.name} size={32} />
                      <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                    </View>
                    <Text style={[styles.name, { color: over ? colors.danger : colors.text }]}>
                      {over ? 'passou ' : 'sobram '}
                      {formatCurrencyBRL(Math.abs(Number(item.remaining)))}
                    </Text>
                  </View>
                  <View style={[styles.track, { backgroundColor: colors.borderLight }]}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${Math.min(100, item.percent_used)}%`,
                          backgroundColor: over ? colors.danger : categoryColor(item.name),
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.detail, { color: colors.muted }]}>
                    {formatCurrencyBRL(item.spent)} de {formatCurrencyBRL(item.limit)}
                  </Text>
                </Pressable>
              );
            })}
          </Panel>
        ) : null}

        {hasData && suggestions.length > 0 ? (
          <Panel title={`Pelo que você gastou em ${monthName(data.month)}`}>
            {suggestions.map((item) => (
              <View key={item.category_id} style={styles.suggestion}>
                <CategoryIcon category={item.name} size={40} />
                <View style={styles.grow}>
                  <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                  <Text style={[styles.detail, { color: colors.muted }]}>
                    Gastou {formatCurrencyBRL(item.spent)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => open(item.category_id, suggestedLimit(item))}
                  accessibilityRole="button"
                  accessibilityLabel={`Definir limite de ${item.name}`}
                  style={[styles.pill, { backgroundColor: withAlpha(colors.primary, 0.1) }]}
                >
                  <Text style={[styles.pillText, { color: colors.primary }]}>
                    Limitar em {formatCurrencyBRL(suggestedLimit(item))}
                  </Text>
                </Pressable>
              </View>
            ))}
          </Panel>
        ) : null}

        {hasData && data.recurring.length > 0 ? (
          <Panel title="Compromissos que se repetem">
            {data.recurring.map((item) => (
              <ListRow
                key={item.name}
                title={item.name}
                detail={`Por volta do dia ${item.day}`}
                value={formatCurrencyBRL(item.amount)}
                color={nameColor(item.name)}
              />
            ))}
            <View style={[styles.between, styles.sum, { borderTopColor: colors.border }]}>
              <Text style={[styles.name, { color: colors.text }]}>Total por mês</Text>
              <Text style={[styles.name, { color: colors.text }]}>
                {formatCurrencyBRL(repeating)}
              </Text>
            </View>
          </Panel>
        ) : null}

        {hasData && usualMonth > 0 ? (
          <Panel title="Reserva para imprevistos">
            <Text style={[styles.detail, { color: colors.muted }]}>
              Quanto guardar para passar alguns meses gastando como hoje.
            </Text>
            <View style={styles.reserves}>
              {[3, 6].map((months) => (
                <View
                  key={months}
                  style={[
                    styles.reserve,
                    { backgroundColor: withAlpha(months === 3 ? colors.info : colors.nilo, 0.12) },
                  ]}
                >
                  <Text style={[styles.detail, { color: colors.muted }]}>{months} meses</Text>
                  <Text style={[styles.reserveValue, { color: colors.text }]}>
                    {formatCurrencyBRL(usualMonth * months)}
                  </Text>
                </View>
              ))}
            </View>
          </Panel>
        ) : null}

        {data && !hasData ? (
          <FirstSteps onAttach={() => navigation.navigate('Tabs', { screen: 'Assistant' })} />
        ) : null}

        {limits.length === 0 ? (
          <Pressable
            onPress={() => open(null, 0)}
            accessibilityRole="button"
            style={[styles.add, { borderColor: withAlpha(colors.primary, 0.4) }]}
          >
            <Text style={[styles.pillText, { color: colors.primary }]}>
              Definir um limite manualmente
            </Text>
          </Pressable>
        ) : null}
      </Screen>

      <LimitSheet
        draft={draft}
        categories={categories.data ?? []}
        saving={save.isPending}
        error={save.isError ? 'Não foi possível salvar o limite. Tente de novo.' : ''}
        onSave={(categoryId, cents) => save.mutate({ categoryId, cents })}
        onClose={() => setDraft(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...contentFrame,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  bandTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  bandLabel: {
    fontSize: 14,
  },
  bandValue: {
    fontSize: 36,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 5,
  },
  limit: {
    gap: spacing.xs,
  },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
  },
  detail: {
    fontSize: 12,
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  titled: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  grow: {
    flex: 1,
  },
  pill: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sum: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
  },
  reserves: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  reserve: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  reserveValue: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  add: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.full,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
