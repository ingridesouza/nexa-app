import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { View } from 'react-native';

import { GhostButton } from '../components/GhostButton';
import { HeroBand } from '../components/insights/HeroBand';
import { Panel } from '../components/insights/Panel';
import { PageHeader } from '../components/PageHeader';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { Text } from '../components/Text';
import { EvolutionChart } from '../components/wealth/EvolutionChart';
import { GoalBar } from '../components/wealth/GoalBar';
import { LoadState } from '../components/wealth/LoadState';
import { MoveHistory } from '../components/wealth/MoveHistory';
import { useSavingsSheets } from '../components/wealth/useSavingsSheets';
import { page } from '../components/wealth/WealthStyles';
import { useColors } from '../contexts/ThemeContext';
import { useInvestment, useWealth } from '../hooks/useWealth';
import type { AppStackParamList } from '../navigation/AppStack';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { shortDay } from '../utils/month';

const ACCESS_TEXT = {
  NOW: 'O dinheiro sai na hora, quando você quiser.',
  DAYS: 'O resgate leva alguns dias para cair.',
  LOCKED: 'Só dá para resgatar no vencimento.',
  '': 'Você ainda não informou em quanto tempo o dinheiro sai.',
};

/** Everything about one place where money is kept. */
export function InvestmentScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { params } = useRoute<RouteProp<AppStackParamList, 'Investment'>>();
  const colors = useColors();
  const query = useInvestment(params.id);
  const wealth = useWealth();
  const item = query.data;
  const savings = useSavingsSheets(wealth.data, {
    only: item,
    onRemoved: () => navigation.goBack(),
  });
  const earned = Number(item?.earned_12m ?? 0);

  return (
    <Screen scroll contentStyle={page.screen}>
      <PageHeader
        title={item?.name ?? 'Guardado'}
        subtitle={item ? `${item.type_label} · ${item.institution}` : undefined}
        onBack={() => navigation.goBack()}
      />
      <LoadState
        loading={query.isLoading}
        failed={query.isError}
        onRetry={() => void query.refetch()}
      />

      {item ? (
        <>
          <HeroBand>
            <Text style={[page.big, { color: colors.text }]}>
              {formatCurrencyBRL(item.balance)}
            </Text>
            <Text style={[page.small, { color: colors.textSecondary }]}>
              Saldo informado em {shortDay(item.balance_on)}
            </Text>
            {earned !== 0 ? (
              <Text style={[page.name, { color: earned > 0 ? colors.income : colors.expense }]}>
                {earned > 0 ? 'Rendeu' : 'Desvalorizou'} {formatCurrencyBRL(Math.abs(earned))} em 12
                meses
              </Text>
            ) : null}
          </HeroBand>

          {item.stale ? (
            <Panel title="O saldo está antigo">
              <Text style={[page.text, { color: colors.textSecondary }]}>
                Faz mais de um mês que você informou. Atualize para ver quanto rendeu.
              </Text>
              <PrimaryButton label="Atualizar saldo" onPress={() => savings.edit(item)} />
            </Panel>
          ) : null}

          <View style={page.actions}>
            <View style={page.grow}>
              <PrimaryButton label="Guardei" onPress={() => savings.move('DEPOSIT')} />
            </View>
            <View style={page.grow}>
              <GhostButton label="Resgatei" onPress={() => savings.move('WITHDRAWAL')} />
            </View>
          </View>
          <GhostButton label="Atualizar saldo e detalhes" onPress={() => savings.edit(item)} />

          {item.goal ? (
            <Panel title="Meta">
              <GoalBar
                goal={item.goal}
                onNext={(amount) =>
                  savings.run({
                    type: 'update',
                    id: item.id,
                    data: { goal_amount: amount, goal_on: null },
                  })
                }
                onOther={() => savings.edit(item)}
              />
            </Panel>
          ) : null}
          {!item.goal && !item.is_reserve ? (
            <Panel title="Meta">
              <Text style={[page.text, { color: colors.textSecondary }]}>
                Está juntando para alguma coisa? Defina um valor e um prazo.
              </Text>
              <GhostButton label="Definir uma meta" onPress={() => savings.edit(item)} />
            </Panel>
          ) : null}
          {item.is_reserve ? (
            <Panel
              title="Reserva de emergência"
              action={{ label: 'Abrir', onPress: () => navigation.navigate('Reserve') }}
            >
              <Text style={[page.text, { color: colors.textSecondary }]}>
                Este valor conta para a sua reserva.
              </Text>
            </Panel>
          ) : null}

          <Panel title="Quando dá para usar">
            <Text
              style={[
                page.text,
                {
                  color:
                    item.is_reserve && item.access !== 'NOW' && item.access
                      ? colors.warning
                      : colors.text,
                },
              ]}
            >
              {ACCESS_TEXT[item.access]}
            </Text>
          </Panel>

          <Panel title="Evolução">
            <EvolutionChart points={item.evolution} />
          </Panel>

          <MoveHistory
            title="Histórico"
            moves={item.moves}
            onUndo={(moveId) => savings.run({ type: 'undo', moveId })}
          />
        </>
      ) : null}
      {savings.sheets}
    </Screen>
  );
}
