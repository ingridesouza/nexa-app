import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { GhostButton } from '../components/GhostButton';
import { HeroBand } from '../components/insights/HeroBand';
import { NiloCard } from '../components/insights/NiloCard';
import { Panel } from '../components/insights/Panel';
import { PageHeader } from '../components/PageHeader';
import { Pills } from '../components/Pills';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { Text } from '../components/Text';
import { Chips } from '../components/wealth/Chips';
import { DistributionBar } from '../components/wealth/DistributionBar';
import { InvestmentSheet } from '../components/wealth/InvestmentSheet';
import { centsToValue, MoneyInput } from '../components/wealth/MoneyInput';
import { MoveSheet, type MoveDraft } from '../components/wealth/MoveSheet';
import { ReserveProgress } from '../components/wealth/ReserveProgress';
import { Sheet } from '../components/wealth/Sheet';
import { useColors } from '../contexts/ThemeContext';
import { useWealth, useWealthChange } from '../hooks/useWealth';
import type { AppStackParamList } from '../navigation/AppStack';
import { contentFrame, radius, spacing, withAlpha } from '../theme/tokens';
import type { Investment, ReserveMove, Wealth } from '../types/wealth';
import { categoryColor, nameColor } from '../utils/categoryColor';
import { foldName } from '../utils/foldName';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { shortDay } from '../utils/month';

type Tab = 'reserve' | 'investments';

const MONTH_GOALS = ['3', '6', '12'];
const OWN_VALUE = 'value';

function InvestmentRow({ item, onPress }: { item: Investment; onPress: () => void }) {
  const colors = useColors();
  const color = nameColor(item.institution);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Atualizar o valor"
      style={styles.row}
    >
      <View style={[styles.badge, { backgroundColor: withAlpha(color, 0.12) }]}>
        <Feather name={item.is_reserve ? 'shield' : 'trending-up'} size={18} color={color} />
      </View>
      <View style={styles.grow}>
        <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
          {item.name}
        </Text>
        <Text numberOfLines={1} style={[styles.small, { color: colors.muted }]}>
          {item.type_label} · {item.institution}
        </Text>
      </View>
      <View style={styles.end}>
        <Text style={[styles.name, { color: colors.text }]}>{formatCurrencyBRL(item.balance)}</Text>
        <Text style={[styles.small, { color: colors.muted }]}>em {shortDay(item.balance_on)}</Text>
      </View>
      <Feather name="edit-2" size={14} color={colors.placeholder} />
    </Pressable>
  );
}

