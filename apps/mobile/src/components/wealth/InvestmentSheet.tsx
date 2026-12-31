import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import type { Access, Investment, InvestmentInput, InvestmentType } from '../../types/wealth';
import { monthsFromNow } from '../../utils/dates';
import { shortMonth } from '../../utils/month';
import { Field } from '../Field';
import { GhostButton } from '../GhostButton';
import { PrimaryButton } from '../PrimaryButton';
import { Text } from '../Text';
import { Chips } from './Chips';
import { centsToValue, MoneyInput, valueToCents } from './MoneyInput';
import { Sheet } from './Sheet';

const TYPES: { value: InvestmentType; label: string }[] = [
  { value: 'PIGGY', label: 'Caixinha' },
  { value: 'FIXED', label: 'CDB ou RDB' },
  { value: 'FUND', label: 'Fundo' },
  { value: 'TREASURY', label: 'Tesouro' },
  { value: 'SAVINGS', label: 'Poupança' },
  { value: 'OTHER', label: 'Outro' },
];
const OTHER_BANK = '__other__';

const ACCESS: { value: Access; label: string }[] = [
  { value: 'NOW', label: 'Na hora' },
  { value: 'DAYS', label: 'Em alguns dias' },
  { value: 'LOCKED', label: 'Só no vencimento' },
];
const DEADLINES = [
  { value: '', label: 'Sem prazo' },
  { value: '3', label: '3 meses' },
  { value: '6', label: '6 meses' },
  { value: '12', label: '1 ano' },
  { value: '24', label: '2 anos' },
];
const KEEP = 'keep';

type Props = {
  /** 'new' for a new one, or the one being changed. */
  target: Investment | 'new' | null;
  banks: string[];
  saving: boolean;
  error: string;
  onSave: (data: InvestmentInput) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
};

export function InvestmentSheet(props: Props) {
  const { target, banks, saving, error, onSave, onRemove, onClose } = props;
  const colors = useColors();
  const current = target === 'new' ? null : target;
  const firstBank = banks[0] ?? OTHER_BANK;
  const [bank, setBank] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [type, setType] = useState<InvestmentType>('PIGGY');
  const [name, setName] = useState('');
  const [cents, setCents] = useState(0);
  const [reserve, setReserve] = useState<'yes' | 'no'>('yes');
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [access, setAccess] = useState<Access | null>(null);
  const [goalCents, setGoalCents] = useState(0);
  const [deadline, setDeadline] = useState('');
  const [reason, setReason] = useState<'gain' | 'fix'>('gain');

  useEffect(() => {
    setBank(current?.institution ?? firstBank);
    setTyped('');
    setType(current?.type ?? 'PIGGY');
    setName(current?.name ?? '');
    setCents(current ? valueToCents(current.balance) : 0);
    setReserve(current && !current.is_reserve ? 'no' : 'yes');
    setConfirmRemove(false);
    setAccess(current?.access || null);
    setGoalCents(current?.goal_amount ? valueToCents(current.goal_amount) : 0);
    setDeadline(current?.goal_on ? KEEP : '');
    setReason('gain');
    // `target` is what was tapped, so a refetch does not erase what is typed.
  }, [target, current, firstBank]);

  const institution = (bank === OTHER_BANK ? typed : bank ?? '').trim();
  const label = TYPES.find((item) => item.value === type)?.label ?? '';
  // A piggy bank or savings account gives the money back at once.
  const usualAccess = !current && (type === 'PIGGY' || type === 'SAVINGS') ? 'NOW' : null;
  const chosenAccess = access ?? usualAccess;
  const balanceChanged = !!current && cents !== valueToCents(current.balance);
  const deadlines = current?.goal_on
    ? [
        {
          value: KEEP,
          label: `Até ${shortMonth(current.goal_on.slice(0, 7))} ${current.goal_on.slice(0, 4)}`,
        },
        ...DEADLINES,
      ]
    : DEADLINES;
  const goalDate = () => {
    if (deadline === KEEP) {
      return current?.goal_on ?? null;
    }
    return deadline ? monthsFromNow(Number(deadline)) : null;
  };
  const options = [
    ...new Set([...banks, ...(current ? [current.institution] : [])]),
  ].map((value) => ({ value, label: value }));

  return (
    <Sheet
      visible={!!target}
      title={current ? 'Atualizar' : 'Onde você guarda?'}
      onClose={onClose}
    >
      <Chips
        options={[...options, { value: OTHER_BANK, label: 'Outro banco' }]}
        value={bank}
        onChange={setBank}
      />
      {bank === OTHER_BANK ? (
        <Field label="Banco" placeholder="Nome do banco" value={typed} onChangeText={setTyped} />
      ) : null}
      <Chips options={TYPES} value={type} onChange={setType} />
      <Field
        label="Nome (opcional)"
        placeholder="Ex: Viagem"
        maxLength={60}
        value={name}
        onChangeText={setName}
      />
      <Text style={[styles.question, { color: colors.muted }]}>Quanto tem lá hoje?</Text>
      <MoneyInput cents={cents} onChange={setCents} label="Valor guardado" />
      {balanceChanged ? (
        <>
          <Text style={[styles.question, { color: colors.muted }]}>
            O valor mudou por quê? Se você guardou ou tirou dinheiro, use Guardei ou Resgatei.
          </Text>
          <Chips
            options={[
              { value: 'gain', label: 'Rendimento ou desvalorização' },
              { value: 'fix', label: 'Estava digitado errado' },
            ]}
            value={reason}
            onChange={setReason}
          />
        </>
      ) : null}
      <Text style={[styles.question, { color: colors.muted }]}>
        Se precisar, em quanto tempo o dinheiro sai?
      </Text>
      <Chips options={ACCESS} value={chosenAccess} onChange={setAccess} />
      <Text style={[styles.question, { color: colors.muted }]}>
        É parte da sua reserva de emergência?
      </Text>
      <Chips
        options={[
          { value: 'yes', label: 'Sim, é reserva' },
          { value: 'no', label: 'Não' },
        ]}
        value={reserve}
        onChange={setReserve}
      />
      {reserve === 'no' ? (
        <>
          <Text style={[styles.question, { color: colors.muted }]}>
            Quer juntar um valor aqui? (opcional)
          </Text>
          <MoneyInput cents={goalCents} onChange={setGoalCents} label="Meta deste valor" />
          {goalCents > 0 ? (
            <Chips options={deadlines} value={deadline} onChange={setDeadline} />
          ) : null}
        </>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      ) : null}
      <PrimaryButton
        label={saving ? 'Salvando...' : 'Salvar'}
        disabled={saving || !institution}
        onPress={() =>
          onSave({
            name: name.trim() || label,
            institution,
            type,
            is_reserve: reserve === 'yes',
            balance: centsToValue(cents),
            access: chosenAccess ?? '',
            goal_amount: reserve === 'no' && goalCents > 0 ? centsToValue(goalCents) : null,
            goal_on: reserve === 'no' && goalCents > 0 ? goalDate() : null,
            ...(balanceChanged && reason === 'fix' ? { correction: true } : {}),
          })
        }
      />
      {current ? (
        <GhostButton
          label={confirmRemove ? 'Toque de novo para excluir' : 'Excluir'}
          tone="muted"
          onPress={() => (confirmRemove ? onRemove(current.id) : setConfirmRemove(true))}
        />
      ) : null}
      <GhostButton label="Cancelar" tone="muted" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  question: {
    fontSize: 13,
  },
});
