import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { HeroBand, useOnBand } from '../components/insights/HeroBand';
import { ListRow } from '../components/insights/ListRow';
import { MonthSwitcher } from '../components/insights/MonthSwitcher';
import { Panel } from '../components/insights/Panel';
import { PageHeader } from '../components/PageHeader';
import { Screen } from '../components/Screen';
import { Text } from '../components/Text';
import { DistributionBar } from '../components/wealth/DistributionBar';
import { useColors } from '../contexts/ThemeContext';
import { useBank } from '../hooks/useWealth';
import type { AppStackParamList } from '../navigation/AppStack';
import { contentFrame, spacing, withAlpha } from '../theme/tokens';
import type { BankAccount, BankDetail } from '../types/wealth';
import { nameColor } from '../utils/categoryColor';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { shortDay } from '../utils/month';
import { accountLabel } from '../utils/accountLabel';

const sum = (values: string[]) => values.reduce((total, value) => total + Number(value), 0);

function AccountRow({ account, onPress }: { account: BankAccount; onPress: () => void }) {
  const colors = useColors();
  const card = account.type === 'CREDIT_CARD';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.row}>
      <View style={[styles.badge, { backgroundColor: colors.borderLight }]}>
        <Feather name={card ? 'credit-card' : 'briefcase'} size={18} color={colors.text} />
      </View>
      <View style={styles.grow}>
        <Text style={[styles.name, { color: colors.text }]}>{accountLabel(account)}</Text>
        <Text style={[styles.small, { color: colors.muted }]}>
          {card ? 'Cartão de crédito' : 'Conta'}
        </Text>
      </View>
      <Text style={[styles.name, { color: colors.text }]}>{formatCurrencyBRL(account.spent)}</Text>
      <Feather name="chevron-right" size={16} color={colors.placeholder} />
    </Pressable>
  );
}

function Numbers({ data, account }: { data: BankDetail; account?: BankAccount }) {
  const onBand = useOnBand();
  const colors = useColors();
  const shown = account ? [account] : data.accounts;
  const checking = shown.find((item) => item.balance !== null);
  const spent = sum(shown.map((item) => item.spent));
  const received = sum(shown.map((item) => item.received));

  return (
    <>
      <Text style={[styles.big, { color: onBand.text }]}>{formatCurrencyBRL(spent)}</Text>
      <Text style={[styles.small, { color: onBand.muted }]}>
        {account?.type === 'CREDIT_CARD' ? 'em compras no mês' : 'saíram no mês'}
      </Text>
      <View style={styles.tiles}>
        {account?.type === 'CREDIT_CARD' ? null : (
          <View style={[styles.tile, { backgroundColor: colors.borderLight }]}>
            <Text style={[styles.small, { color: onBand.muted }]}>Entraram</Text>
            <Text style={[styles.value, { color: onBand.text }]}>
              {formatCurrencyBRL(received)}
            </Text>
          </View>
        )}
        {checking?.balance ? (
          <View style={[styles.tile, { backgroundColor: colors.borderLight }]}>
            <Text style={[styles.small, { color: onBand.muted }]}>
              Saldo em {shortDay(checking.balance_on ?? '')}
            </Text>
            <Text style={[styles.value, { color: onBand.text }]}>
              {formatCurrencyBRL(checking.balance)}
            </Text>
          </View>
        ) : null}
      </View>
    </>
  );
}

