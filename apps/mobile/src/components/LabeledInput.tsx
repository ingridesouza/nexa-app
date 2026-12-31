import React from 'react';
import { KeyboardTypeOptions, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { radius, spacing } from '../theme/tokens';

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
  const colors = useColors();
  const trimmed = value?.trim() ?? '';
  const displayValue = trimmed || placeholder || 'Nao informado';

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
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
        <Text style={[styles.value, { color: colors.text }]}>{displayValue}</Text>
      )}
      {helperText ? (
        <Text style={[styles.helper, { color: colors.danger }]}>{helperText}</Text>
      ) : null}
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
    minHeight: 90,
    textAlignVertical: 'top',
  },
  helper: {
    fontSize: 12,
  },
});
