import React from 'react';
import {
  KeyboardTypeOptions,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors, radius, spacing } from '../theme/tokens';

type LabeledInputProps = {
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
  accessibilityLabel?: string;
};

export function LabeledInput({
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
  accessibilityLabel,
}: LabeledInputProps) {
  const trimmed = value?.trim() ?? '';
  const displayValue = trimmed || placeholder || 'Nao informado';

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      {editable && !readOnly ? (
        <TextInput
          style={[styles.input, multiline ? styles.inputMultiline : null]}
          value={value ?? ''}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          multiline={multiline}
          keyboardType={keyboardType}
          maxLength={maxLength}
          accessibilityLabel={accessibilityLabel ?? label}
        />
      ) : (
        <Text style={styles.value}>{displayValue}</Text>
      )}
      {helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  label: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: colors.muted,
  },
  value: {
    fontSize: 15,
    color: colors.text,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.text,
    backgroundColor: 'rgba(248, 250, 252, 0.9)',
  },
  inputMultiline: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  helper: {
    fontSize: 12,
    color: colors.danger,
  },
});
