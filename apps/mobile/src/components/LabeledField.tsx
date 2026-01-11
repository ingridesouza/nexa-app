import React from 'react';
import {
  KeyboardTypeOptions,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors, radius, spacing } from '../theme/tokens';

type LabeledFieldProps = {
  label: string;
  value?: string | null;
  placeholder?: string;
  editable?: boolean;
  readOnly?: boolean;
  onChangeText?: (value: string) => void;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  helperText?: string;
  helperTone?: 'muted' | 'error';
  rightLabel?: string;
  accessibilityLabel?: string;
};

export function LabeledField({
  label,
  value,
  placeholder,
  editable = false,
  readOnly = false,
  onChangeText,
  multiline = false,
  keyboardType,
  maxLength,
  helperText,
  helperTone = 'muted',
  rightLabel,
  accessibilityLabel,
}: LabeledFieldProps) {
  const trimmed = value?.trim() ?? '';
  const displayValue = trimmed || placeholder || 'Não informado';

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {rightLabel ? <Text style={styles.labelMeta}>{rightLabel}</Text> : null}
      </View>
      {editable && !readOnly ? (
        <TextInput
          style={[styles.input, multiline ? styles.inputMultiline : null]}
          value={value ?? ''}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(100, 116, 139, 0.7)"
          multiline={multiline}
          keyboardType={keyboardType}
          maxLength={maxLength}
          accessibilityLabel={accessibilityLabel ?? label}
        />
      ) : (
        <Text
          style={[styles.value, readOnly && styles.valueDisabled]}
          numberOfLines={multiline ? 3 : 1}
        >
          {displayValue}
        </Text>
      )}
      {helperText ? (
        <Text style={[styles.helper, helperTone === 'error' && styles.helperError]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: colors.muted,
  },
  labelMeta: {
    fontSize: 12,
    color: colors.muted,
  },
  value: {
    fontSize: 15,
    color: colors.text,
  },
  valueDisabled: {
    color: 'rgba(100, 116, 139, 0.8)',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.text,
    backgroundColor: 'rgba(248, 250, 252, 0.95)',
  },
  inputMultiline: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  helper: {
    fontSize: 12,
    color: colors.muted,
  },
  helperError: {
    color: colors.danger,
  },
});
