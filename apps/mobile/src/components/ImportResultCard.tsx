import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { spacing } from '../theme/tokens';
import type { Import } from '../types/imports';
import { formatPeriod } from '../utils/formatDate';
import { Card } from './Card';
import { PrimaryButton } from './PrimaryButton';

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function describeCounts(result: Import) {
  const parts = [plural(result.new_count, 'movimentação nova', 'movimentações novas')];
  if (result.duplicate_count > 0) {
    parts.push(plural(result.duplicate_count, 'já existente', 'já existentes'));
  }
  if (result.transfer_count > 0) {
    parts.push(plural(result.transfer_count, 'transferência', 'transferências'));
  }
  return `${parts.join(', ')}.`;
}

function Detail({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  if (!value) {
    return null;
  }
  return (
    <View style={styles.detail}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

/** What was read from the attached file, so the user can check it at a glance. */
export function ImportResultCard({ result, onReview }: { result: Import; onReview: () => void }) {
  const colors = useColors();
  const account = [
    result.agency ? `Agência ${result.agency}` : '',
    result.account_suffix ? `final ${result.account_suffix}` : '',
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <MaterialIcons name="check-circle" size={22} color={colors.success} />
        <Text style={[styles.bank, { color: colors.text }]}>{result.bank_name}</Text>
      </View>

      <Detail label="Titular" value={result.holder_name} />
      {result.holder_matches_user === true ? (
        <Text style={[styles.note, { color: colors.success }]}>Confere com o seu cadastro.</Text>
      ) : null}
      {result.holder_matches_user === false ? (
        <Text style={[styles.note, { color: colors.danger }]}>
          O titular parece ser outra pessoa. Confira se esse arquivo é seu.
        </Text>
      ) : null}
      <Detail label="Documento" value={result.holder_document} />
      <Detail label="Conta" value={account} />
      <Detail label="Período" value={formatPeriod(result.period_start, result.period_end)} />

      <Text style={[styles.counts, { color: colors.text }]}>{describeCounts(result)}</Text>
      {result.needs_review ? (
        <Text style={[styles.note, { color: colors.danger }]}>
          A soma não fechou com o saldo do extrato. Revise as movimentações.
        </Text>
      ) : null}
      <PrimaryButton label="Ver movimentações" onPress={onReview} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bank: {
    fontSize: 20,
    fontWeight: '700',
  },
  detail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  label: {
    fontSize: 13,
  },
  value: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
  },
  note: {
    fontSize: 12,
  },
  counts: {
    fontSize: 14,
    marginTop: spacing.xs,
  },
});
