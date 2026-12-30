import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { CategoryBreakdown } from '../components/insights/CategoryBreakdown';
import { FirstSteps } from '../components/insights/FirstSteps';
import { HeroBand, onBand } from '../components/insights/HeroBand';
import { ListRow } from '../components/insights/ListRow';
import { MonthBars } from '../components/insights/MonthBars';
import { MonthSwitcher } from '../components/insights/MonthSwitcher';
import { NiloCard } from '../components/insights/NiloCard';
import { Panel } from '../components/insights/Panel';
import { Shortcuts } from '../components/insights/Shortcuts';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import { useColors } from '../contexts/ThemeContext';
import { useInsights } from '../hooks/useInsights';
import type { AppStackParamList } from '../navigation/AppStack';
import { contentFrame, spacing } from '../theme/tokens';
import type { Insights } from '../types/insights';
import { categoryColor } from '../utils/categoryColor';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { buildHighlights } from '../utils/highlights';
import { monthName, shortDay } from '../utils/month';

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
        <Text style={[styles.bandLabel, { color: difference > 0 ? onBand.expense : onBand.income }]}>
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
  const query = useInsights(month);
  const data = query.data;
  const hasData = !!data && data.months.length > 0;

  const firstName = (user?.nickname || user?.full_name || '').trim().split(' ')[0];
  const askNilo = (prompt?: string) =>
    navigation.navigate('Tabs', { screen: 'Assistant', params: prompt ? { prompt } : undefined });
  const openMovements = (category?: string) =>
    navigation.navigate('Movements', { month: data?.month, category });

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

      <Shortcuts
        items={[
          { label: 'Anexar', icon: 'upload-file', onPress: () => askNilo() },
          {
            label: 'Posso gastar?',
            icon: 'help-outline',
            onPress: () => navigation.navigate('Tabs', { screen: 'Decision' }),
          },
          {
            label: 'Movimentações',
            icon: 'receipt-long',
            onPress: () => openMovements(),
          },
          {
            label: 'Registrar',
            icon: 'add',
            onPress: () => navigation.navigate('CreateTransaction'),
          },
        ]}
      />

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
          {buildHighlights(data).map((item) => (
            <NiloCard key={item.id} text={item.text} onPress={() => askNilo(item.prompt)} />
          ))}

          {data.categories.length > 0 ? (
            <Panel title="Para onde foi o dinheiro">
              <CategoryBreakdown
                categories={data.categories}
                total={data.expense_total}
                onSelect={(item) => openMovements(item.name)}
              />
            </Panel>
          ) : null}

          {data.months.length > 1 ? (
            <Panel title="Últimos 6 meses">
              <MonthBars series={data.series} selected={data.month} onSelect={setMonth} />
            </Panel>
          ) : null}

          {data.recurring.length > 0 ? (
            <Panel title="Se repete todo mês">
              {data.recurring.slice(0, 5).map((item) => (
                <ListRow
                  key={item.name}
                  title={item.name}
                  detail={`Por volta do dia ${item.day}`}
                  value={formatCurrencyBRL(item.amount)}
                  color={colors.accent}
                />
              ))}
            </Panel>
          ) : null}

          {data.places.length > 1 ? (
            <Panel title="Onde você mais gastou">
              {data.places.map((item) => (
                <ListRow
                  key={item.name}
                  title={item.name}
                  detail={`${item.count} ${item.count > 1 ? 'compras' : 'compra'}`}
                  value={formatCurrencyBRL(item.total)}
                  color={colors.warning}
                />
              ))}
            </Panel>
          ) : null}

          {data.recent.length > 0 ? (
            <Panel
              title="Últimas movimentações"
              action={{ label: 'Ver todas', onPress: () => openMovements() }}
            >
              {data.recent.map((item) => (
                <ListRow
                  key={item.id}
                  title={item.title}
                  detail={`${item.category ?? 'Sem categoria'} · ${shortDay(item.date)}`}
                  value={`${item.kind === 'EXPENSE' ? '−' : '+'} ${formatCurrencyBRL(item.amount)}`}
                  valueColor={item.kind === 'INCOME' ? colors.income : colors.text}
                  color={categoryColor(item.category)}
                />
              ))}
            </Panel>
          ) : null}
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
  greeting: {
    fontSize: 18,
    fontWeight: '700',
  },
  bandLabel: {
    fontSize: 14,
  },
  bandValue: {
    fontSize: 40,
    fontWeight: '800',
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