function MoveRow({ move, onUndo }: { move: ReserveMove; onUndo: () => void }) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const out = move.kind === 'WITHDRAWAL';
  const tone = out ? colors.expense : colors.income;
  return (
    <View>
      <Pressable
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        style={styles.row}
      >
        <View style={[styles.badge, { backgroundColor: withAlpha(tone, 0.12) }]}>
          <Feather name={out ? 'arrow-up-right' : 'arrow-down-left'} size={18} color={tone} />
        </View>
        <View style={styles.grow}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
            {out ? `Resgate · ${move.category ?? 'Sem categoria'}` : 'Guardado'}
          </Text>
          <Text numberOfLines={1} style={[styles.small, { color: colors.muted }]}>
            {move.investment} · {shortDay(move.date)}
          </Text>
        </View>
        <Text style={[styles.name, { color: tone }]}>
          {out ? '−' : '+'} {formatCurrencyBRL(move.amount)}
        </Text>
      </Pressable>
      {open ? (
        <Pressable onPress={onUndo} accessibilityRole="button" style={styles.undo}>
          <Text style={[styles.small, { color: colors.danger }]}>Desfazer este registro</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Withdrawals({ data }: { data: Wealth }) {
  const colors = useColors();
  const { reserve } = data;
  const top = Math.max(1, ...reserve.withdrawals_by_category.map((item) => Number(item.total)));

  return (
    <Panel title="Resgates nos últimos 12 meses">
      {reserve.withdrawals_by_category.length === 0 ? (
        <Text style={[styles.small, { color: colors.muted }]}>
          Nenhum resgate da reserva nesse período.
        </Text>
      ) : (
        <>
          <Text style={[styles.total, { color: colors.text }]}>
            {formatCurrencyBRL(reserve.withdrawn_12m)}
          </Text>
          {reserve.withdrawals_by_category.map((item) => (
            <View key={item.name} style={styles.category}>
              <View style={styles.between}>
                <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                <Text style={[styles.name, { color: colors.text }]}>
                  {formatCurrencyBRL(item.total)}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: colors.borderLight }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${(Number(item.total) / top) * 100}%`,
                      backgroundColor: categoryColor(item.name),
                    },
                  ]}
                />
              </View>
            </View>
          ))}
          <Text style={[styles.small, { color: colors.muted }]}>
            No mesmo período você guardou {formatCurrencyBRL(reserve.deposited_12m)} na reserva.
          </Text>
        </>
      )}
    </Panel>
  );
}

export function SavingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { params } = useRoute<RouteProp<AppStackParamList, 'Savings'>>();
  const colors = useColors();
  const query = useWealth();
  const change = useWealthChange();
  const data = query.data;
  const [tab, setTab] = useState<Tab>(params?.tab ?? 'reserve');
  const [editing, setEditing] = useState<Investment | 'new' | null>(params?.add ? 'new' : null);
  const [move, setMove] = useState<MoveDraft | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalCents, setGoalCents] = useState(0);

  const investments = data?.investments ?? [];
  const reserve = data?.reserve;
  const kept = investments.filter((item) => item.is_reserve);
  const banks = data?.banks.map((bank) => bank.name) ?? [];
  const goal =
    reserve?.target_source === 'chosen' ? OWN_VALUE : String(reserve?.months ?? '6');

  const close = () => {
    change.reset();
    setEditing(null);
    setMove(null);
    setGoalOpen(false);
  };
  const run = (next: Parameters<typeof change.mutate>[0]) =>
    change.mutate(next, { onSuccess: close });
  const askNilo = (prompt: string) =>
    navigation.navigate('Tabs', { screen: 'Assistant', params: { prompt } });

  return (
    <Screen scroll contentStyle={styles.screen}>
      <PageHeader title="Guardado" subtitle="Reserva e investimentos" onBack={() => navigation.goBack()} />

      <Pills
        role="tab"
        options={[
          { value: 'reserve' as Tab, label: 'Reserva de emergência' },
          { value: 'investments' as Tab, label: 'Investimentos' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {query.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
      {query.isError ? (
        <Pressable onPress={() => void query.refetch()} accessibilityRole="button">
          <Text style={{ color: colors.danger }}>
            Não foi possível carregar. Toque para tentar de novo.
          </Text>
        </Pressable>
      ) : null}

      {data && data.pending_count > 0 ? (
        <Panel title="Do seu extrato, falta dizer">
          {data.pending_lines.slice(0, 4).map((line) => (
            <Pressable
              key={line.id}
              onPress={() =>
                investments.length > 0 ? setMove({ kind: line.kind, line }) : setEditing('new')
              }
              accessibilityRole="button"
              style={styles.row}
            >
              <View style={styles.grow}>
                <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                  {line.kind === 'WITHDRAWAL' ? 'Resgate' : 'Aplicação'} de{' '}
                  {formatCurrencyBRL(line.amount)}
                </Text>
                <Text style={[styles.small, { color: colors.muted }]}>
                  {line.institution ?? line.description} · {shortDay(line.date)}
                </Text>
              </View>
              <Text style={[styles.link, { color: colors.accent }]}>
                {line.kind === 'WITHDRAWAL' ? 'De onde saiu?' : 'Para onde foi?'}
              </Text>
            </Pressable>
          ))}
          {data.pending_count > 4 ? (
            <Text style={[styles.small, { color: colors.muted }]}>
              E mais {data.pending_count - 4}.
            </Text>
          ) : null}
        </Panel>
      ) : null}

      {reserve && tab === 'reserve' ? (
        <>
          <HeroBand>
            <Text style={[styles.label, { color: colors.text }]}>Sua reserva</Text>
            <ReserveProgress reserve={reserve} />
          </HeroBand>

          {kept.length > 0 ? (
            <View style={styles.actions}>
              <View style={styles.grow}>
                <PrimaryButton label="Guardei" onPress={() => setMove({ kind: 'DEPOSIT' })} />
              </View>
              <View style={styles.grow}>
                <GhostButton label="Resgatei" onPress={() => setMove({ kind: 'WITHDRAWAL' })} />
              </View>
            </View>
          ) : (
            <PrimaryButton
              label="Informar onde está minha reserva"
              onPress={() => setEditing('new')}
            />
          )}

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
                  : run({ type: 'goal', months: Number(value) })
              }
            />
            <Text style={[styles.small, { color: colors.muted }]}>
              {reserve.monthly_expense
                ? `Um mês seu custa em média ${formatCurrencyBRL(reserve.monthly_expense)}.`
                : 'Com um extrato anexado, calculo a meta pelos seus gastos.'}
            </Text>
          </Panel>

          <Withdrawals data={data as Wealth} />

          {kept.length > 0 ? (
            <Panel title="Onde a reserva está">
              {kept.map((item) => (
                <InvestmentRow key={item.id} item={item} onPress={() => setEditing(item)} />
              ))}
            </Panel>
          ) : null}

          {reserve.moves.length > 0 ? (
            <Panel title="Histórico da reserva">
              {reserve.moves.map((item) => (
                <MoveRow
                  key={item.id}
                  move={item}
                  onUndo={() => run({ type: 'undo', moveId: item.id })}
                />
              ))}
            </Panel>
          ) : null}

          <NiloCard
            text="Me ajude a montar um plano para completar a reserva."
            onPress={() => askNilo('Me ajude a completar minha reserva de emergência.')}
          />
        </>
      ) : null}

      {data && tab === 'investments' ? (
        <>
          <HeroBand>
            <Text style={[styles.label, { color: colors.text }]}>Tudo o que está guardado</Text>
            <Text style={[styles.big, { color: colors.text }]}>
              {formatCurrencyBRL(data.total)}
            </Text>
            <DistributionBar
              parts={data.by_bank.map((bank) => ({
                name: bank.name,
                total: Number(bank.total),
              }))}
            />
          </HeroBand>

          {data.by_bank.map((bank) => (
            <Panel
              key={bank.name}
              title={bank.name}
              action={{
                label: 'Ver banco',
                onPress: () => navigation.navigate('Bank', { name: bank.name }),
              }}
            >
              {investments
                .filter((item) => foldName(item.institution) === foldName(bank.name))
                .map((item) => (
                  <InvestmentRow key={item.id} item={item} onPress={() => setEditing(item)} />
                ))}
            </Panel>
          ))}

          <PrimaryButton label="Adicionar o que guardo" onPress={() => setEditing('new')} />
          {investments.length > 0 ? (
            <View style={styles.actions}>
              <View style={styles.grow}>
                <GhostButton label="Guardei" onPress={() => setMove({ kind: 'DEPOSIT' })} />
              </View>
              <View style={styles.grow}>
                <GhostButton label="Resgatei" onPress={() => setMove({ kind: 'WITHDRAWAL' })} />
              </View>
            </View>
          ) : null}
        </>
      ) : null}

      <InvestmentSheet
        target={editing}
        banks={banks}
        saving={change.isPending}
        error={change.message}
        onSave={(values) =>
          run(
            editing && editing !== 'new'
              ? { type: 'update', id: editing.id, data: values }
              : { type: 'create', data: values },
          )
        }
        onRemove={(id) => run({ type: 'remove', id })}
        onClose={close}
      />
      <MoveSheet
        draft={move}
        investments={investments}
        saving={change.isPending}
        error={change.message}
        onSave={({ investment, amount, category }) =>
          run(
            move?.line
              ? { type: 'line', lineId: move.line.id, investment, category }
              : { type: 'move', id: investment, kind: move!.kind, amount, category },
          )
        }
        onClose={close}
      />
      <Sheet visible={goalOpen} title="Quanto quer ter na reserva?" onClose={close}>
        <MoneyInput cents={goalCents} onChange={setGoalCents} label="Meta da reserva" />
        {change.message ? (
          <Text style={{ color: colors.danger }}>{change.message}</Text>
        ) : null}
        <PrimaryButton
          label="Salvar meta"
          disabled={change.isPending || goalCents <= 0}
          onPress={() => run({ type: 'goal', amount: centsToValue(goalCents) })}
        />
        <GhostButton label="Cancelar" tone="muted" onPress={close} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...contentFrame,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  big: {
    fontSize: 38,
    fontWeight: '600',
    letterSpacing: -1,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    minHeight: 52,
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
  end: {
    alignItems: 'flex-end',
    gap: 2,
  },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    fontSize: 14,
    fontWeight: '500',
  },
  small: {
    fontSize: 12,
  },
  link: {
    fontSize: 13,
    fontWeight: '500',
  },
  undo: {
    alignSelf: 'flex-end',
    minHeight: 32,
    justifyContent: 'center',
  },
  total: {
    fontSize: 28,
    fontWeight: '600',
  },
  category: {
    gap: spacing.xs,
  },
  track: {
    height: 10,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
});
