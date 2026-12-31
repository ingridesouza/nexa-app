import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { contentFrame, radius, spacing } from '../theme/tokens';
import type { Category } from '../types/finance';
import {
  formatCurrencyBRLFromCents,
  typedCents,
} from '../utils/formatCurrencyBRL';
import { GhostButton } from './GhostButton';
import { PrimaryButton } from './PrimaryButton';

export type LimitDraft = { categoryId: string | null; cents: number };

type Props = {
  draft: LimitDraft | null;
  categories: Category[];
  saving: boolean;
  error: string;
  onSave: (categoryId: string, cents: number) => void;
  onClose: () => void;
};

/** Bottom sheet to set the monthly limit of one category. */
export function LimitSheet({ draft, categories, saving, error, onSave, onClose }: Props) {
  const colors = useColors();
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [cents, setCents] = useState(0);

  useEffect(() => {
    setCategoryId(draft?.categoryId ?? null);
    setCents(draft?.cents ?? 0);
  }, [draft]);

  return (
    <Modal visible={!!draft} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.overlay, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <Text style={[styles.title, { color: colors.text }]}>Limite do mês</Text>

          <ScrollView style={styles.options} contentContainerStyle={styles.chips}>
            {categories.map((category) => {
              const active = category.id === categoryId;
              return (
                <Pressable
                  key={category.id}
                  onPress={() => setCategoryId(category.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? colors.primary : colors.inputBackground },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? colors.surface : colors.text }]}>
                    {category.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <TextInput
            value={formatCurrencyBRLFromCents(cents)}
            onChangeText={(value) => setCents(typedCents(value, cents, formatCurrencyBRLFromCents(cents)))}
            keyboardType="number-pad"
            accessibilityLabel="Valor do limite"
            style={[styles.input, { color: colors.text, backgroundColor: colors.inputBackground }]}
          />

          {error ? (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {error}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <PrimaryButton
              label={saving ? 'Salvando...' : 'Salvar limite'}
              disabled={saving || !categoryId || cents <= 0}
              onPress={() => categoryId && onSave(categoryId, cents)}
            />
            <GhostButton label="Cancelar" tone="muted" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  sheet: {
    ...contentFrame,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  options: {
    maxHeight: 180,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    minHeight: 40,
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    borderRadius: radius.lg,
    padding: spacing.md,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  actions: {
    gap: spacing.sm,
  },
});
