import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { colors, radius, shadow, spacing } from '../theme/tokens';

type TransactionsSearchBarProps = {
  value: string;
  onChangeText: (value: string) => void;
};

export function TransactionsSearchBar({ value, onChangeText }: TransactionsSearchBarProps) {
  return (
    <View style={styles.container}>
      <MaterialIcons name="search" size={18} color={colors.muted} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder="O que você está procurando?"
        placeholderTextColor="rgba(100, 116, 139, 0.7)"
        returnKeyType="search"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.18)',
    shadowColor: shadow.card.shadowColor,
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
});
