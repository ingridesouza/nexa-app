import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { useCategoriesQuery } from '../../hooks/useCategoriesQuery';
import type { Investment, MoveKind, PendingLine } from '../../types/wealth';
import { foldName } from '../../utils/foldName';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { shortDay } from '../../utils/month';
import { GhostButton } from '../GhostButton';
import { PrimaryButton } from '../PrimaryButton';
import { Text } from '../Text';
import { Chips } from './Chips';
import { centsToValue, MoneyInput } from './MoneyInput';
import { Sheet } from './Sheet';

/** A new deposit or withdrawal, or a statement line waiting to be explained. */
export type MoveDraft = { kind: MoveKind; line?: PendingLine };

export type MoveValues = { investment: string; amount: string; category: string | null };

type Props = {
  draft: MoveDraft | null;
  investments: Investment[];
  saving: boolean;
  error: string;
  onSave: (values: MoveValues) => void;
  onClose: () => void;
};

export function MoveSheet({ draft, investments, saving, error, onSave, onClose }: Props) {
  const colors = useColors();
  const categories = useCategoriesQuery('EXPENSE');
  const [investment, setInvestment] = useState<string | null>(null);
  const [cents, setCents] = useState(0);
  const [category, setCategory] = useState<string | null>(null);
  const line = draft?.line;
  const withdrawal = draft?.kind === 'WITHDRAWAL';

  // The line's own bank first: that is where the money usually is.
  const sameBank = investments.find(
    (item) => line?.institution && foldName(item.institution) === foldName(line.institution),
  );
  const suggested = sameBank ?? investments.find((item) => item.is_reserve) ?? investments[0];
  const chosen = investment ?? line?.suggested ?? suggested?.id ?? null;

  useEffect(() => {
    setInvestment(null);
    setCents(0);
    setCategory(null);
  }, [draft]);

  let title = withdrawal ? 'Quanto você resgatou?' : 'Quanto você guardou?';
  if (line) {
    title = withdrawal ? 'De onde saiu esse resgate?' : 'Para onde foi esse dinheiro?';
  }

  return (
    <Sheet visible={!!draft} title={title} onClose={onClose}>
      {line ? (
        <Text style={[styles.line, { color: colors.textSecondary }]}>
          {line.description} · {formatCurrencyBRL(line.amount)} em {shortDay(line.date)}
        </Text>
      ) : null}
      <Chips
        options={investments.map((item) => ({
          value: item.id,
          label: `${item.name} · ${item.institution}`,
        }))}
        value={chosen}
        onChange={setInvestment}
      />
      {line ? null : <MoneyInput cents={cents} onChange={setCents} label="Valor" />}
      {withdrawal ? (
        <>
          <Text style={[styles.question, { color: colors.muted }]}>Para que foi?</Text>
          <Chips
            options={categories.data.map((item) => ({ value: item.id, label: item.name }))}
            value={category}
            onChange={setCategory}
          />
        </>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      ) : null}
      <PrimaryButton
        label={saving ? 'Salvando...' : 'Salvar'}
        disabled={saving || !chosen || (!line && cents <= 0) || (withdrawal && !category)}
        onPress={() =>
          chosen && onSave({ investment: chosen, amount: centsToValue(cents), category })
        }
      />
      <GhostButton label="Cancelar" tone="muted" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  line: {
    fontSize: 14,
  },
  question: {
    fontSize: 13,
  },
});
