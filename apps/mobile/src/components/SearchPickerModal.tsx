import { MaterialIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { contentFrame, fontFamily, radius, spacing } from '../theme/tokens';

export type PickerItem = {
  key: string;
  label: string;
  leading?: React.ReactNode;
  /** Shown on the right; a disabled item cannot be chosen. */
  note?: string;
  disabled?: boolean;
};

type SearchPickerModalProps = {
  visible: boolean;
  title: string;
  items: PickerItem[];
  selectedKey?: string;
  searchable?: boolean;
  onSelect: (key: string) => void;
  onClose: () => void;
};

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function SearchPickerModal({
  visible,
  title,
  items,
  selectedKey,
  searchable = true,
  onSelect,
  onClose,
}: SearchPickerModalProps) {
  const colors = useColors();
  const [query, setQuery] = useState('');
  const term = normalize(query.trim());
  const filtered = term ? items.filter((item) => normalize(item.label).includes(term)) : items;

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" style={styles.close}>
              <MaterialIcons name="close" size={24} color={colors.muted} />
            </Pressable>
          </View>
          {searchable ? (
            <TextInput
              style={[styles.search, { color: colors.text, borderColor: colors.border }]}
              placeholder="Buscar"
              placeholderTextColor={colors.muted}
              value={query}
              onChangeText={setQuery}
              accessibilityLabel="Buscar"
            />
          ) : null}
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.key}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={[styles.empty, { color: colors.muted }]}>Nada encontrado.</Text>}
            renderItem={({ item }) => (
              <Pressable
                disabled={item.disabled}
                onPress={() => {
                  onSelect(item.key);
                  close();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: item.key === selectedKey, disabled: item.disabled }}
                style={[styles.item, { borderColor: colors.borderLight }]}
              >
                {item.leading}
                <Text style={[styles.itemLabel, { color: item.disabled ? colors.placeholder : colors.text }]}>
                  {item.label}
                </Text>
                {item.note ? <Text style={[styles.note, { color: colors.muted }]}>{item.note}</Text> : null}
                {item.key === selectedKey ? (
                  <MaterialIcons name="check" size={20} color={colors.primary} />
                ) : null}
              </Pressable>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    ...contentFrame,
    height: '75%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fontFamily.heading,
    fontSize: 20,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    fontFamily: fontFamily.body,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    borderBottomWidth: 1,
  },
  itemLabel: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 16,
  },
  note: {
    fontFamily: fontFamily.body,
    fontSize: 12,
  },
  empty: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
});
