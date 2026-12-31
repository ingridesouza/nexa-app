import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import type { Investment, InvestmentInput, InvestmentType } from '../../types/wealth';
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

  useEffect(() => {
    setBank(current?.institution ?? firstBank);
    setTyped('');
    setType(current?.type ?? 'PIGGY');
    setName(current?.name ?? '');
    setCents(current ? valueToCents(current.balance) : 0);
    setReserve(current && !current.is_reserve ? 'no' : 'yes');
    setConfirmRemove(false);
    // `target` is what was tapped, so a refetch does not erase what is typed.
  }, [target, current, firstBank]);

  const institution = (bank === OTHER_BANK ? typed : bank ?? '').trim();
  const label = TYPES.find((item) => item.value === type)?.label ?? '';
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