export function BankScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { params } = useRoute<RouteProp<AppStackParamList, 'Bank'>>();
  const colors = useColors();
  const [month, setMonth] = useState<string | undefined>(params.month);
  const query = useBank(params.name, month);
  const data = query.data;
  const account = data?.accounts.find((item) => item.id === params.accountId);
  const card = account?.type === 'CREDIT_CARD';

  const movements = (data?.movements ?? []).filter(
    (item) => !account || item.account_id === account.id,
  );
  const labels = new Map(data?.accounts.map((item) => [item.id, accountLabel(item)]));
  const cards = data?.accounts.filter((item) => item.type === 'CREDIT_CARD') ?? [];
  const byType = new Map<string, number>();
  data?.investments.forEach((item) =>
    byType.set(item.type_label, (byType.get(item.type_label) ?? 0) + Number(item.balance)),
  );
  const openAccount = (id: string) =>
    navigation.push('Bank', { name: params.name, accountId: id, month: data?.month });

  let title = data?.name ?? params.name;
  if (account) {
    title = `${accountLabel(account)}`;
  }

  return (
    <Screen scroll contentStyle={styles.screen}>
      <PageHeader
        title={title}
        subtitle={account ? data?.name : 'Conta, cartões e investimentos'}
        onBack={() => navigation.goBack()}
      />

      {query.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
      {query.isError ? (
        <Pressable onPress={() => void query.refetch()} accessibilityRole="button">
          <Text style={{ color: colors.danger }}>
            Não foi possível carregar. Toque para tentar de novo.
          </Text>
        </Pressable>
      ) : null}

      {data ? (
        <>
          <HeroBand>
            {data.months.length > 0 ? (
              <View style={styles.month}>
                <MonthSwitcher
                  compact
                  month={data.month}
                  months={data.months}
                  onChange={setMonth}
                  color={colors.text}
                />
              </View>
            ) : null}
            <Numbers data={data} account={account} />
          </HeroBand>

          {card ? (
            <Pressable
              onPress={() => navigation.push('Bank', { name: params.name, month: data.month })}
              accessibilityRole="button"
              style={[styles.belongs, { backgroundColor: colors.surface }]}
            >
              <View
                style={[styles.badge, { backgroundColor: withAlpha(nameColor(data.name), 0.12) }]}
              >
                <Feather name="home" size={18} color={nameColor(data.name)} />
              </View>
              <View style={styles.grow}>
                <Text style={[styles.name, { color: colors.text }]}>Cartão do {data.name}</Text>
                <Text style={[styles.small, { color: colors.muted }]}>Ver o banco inteiro</Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.placeholder} />
            </Pressable>
          ) : null}

          {!account && data.accounts.length > 0 ? (
            <Panel title="Conta e cartões">
              {data.accounts.map((item) => (
                <AccountRow key={item.id} account={item} onPress={() => openAccount(item.id)} />
              ))}
              {cards.length === 0 ? (
                <Text style={[styles.small, { color: colors.muted }]}>
                  Anexe uma fatura para o cartão deste banco aparecer aqui.
                </Text>
              ) : null}
            </Panel>
          ) : null}

          {!account ? (
            <Panel
              title="Guardado neste banco"
              action={{
                label: data.investments.length > 0 ? 'Ver tudo' : 'Informar',
                onPress: () =>
                  navigation.navigate('Savings', { add: data.investments.length === 0 }),
              }}
            >
              {data.investments.length > 0 ? (
                <>
                  <Text style={[styles.total, { color: colors.text }]}>
                    {formatCurrencyBRL(data.invested)}
                  </Text>
                  <DistributionBar
                    parts={[...byType].map(([name, total]) => ({ name, total }))}
                  />
                  {data.investments.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => navigation.navigate('Investment', { id: item.id })}
                      accessibilityRole="button"
                      style={styles.row}
                    >
                      <View style={styles.grow}>
                        <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                        <Text style={[styles.small, { color: colors.muted }]}>
                          {item.type_label}
                          {item.is_reserve ? ' · reserva de emergência' : ''}
                        </Text>
                      </View>
                      <Text style={[styles.name, { color: colors.text }]}>
                        {formatCurrencyBRL(item.balance)}
                      </Text>
                      <Feather name="chevron-right" size={16} color={colors.placeholder} />
                    </Pressable>
                  ))}
                </>
              ) : (
                <Text style={[styles.small, { color: colors.muted }]}>
                  Tem caixinha, CDB ou fundo aqui? Informe para acompanhar.
                </Text>
              )}
            </Panel>
          ) : null}

          <Panel bare title="Movimentações do mês">
            {movements.length === 0 ? (
              <Text style={[styles.small, { color: colors.muted }]}>
                Nada neste mês. Anexe um extrato ou fatura pelo Nilo.
              </Text>
            ) : null}
            {movements.map((item) => (
              <ListRow
                boxed
                key={item.id}
                title={item.title}
                detail={
                  item.is_transfer
                    ? 'Entre suas contas'
                    : (item.category ?? 'Sem categoria') +
                      (account || data.accounts.length < 2
                        ? ''
                        : ` · ${labels.get(item.account_id)}`)
                }
                value={`${item.kind === 'EXPENSE' ? '−' : '+'} ${formatCurrencyBRL(item.amount)}`}
                valueColor={
                  item.kind === 'INCOME' && !item.is_transfer ? colors.income : colors.text
                }
                note={shortDay(item.date)}
                category={item.category}
              />
            ))}
          </Panel>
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
  month: {
    alignSelf: 'flex-end',
  },
  big: {
    fontSize: 40,
    fontWeight: '600',
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
  tiles: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  tile: {
    flex: 1,
    borderRadius: 18,
    padding: spacing.sm + spacing.xs,
    gap: spacing.xs,
  },
  value: {
    fontSize: 17,
    fontWeight: '500',
  },
  belongs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    borderRadius: 22,
    padding: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    minHeight: 48,
  },
  badge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: '500',
  },
  small: {
    fontSize: 12,
  },
  total: {
    fontSize: 28,
    fontWeight: '600',
  },
});
