import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AccountsStrip } from '../components/home/AccountsStrip';
import { SavingsCards } from '../components/home/SavingsCards';
import { SpendingTab } from '../components/home/SpendingTab';
import { SummaryTab } from '../components/home/SummaryTab';
import { TodayCard } from '../components/home/TodayCard';
import { UpcomingTab } from '../components/home/UpcomingTab';
import { CategorizeCard } from '../components/insights/CategorizeCard';
import { FirstSteps } from '../components/insights/FirstSteps';
import { HeroBand, useOnBand } from '../components/insights/HeroBand';
import { MonthSwitcher } from '../components/insights/MonthSwitcher';
import { Shortcuts, type Shortcut } from '../components/insights/Shortcuts';
import { Pills } from '../components/Pills';
import { Screen } from '../components/Screen';
import { Text } from '../components/Text';
import { useAuth } from '../contexts/AuthContext';
import { useColors } from '../contexts/ThemeContext';
import { useInsights } from '../hooks/useInsights';
import { useWealth } from '../hooks/useWealth';
import type { AppStackParamList } from '../navigation/AppStack';
import { contentFrame, shadow, spacing } from '../theme/tokens';
import type { Insights } from '../types/insights';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { monthName } from '../utils/month';

type Tab = 'summary' | 'spending' | 'upcoming';

const TABS: { value: Tab; label: string }[] = [
  { value: 'summary', label: 'Resumo' },
  { value: 'spending', label: 'Gastos' },
  { value: 'upcoming', label: 'Próximo mês' },
];

const HIDDEN = 'R$ ••••';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) {
    return 'Bom dia';
  }
  return hour < 18 ? 'Boa tarde' : 'Boa noite';
};

const today = () =>
  new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

type BalanceProps = {
  data: Insights;
  hidden: boolean;
  onMonth: (month: string) => void;
};

