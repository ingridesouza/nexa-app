import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type NativeSyntheticEvent, type TextInputKeyPressEventData } from 'react-native';
import { TextInput } from '../Text';

import { useColors } from '../../contexts/ThemeContext';
import { radius, shadow, spacing } from '../../theme/tokens';
import { quietOutline } from '../../utils/quietOutline';

type ComposerProps = {
  value: string;
  onChangeText: (value: string) => void;
  onSend: () => void;
  onAttach: () => void;
  busy: boolean;
  placeholder: string;
};

export function Composer({ value, onChangeText, onSend, onAttach, busy, placeholder }: ComposerProps) {
  const colors = useColors();
  const canSend = !busy && value.trim().length > 0;
  const [focused, setFocused] = useState(false);

  // On a keyboard, Enter sends and Shift+Enter breaks the line.
  const handleKeyPress = (event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    const native = event.nativeEvent as TextInputKeyPressEventData & { shiftKey?: boolean };
    if (Platform.OS === 'web' && native.key === 'Enter' && !native.shiftKey) {
      event.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  return (
    // The whole bar shows focus, instead of the browser's box around the text.
    <View
      style={[
        styles.bar,
        shadow.card,
        { backgroundColor: colors.surface, borderColor: focused ? colors.primary : colors.surface },
      ]}
    >
      <Pressable
        onPress={onAttach}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Anexar arquivo"
        style={[styles.button, { backgroundColor: colors.borderLight }]}
      >
        <Feather name="paperclip" size={20} color={colors.text} />
      </Pressable>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onKeyPress={handleKeyPress}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        accessibilityLabel="Mensagem"
        multiline
        // The browser does not grow the box by itself for longer text.
        numberOfLines={Math.min(3, Math.max(1, Math.ceil(value.length / 30)))}
        maxLength={4000}
        style={[styles.input, { color: colors.text }, quietOutline]}
      />
      <Pressable
        onPress={onSend}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel="Enviar mensagem"
        style={[styles.button, { backgroundColor: colors.primary }, canSend ? null : styles.off]}
      >
        <Feather name="arrow-up" size={20} color="#ffffff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: 6,
    borderWidth: 1,
    borderRadius: radius.xl + 4,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: {
    opacity: 0.35,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingVertical: 12,
    fontSize: 15,
  },
});
