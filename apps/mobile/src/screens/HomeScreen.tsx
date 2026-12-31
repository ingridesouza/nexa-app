import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { SpendingTab } from '../components/home/SpendingTab';
import { SummaryTab } from '../components/home/SummaryTab';
import { TodayCard } from '../components/home/TodayCard';
import { UpcomingTab } from '../components/home/UpcomingTab';
import { CategorizeCard } from '../components/insights/CategorizeCard';
import { FirstSteps } from '../components/insights/FirstSteps';
import { HeroBand, onBand } from '../components/insights/HeroBand';
import { MonthSwitcher } from '../components/insights/MonthSwitcher';
import { Shortcuts } from '../components/insights/Shortcuts';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import { useColors } from '../contexts/ThemeContext';
import { useInsights } from '../hooks/useInsights';
import type { AppStackParamList } from '../navigation/AppStack';
import { contentFrame, fontFamily, spacing } from '../theme/tokens';
import type { Insights } from '../types/insights';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { monthName } from '../utils/month';

type Tab = 'summary' | 'spending' | 'upcoming';

const TABS: { value: Tab; label: string }[] = [
  { value: 'summary', label: 'Resumo' },
  { value: 'spending', label: 'Gastos' },
  { value: 'upcoming', label: 'Próximo mês' },
];

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) {
    return 'Bom dia';
  }
  return hour < 18 ? 'Boa tarde' : 'Boa noite';
};

function BandSummary({ data }: { data: Insights }) {
  const net = Number(data.net_total);
  const month = monthName(data.month);
  const difference =
    data.average_expense === null
      ? null
      : Number(data.expense_total) - Number(data.average_expense);

  return (
    <>
      <Text style={[styles.bandLabel, { color: onBand.muted }]}>
        {net < 0 ? `Saiu a mais do que entrou em ${month}` : `Sobrou em ${month}`}
      </Text>
      <Text style={[styles.bandValue, { color: onBand.text }]}>
        {formatCurrencyBRL(Math.abs(net))}
      </Text>
      {difference !== null && Math.abs(difference) >= 1 ? (
        <Text
          style={[styles.bandLabel, { color: difference > 0 ? onBand.expense : onBand.income }]}
        >
          Você gastou {formatCurrencyBRL(Math.abs(difference))}{' '}
          {difference > 0 ? 'a mais' : 'a menos'} que o seu costume.
        </Text>
      ) : null}
      <View style={styles.totals}>
        {[
          { label: 'Entradas', value: data.income_total, color: onBand.income },
          { label: 'Saídas', value: data.expense_total, color: onBand.expense },
        ].map((item) => (
          <View key={item.label} style={[styles.total, { backgroundColor: onBand.fill }]}>
            <Text style={[styles.totalLabel, { color: item.color }]}>{item.label}</Text>
            <Text style={[styles.totalValue, { color: onBand.text }]}>
              {formatCurrencyBRL(item.value)}
            </Text>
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
  const query = useInsights(month);
  const data = query.data;
  const hasData = !!data && data.months.length > 0;

  const firstName = (user?.nickname || user?.full_name || '').trim().split(' ')[0];
  const askNilo = (prompt?: string) =>
    navigation.navigate('Tabs', { screen: 'Assistant', params: prompt ? { prompt } : undefined });
  const openMovements = (category?: string) =>
    navigation.navigate('Tabs', {
      screen: 'Movements',
      params: { month: data?.month, category },
    });

  const shortcuts = (
    <Shortcuts
      items={[
        { label: 'Anexar', icon: 'upload-file', color: colors.nilo, onPress: () => askNilo() },
        {
          label: 'Posso gastar?',
          icon: 'help-outline',
          color: '#E39400',
          onPress: () => navigation.navigate('Decision'),
        },
        {
          label: 'Registrar',
          icon: 'add',
          color: colors.primaryLight,
          onPress: () => navigation.navigate('CreateTransaction'),
        },
      ]}
    />
  );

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
      <HeroBand>
        <Text accessibilityRole="header" style={[styles.greeting, { color: onBand.text }]}>
          {greeting()}
          {firstName ? `, ${firstName}` : ''}
        </Text>
        {hasData ? (
          <>
            <MonthSwitcher
              month={data.month}
              months={data.months}
              onChange={setMonth}
              color={onBand.text}
            />
            <BandSummary data={data} />
          </>
        ) : (
          <Text style={[styles.bandLabel, { color: onBand.muted }]}>
            {query.isLoading
              ? 'Carregando seus números...'
              : 'Seu dinheiro em um só lugar, sem digitar tudo.'}
          </Text>
        )}
      </HeroBand>

      {hasData ? null : shortcuts}

      {query.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
      {query.isError ? (
        <Pressable onPress={() => void query.refetch()} accessibilityRole="button">
          <Text style={{ color: colors.danger }}>
            Não foi possível carregar seus números. Toque para tentar de novo.
          </Text>
        </Pressable>
      ) : null}

      {data && !hasData ? <FirstSteps onAttach={() => askNilo()} /> : null}

      {hasData ? (
        <>
          <View style={[styles.tabs, { backgroundColor: colors.surface }]}>
            {TABS.map((item) => {
              const active = tab === item.value;
              return (
                <Pressable
                  key={item.value}
                  onPress={() => setTab(item.value)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={[styles.tab, active && { backgroundColor: colors.primary }]}
                >
                  <Text style={[styles.tabText, { color: active ? '#FFFFFF' : colors.muted }]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {tab === 'summary' ? (
            <>
              {data.pace ? <TodayCard pace={data.pace} month={data.month} /> : null}
              {data.to_review.length > 0 ? (
                <CategorizeCard
                  places={data.to_review}
                  left={data.uncategorized_count}
                  onAskNilo={askNilo}
                />
              ) : null}
              {shortcuts}
              <SummaryTab data={data} onAskNilo={askNilo} onOpenMovements={openMovements} />
            </>
          ) : null}
          {tab === 'spending' ? <SpendingTab data={data} onSelectMonth={setMonth} /> : null}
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
  tabs: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 4,
  },
  tab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  greeting: {
    fontSize: 20,
    fontFamily: fontFamily.heading,
  },
  bandLabel: {
    fontSize: 14,
  },
  bandValue: {
    fontSize: 42,
    fontFamily: fontFamily.heading,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  totals: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  total: {
    flex: 1,
    borderRadius: 14,
    padding: spacing.sm + spacing.xs,
    gap: 2,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
