import React from 'react';
import { KeyboardTypeOptions, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { radius, spacing } from '../theme/tokens';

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
  const colors = useColors();
  const trimmed = value?.trim() ?? '';
  const displayValue = trimmed || placeholder || 'Não informado';

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
        {rightLabel ? <Text style={[styles.labelMeta, { color: colors.muted }]}>{rightLabel}</Text> : null}
      </View>
      {editable && !readOnly ? (
        <TextInput
          style={[
            styles.input,
            {
              borderColor: colors.border,
              color: colors.text,
              backgroundColor: colors.inputBackground,
            },
            multiline ? styles.inputMultiline : null,
          ]}
          value={value ?? ''}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          multiline={multiline}
          keyboardType={keyboardType}
          maxLength={maxLength}
          accessibilityLabel={accessibilityLabel ?? label}
        />
      ) : (
        <Text
          style={[styles.value, { color: colors.text }, readOnly && { color: colors.muted }]}
          numberOfLines={multiline ? 3 : 1}
        >
          {displayValue}
        </Text>
      )}
      {helperText ? (
        <Text style={[styles.helper, { color: helperTone === 'error' ? colors.danger : colors.muted }]}>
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
  },
  labelMeta: {
    fontSize: 12,
  },
  value: {
    fontSize: 15,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
  },
  inputMultiline: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  helper: {
    fontSize: 12,
  },
});
