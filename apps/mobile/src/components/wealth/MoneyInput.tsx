import React from 'react';
import { StyleSheet } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing } from '../../theme/tokens';
import { formatCurrencyBRLFromCents, typedCents } from '../../utils/formatCurrencyBRL';
import { quietOutline } from '../../utils/quietOutline';
import { TextInput } from '../Text';

type Props = {
  cents: number;
  onChange: (cents: number) => void;
  label: string;
};

/** A large value typed as cents, from the right. */
export function MoneyInput({ cents, onChange, label }: Props) {
  const colors = useColors();
  const shown = formatCurrencyBRLFromCents(cents);
  return (
    <TextInput
      value={shown}
      onChangeText={(value) => onChange(typedCents(value, cents, shown))}
      keyboardType="number-pad"
      accessibilityLabel={label}
      style={[
        styles.input,
        quietOutline,
        { color: colors.text, backgroundColor: colors.inputBackground },
      ]}
    />
  );
}

export const centsToValue = (cents: number) => (cents / 100).toFixed(2);
export const valueToCents = (value: string) => Math.round(Number(value) * 100);

const styles = StyleSheet.create({
  input: {
    borderRadius: radius.lg,
    padding: spacing.md,
    fontSize: 32,
    fontWeight: '600',
    textAlign: 'center',
  },
});
