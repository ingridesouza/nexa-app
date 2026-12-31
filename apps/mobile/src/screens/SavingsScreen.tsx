import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable } from 'react-native';

import { HeroBand } from '../components/insights/HeroBand';
import { Panel } from '../components/insights/Panel';
import { PageHeader } from '../components/PageHeader';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { Text } from '../components/Text';
import { DistributionBar } from '../components/wealth/DistributionBar';
import { EvolutionChart } from '../components/wealth/EvolutionChart';
import { InvestmentRow } from '../components/wealth/InvestmentRow';
import { LoadState } from '../components/wealth/LoadState';
import { PendingLines } from '../components/wealth/PendingLines';
import { ReserveProgress } from '../components/wealth/ReserveProgress';
import { useSavingsSheets } from '../components/wealth/useSavingsSheets';
import { page } from '../components/wealth/WealthStyles';
import { useColors } from '../contexts/ThemeContext';
import { useWealth } from '../hooks/useWealth';
import type { AppStackParamList } from '../navigation/AppStack';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';

/** The overview of everything put aside; each place opens its own page. */
export function SavingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { params } = useRoute<RouteProp<AppStackParamList, 'Savings'>>();
  const colors = useColors();
  const query = useWealth();
  const data = query.data;
  const savings = useSavingsSheets(data, { startAdding: params?.add });
  const places = [...(data?.investments ?? [])].sort(
    (a, b) => Number(b.balance) - Number(a.balance),
  );

  return (
    <Screen scroll contentStyle={page.screen}>
      <PageHeader
        title="Guardado"
        subtitle="Reserva e investimentos"
        onBack={() => navigation.goBack()}
      />
      <LoadState
        loading={query.isLoading}
        failed={query.isError}
        onRetry={() => void query.refetch()}
      />

      {data ? (
        <>
          <HeroBand>
            <Text style={[page.label, { color: colors.text }]}>Tudo o que está guardado</Text>
            <Text style={[page.big, { color: colors.text }]}>{formatCurrencyBRL(data.total)}</Text>
            {Number(data.earned_12m) !== 0 ? (
              <Text
                style={[
                  page.small,
                  { color: Number(data.earned_12m) > 0 ? colors.income : colors.expense },
                ]}
              >
                {Number(data.earned_12m) > 0 ? 'Rendeu' : 'Desvalorizou'}{' '}
                {formatCurrencyBRL(Math.abs(Number(data.earned_12m)))} em 12 meses
              </Text>
            ) : null}
          </HeroBand>

          <PendingLines data={data} onAnswer={savings.answer} />

          {places.length > 0 ? (
            <Panel title="Evolução">
              <EvolutionChart points={data.evolution} />
            </Panel>
          ) : null}

          <Panel
            title="Reserva de emergência"
            action={{ label: 'Abrir', onPress: () => navigation.navigate('Reserve') }}
          >
            <Pressable onPress={() => navigation.navigate('Reserve')} accessibilityRole="button">
              <ReserveProgress reserve={data.reserve} />
            </Pressable>
          </Panel>

          {data.by_bank.length > 1 ? (
            <Panel title="Em quais bancos">
              <DistributionBar
                parts={data.by_bank.map((bank) => ({
                  name: bank.name,
                  total: Number(bank.total),
                }))}
              />
            </Panel>
          ) : null}

          {places.length > 0 ? (
            <Panel title="Onde você guarda">
              {places.map((item) => (
                <InvestmentRow
                  key={item.id}
                  item={item}
                  onPress={() => navigation.navigate('Investment', { id: item.id })}
                />
              ))}
            </Panel>
          ) : null}

          <PrimaryButton label="Adicionar o que guardo" onPress={savings.add} />
        </>
      ) : null}
      {savings.sheets}
    </Screen>
  );
}
