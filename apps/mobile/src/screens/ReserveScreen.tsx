import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { View } from 'react-native';

import { GhostButton } from '../components/GhostButton';
import { HeroBand } from '../components/insights/HeroBand';
import { NiloCard } from '../components/insights/NiloCard';
import { Panel } from '../components/insights/Panel';
import { PageHeader } from '../components/PageHeader';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { Text } from '../components/Text';
import { Chips } from '../components/wealth/Chips';
import { EvolutionChart } from '../components/wealth/EvolutionChart';
import { InvestmentRow } from '../components/wealth/InvestmentRow';
import { LoadState } from '../components/wealth/LoadState';
import { centsToValue, MoneyInput } from '../components/wealth/MoneyInput';
import { MoveHistory } from '../components/wealth/MoveHistory';
import { PendingLines } from '../components/wealth/PendingLines';
import { ReservePlanPanel } from '../components/wealth/ReservePlanPanel';
import { ReserveProgress } from '../components/wealth/ReserveProgress';
import { Sheet } from '../components/wealth/Sheet';
import { useSavingsSheets } from '../components/wealth/useSavingsSheets';
import { page } from '../components/wealth/WealthStyles';
import { Withdrawals } from '../components/wealth/Withdrawals';
import { useColors } from '../contexts/ThemeContext';
import { useWealth } from '../hooks/useWealth';
import type { AppStackParamList } from '../navigation/AppStack';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';

const MONTH_GOALS = ['3', '6', '12'];
const OWN_VALUE = 'value';

export function ReserveScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { params } = useRoute<RouteProp<AppStackParamList, 'Reserve'>>();
  const colors = useColors();
  const query = useWealth();
  const data = query.data;
  const savings = useSavingsSheets(data, { startAdding: params?.add });
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalCents, setGoalCents] = useState(0);

  const reserve = data?.reserve;
  const kept = data?.investments.filter((item) => item.is_reserve) ?? [];
  // Once a goal is met, the next size is the one being worked on.
  const goal =
    reserve?.target_source === 'chosen' && !reserve.advanced
      ? OWN_VALUE
      : String(reserve?.active_months ?? reserve?.months ?? '6');
  const notAtOnce = Number(reserve?.not_at_once ?? 0);
  const open = (id: string) => navigation.navigate('Investment', { id });

  return (
    <Screen scroll contentStyle={page.screen}>
      <PageHeader title="Reserva de emergência" onBack={() => navigation.goBack()} />
      <LoadState
        loading={query.isLoading}
        failed={query.isError}
        onRetry={() => void query.refetch()}
      />

      {data && reserve ? (
        <>
          <HeroBand>
            <ReserveProgress reserve={reserve} />
          </HeroBand>

          {kept.length > 0 ? (
            <View style={page.actions}>
              <View style={page.grow}>
                <PrimaryButton label="Guardei" onPress={() => savings.move('DEPOSIT')} />
              </View>
              <View style={page.grow}>
                <GhostButton label="Resgatei" onPress={() => savings.move('WITHDRAWAL')} />
              </View>
            </View>
          ) : (
            <PrimaryButton label="Informar onde está minha reserva" onPress={savings.add} />
          )}

          <PendingLines data={data} onAnswer={savings.answer} />

          <ReservePlanPanel reserve={reserve} />

          {notAtOnce > 0 ? (
            <Panel title="Atenção">
              <Text style={[page.text, { color: colors.text }]}>
                {formatCurrencyBRL(notAtOnce)} da reserva não sai na hora. Em uma emergência, você
                contaria com {formatCurrencyBRL(Number(reserve.saved) - notAtOnce)}.
              </Text>
            </Panel>
          ) : null}

          {reserve.unknown_access > 0 ? (
            <Panel title="Falta saber">
              <Text style={[page.text, { color: colors.textSecondary }]}>
                Em quanto tempo dá para resgatar? Toque em cada um para informar.
              </Text>
              {kept
                .filter((item) => !item.access)
                .map((item) => (
                  <InvestmentRow key={item.id} item={item} onPress={() => savings.edit(item)} />
                ))}
            </Panel>
          ) : null}

          {kept.length > 0 ? (
            <Panel title="Evolução">
              <EvolutionChart points={data.reserve_evolution} />
            </Panel>
          ) : null}

          <Panel title="Tamanho da meta">
            <Chips
              options={[
                ...MONTH_GOALS.map((value) => ({ value, label: `${value} meses` })),
                { value: OWN_VALUE, label: 'Outro valor' },
              ]}
              value={goal}
              onChange={(value) =>
                value === OWN_VALUE
                  ? setGoalOpen(true)
                  : savings.run({ type: 'goal', months: Number(value) })
              }
            />
            <Text style={[page.small, { color: colors.muted }]}>
              {reserve.monthly_expense
                ? `Um mês seu custa em média ${formatCurrencyBRL(reserve.monthly_expense)}.`
                : 'Com um extrato anexado, calculo a meta pelos seus gastos.'}
            </Text>
          </Panel>

          {kept.length > 0 ? (
            <Panel title="Onde a reserva está">
              {kept.map((item) => (
                <InvestmentRow key={item.id} item={item} onPress={() => open(item.id)} />
              ))}
            </Panel>
          ) : null}

          <Withdrawals reserve={reserve} />

          <MoveHistory
            title="Histórico da reserva"
            moves={reserve.moves}
            onUndo={(moveId) => savings.run({ type: 'undo', moveId })}
          />

          <NiloCard
            text="Me ajude a montar um plano para completar a reserva."
            onPress={() =>
              navigation.navigate('Tabs', {
                screen: 'Assistant',
                params: { prompt: 'Me ajude a completar minha reserva de emergência.' },
              })
            }
          />
        </>
      ) : null}

      {savings.sheets}
      <Sheet
        visible={goalOpen}
        title="Quanto quer ter na reserva?"
        onClose={() => setGoalOpen(false)}
      >
        <MoneyInput cents={goalCents} onChange={setGoalCents} label="Meta da reserva" />
        {savings.error ? <Text style={{ color: colors.danger }}>{savings.error}</Text> : null}
        <PrimaryButton
          label="Salvar meta"
          disabled={savings.pending || goalCents <= 0}
          onPress={() => {
            savings.run({ type: 'goal', amount: centsToValue(goalCents) });
            setGoalOpen(false);
          }}
        />
        <GhostButton label="Cancelar" tone="muted" onPress={() => setGoalOpen(false)} />
      </Sheet>
    </Screen>
  );
}
