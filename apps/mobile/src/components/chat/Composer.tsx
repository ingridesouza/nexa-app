import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type NativeSyntheticEvent,
  type TextInputKeyPressEventData,
} from 'react-native';
import { Text, TextInput } from '../Text';

import { useColors } from '../../contexts/ThemeContext';
import { radius, shadow, spacing } from '../../theme/tokens';
import { quietOutline } from '../../utils/quietOutline';

type ComposerProps = {
  value: string;
  onChangeText: (value: string) => void;
  onSend: () => void;
  onAttach: () => void;
  /** Files waiting to go with the next message. */
  files: string[];
  onRemoveFile: (index: number) => void;
  busy: boolean;
  placeholder: string;
};

export function Composer({
  value,
  onChangeText,
  onSend,
  onAttach,
  files,
  onRemoveFile,
  busy,
  placeholder,
}: ComposerProps) {
  const colors = useColors();
  const canSend = !busy && (value.trim().length > 0 || files.length > 0);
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
      {files.length > 0 ? (
        <View style={styles.files}>
          {files.map((name, index) => (
            <View
              key={`${index}-${name}`}
              style={[styles.file, { backgroundColor: colors.borderLight }]}
            >
              <Feather name="file-text" size={14} color={colors.text} />
              <Text numberOfLines={1} style={[styles.fileName, { color: colors.text }]}>
                {name}
              </Text>
              <Pressable
                onPress={() => onRemoveFile(index)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={`Tirar ${name}`}
                hitSlop={8}
                style={styles.remove}
              >
                <Feather name="x" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.row}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    gap: spacing.sm,
    padding: 6,
    borderWidth: 1,
    borderRadius: radius.xl + 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  files: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.xs,
  },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.full,
    paddingLeft: spacing.sm + 2,
    paddingRight: spacing.xs,
    height: 32,
    maxWidth: '100%',
  },
  fileName: {
    flexShrink: 1,
    maxWidth: 180,
    fontSize: 13,
  },
  remove: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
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