function Balance({ data, hidden, onMonth }: BalanceProps) {
  const onBand = useOnBand();
  const net = Number(data.net_total);
  const month = monthName(data.month);
  const money = (value: string | number) => (hidden ? HIDDEN : formatCurrencyBRL(value));
  const difference =
    data.average_expense === null
      ? null
      : Number(data.expense_total) - Number(data.average_expense);

  return (
    <>
      <View style={styles.cardTop}>
        <Text style={[styles.label, { color: onBand.text }]}>
          {net < 0 ? `Faltou em ${month}` : `Sobrou em ${month}`}
        </Text>
        <MonthSwitcher
          compact
          month={data.month}
          months={data.months}
          onChange={onMonth}
          color={onBand.text}
        />
      </View>
      <Text style={[styles.value, { color: onBand.text }]}>{money(Math.abs(net))}</Text>
      {difference !== null && Math.abs(difference) >= 1 && !hidden ? (
        <View style={styles.trend}>
          <Feather
            name={difference > 0 ? 'trending-up' : 'trending-down'}
            size={14}
            color={difference > 0 ? onBand.expense : onBand.income}
          />
          <Text
            style={[styles.trendText, { color: difference > 0 ? onBand.expense : onBand.income }]}
          >
            gastos {formatCurrencyBRL(Math.abs(difference))} {difference > 0 ? 'acima' : 'abaixo'}{' '}
            do seu costume
          </Text>
        </View>
      ) : null}
      <View style={styles.totals}>
        {[
          {
            label: 'Entradas',
            value: data.income_total,
            color: onBand.income,
            icon: 'arrow-down-left' as const,
          },
          {
            label: 'Saídas',
            value: data.expense_total,
            color: onBand.expense,
            icon: 'arrow-up-right' as const,
          },
        ].map((item) => (
          <View key={item.label} style={[styles.total, { backgroundColor: onBand.fill }]}>
            <View style={styles.totalHead}>
              <Feather name={item.icon} size={14} color={item.color} />
              <Text style={[styles.totalLabel, { color: onBand.muted }]}>{item.label}</Text>
            </View>
            <Text style={[styles.totalValue, { color: onBand.text }]}>{money(item.value)}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { user } = useAuth();
  const colors = useColors();
  const [month, setMonth] = useState<string>();
  const [tab, setTab] = useState<Tab>('summary');
  const [hidden, setHidden] = useState(false);
  const query = useInsights(month);
  const data = query.data;
  const hasData = !!data && data.months.length > 0;
  const wealth = useWealth(data?.month).data;

  const firstName = (user?.nickname || user?.full_name || '').trim().split(' ')[0];
  const askNilo = (prompt?: string) =>
    navigation.navigate('Tabs', { screen: 'Assistant', params: prompt ? { prompt } : undefined });
  const openMovements = (category?: string) =>
    navigation.navigate('Tabs', {
      screen: 'Movements',
      params: { month: data?.month, category },
    });

  const savings = wealth ? (
    <SavingsCards
      data={wealth}
      hidden={hidden}
      onReserve={(add) => navigation.navigate('Reserve', { add })}
      onInvestments={() => navigation.navigate('Savings')}
    />
  ) : null;

  const shortcuts: Shortcut[] = [
    { label: 'Anexar', icon: 'paperclip', onPress: () => askNilo() },
    { label: 'Guardado', icon: 'shield', onPress: () => navigation.navigate('Savings') },
    { label: 'Posso gastar?', icon: 'help-circle', onPress: () => navigation.navigate('Decision') },
    { label: 'Registrar', icon: 'plus', onPress: () => navigation.navigate('CreateTransaction') },
    {
      label: 'Planejar',
      icon: 'target',
      onPress: () => navigation.navigate('Tabs', { screen: 'Plan' }),
    },
  ];

  return (
    <Screen
      scroll
      contentStyle={styles.screen}
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.header}>
        <View style={styles.grow}>
          <Text accessibilityRole="header" style={[styles.greeting, { color: colors.text }]}>
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </Text>
          <Text style={[styles.date, { color: colors.muted }]}>{today()}</Text>
        </View>
        {hasData ? (
          <Pressable
            onPress={() => setHidden((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar valores' : 'Esconder valores'}
            style={[styles.round, shadow.card, { backgroundColor: colors.surface }]}
          >
            <Feather name={hidden ? 'eye-off' : 'eye'} size={19} color={colors.text} />
          </Pressable>
        ) : null}
      </View>

      <HeroBand>
        {hasData ? (
          <Balance data={data} hidden={hidden} onMonth={setMonth} />
        ) : (
          <Text style={[styles.welcome, { color: colors.text }]}>
            {query.isLoading
              ? 'Carregando seus números...'
              : 'Seu dinheiro em um só lugar, sem digitar tudo.'}
          </Text>
        )}
        <View style={styles.actions}>
          <Shortcuts items={shortcuts} />
        </View>
      </HeroBand>

      {query.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
      {query.isError ? (
        <Pressable onPress={() => void query.refetch()} accessibilityRole="button">
          <Text style={{ color: colors.danger }}>
            Não foi possível carregar seus números. Toque para tentar de novo.
          </Text>
        </Pressable>
      ) : null}

      {data && !hasData ? (
        <>
          <FirstSteps onAttach={() => askNilo()} />
          {savings}
        </>
      ) : null}

      {hasData ? (
        <>
          <Pills role="tab" options={TABS} value={tab} onChange={setTab} />

          {tab === 'summary' ? (
            <>
              <AccountsStrip
                banks={wealth?.banks ?? []}
                hidden={hidden}
                onOpen={(name, accountId) =>
                  navigation.navigate('Bank', { name, accountId, month: data.month })
                }
                onAdd={() => askNilo()}
              />
              {savings}
              {data.to_review.length > 0 ? (
                <CategorizeCard
                  places={data.to_review}
                  left={data.uncategorized_count}
                  onAskNilo={askNilo}
                />
              ) : null}
              {data.pace ? <TodayCard pace={data.pace} month={data.month} /> : null}
              <SummaryTab data={data} onAskNilo={askNilo} onOpenMovements={openMovements} />
            </>
          ) : null}
          {tab === 'spending' ? (
            <SpendingTab
              data={data}
              onSelectMonth={setMonth}
              onPlan={() => navigation.navigate('Tabs', { screen: 'Plan' })}
              onSelectCategory={openMovements}
            />
          ) : null}
          {tab === 'upcoming' ? <UpcomingTab data={data} onAskNilo={askNilo} /> : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...contentFrame,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  grow: {
    flex: 1,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '500',
    letterSpacing: -0.4,
  },
  date: {
    fontSize: 13,
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  label: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  value: {
    fontSize: 46,
    fontWeight: '600',
    letterSpacing: -1.5,
    marginTop: spacing.sm,
    fontVariant: ['tabular-nums'],
  },
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  trendText: {
    fontSize: 13,
  },
  totals: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  total: {
    flex: 1,
    borderRadius: 18,
    padding: spacing.sm + spacing.xs,
    gap: spacing.xs,
  },
  totalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  totalLabel: {
    fontSize: 12,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  welcome: {
    fontSize: 24,
    fontWeight: '500',
    letterSpacing: -0.4,
    paddingVertical: spacing.md,
  },
  actions: {
    marginTop: spacing.md,
  },
});
