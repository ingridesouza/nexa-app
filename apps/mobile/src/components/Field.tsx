import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInputProps, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius, shadow, spacing } from '../theme/tokens';
import { quietOutline } from '../utils/quietOutline';
import { Text, TextInput } from './Text';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Shows the green check once the value is accepted. */
  valid?: boolean;
  invalid?: boolean;
  /** Hides the text, with a button to reveal it. */
  secret?: boolean;
};

/** A large white box holding its own label, with room to type. */
export function Field({ label, valid, invalid, secret, onFocus, onBlur, ...input }: Props) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const border = invalid ? colors.danger : focused ? colors.primary : colors.surface;

  return (
    <View
      style={[styles.box, shadow.card, { backgroundColor: colors.surface, borderColor: border }]}
    >
      <View style={styles.grow}>
        <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
        <TextInput
          {...input}
          accessibilityLabel={input.accessibilityLabel ?? label}
          secureTextEntry={secret && !revealed}
          placeholderTextColor={colors.placeholder}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, quietOutline, { color: colors.text }]}
        />
      </View>
      {secret ? (
        <Pressable
          onPress={() => setRevealed((value) => !value)}
          accessibilityRole="button"
          accessibilityLabel={revealed ? 'Ocultar senha' : 'Mostrar senha'}
          style={styles.action}
        >
          <Feather name={revealed ? 'eye-off' : 'eye'} size={20} color={colors.muted} />
        </Pressable>
      ) : valid && !focused ? (
        <View style={styles.action}>
          <Feather name="check" size={20} color={colors.success} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  grow: {
    flex: 1,
  },
  label: {
    fontSize: 12,
  },
  input: {
    fontSize: 17,
    minHeight: 30,
    padding: 0,
  },
  action: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
