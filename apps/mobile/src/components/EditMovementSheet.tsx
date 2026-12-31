import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { deleteTransaction, updateTransaction } from '../services/finance';
import { spacing } from '../theme/tokens';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { formatIsoDate } from '../utils/formatDate';
import { STALE_AFTER_IMPORT } from '../utils/staleAfterImport';
import { DayPicker } from './DayPicker';
import { GhostButton } from './GhostButton';
import { LabeledInput } from './LabeledInput';
import { PrimaryButton } from './PrimaryButton';
import { Text } from './Text';
import { centsToValue, MoneyInput, valueToCents } from './wealth/MoneyInput';
import { Sheet } from './wealth/Sheet';

export type EditableMovement = {
  id: string;
  name: string;
  amount: string;
  /** "2027-01-05" */
  day: string;
  /** A statement line: the bank's value and date are not to be changed. */
  fromBank?: boolean;
};

type Props = {
  movement: EditableMovement;
  onClose: () => void;
  children?: React.ReactNode;
};

/** Fix or remove one movement by hand. Mount it only while it is open. */
export function EditMovementSheet({ movement, onClose, children }: Props) {
  const colors = useColors();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState(movement.name);
  const [cents, setCents] = useState(valueToCents(movement.amount));
  const [day, setDay] = useState(movement.day);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const done = async (message: string) => {
    await Promise.all(
      STALE_AFTER_IMPORT.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );
    onClose();
    toast(message);
  };
  const save = useMutation({
    mutationFn: () =>
      updateTransaction(movement.id, {
        // An untouched name stays as it is: it may be a stand-in such as the category.
        ...(name.trim() !== movement.name ? { note: name.trim() } : {}),
        ...(cents !== valueToCents(movement.amount) ? { amount: centsToValue(cents) } : {}),
        // Midday keeps the date the same in every time zone.
        ...(day !== movement.day ? { occurred_at: new Date(`${day}T12:00:00`).toISOString() } : {}),
      }),
    onSuccess: () => done('Alteração salva.'),
  });
  const remove = useMutation({
    mutationFn: () => deleteTransaction(movement.id),
    onSuccess: () => done('Movimentação excluída.'),
  });

  const changed =
    name.trim() !== movement.name ||
    cents !== valueToCents(movement.amount) ||
    day !== movement.day;

  return (
    <Sheet visible title="Editar" onClose={onClose}>
      <LabeledInput label="Nome" value={name} onChangeText={setName} editable maxLength={255} />
      {movement.fromBank ? (
        <Text style={[styles.locked, { color: colors.textSecondary }]}>
          {formatCurrencyBRL(movement.amount)} em {formatIsoDate(movement.day)}. Veio do extrato,
          por isso valor e data ficam como o banco informou.
        </Text>
      ) : (
        <>
          <MoneyInput cents={cents} onChange={setCents} label="Valor" />
          <DayPicker value={day} onChange={setDay} />
        </>
      )}
      {children}
      {save.isError || remove.isError ? (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          Não foi possível salvar. Tente de novo.
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <PrimaryButton
          label="Salvar"
          onPress={() => save.mutate()}
          disabled={!changed || cents <= 0 || save.isPending}
        />
        <GhostButton
          label={confirmDelete ? 'Toque de novo para excluir' : 'Excluir'}
          onPress={() => (confirmDelete ? remove.mutate() : setConfirmDelete(true))}
          disabled={remove.isPending}
        />
        <GhostButton label="Fechar" tone="muted" onPress={onClose} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  locked: {
    fontSize: 14,
  },
  buttons: {
    gap: spacing.sm,
  },
});
