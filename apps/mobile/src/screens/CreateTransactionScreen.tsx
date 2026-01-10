import { useNavigation, useRoute } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import type { AppStackParamList } from '../navigation/AppStack';
import { createTransaction, fetchCategories } from '../services/finance';
import type { Category } from '../types/finance';
import { colors, radius, spacing } from '../theme/tokens';


type RouteParams = AppStackParamList['CreateTransaction'];

export function CreateTransactionScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const params = route.params as RouteParams | undefined;
  const queryClient = useQueryClient();

  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState<'INCOME' | 'EXPENSE'>(params?.kind ?? 'EXPENSE');
  const [category, setCategory] = useState<Category | null>(null);
  const [dateText, setDateText] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['categories', kind],
    queryFn: () => fetchCategories(kind),
  });

  const categories = categoriesQuery.data ?? [];

  const selectedCategoryLabel = category?.name ?? 'Sem categoria';

  const mutation = useMutation({
    mutationFn: createTransaction,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['transactions'] });
      await queryClient.invalidateQueries({ queryKey: ['summary'] });
      navigation.goBack();
    },
    onError: () => {
      setError('Nao foi possivel salvar a movimentacao.');
    },
  });

  const handleSubmit = () => {
    setError('');
    if (!amount.trim()) {
      setError('Informe um valor.');
      return;
    }

    let occurred_at: string | undefined;
    if (dateText.trim()) {
      const parts = dateText.trim().split('-');
      if (parts.length !== 3) {
        setError('Data invalida. Use AAAA-MM-DD.');
        return;
      }
      const [year, month, day] = parts.map((item) => Number(item));
      if (!year || !month || !day) {
        setError('Data invalida. Use AAAA-MM-DD.');
        return;
      }
      const date = new Date(year, month - 1, day, 12, 0, 0);
      if (Number.isNaN(date.getTime())) {
        setError('Data invalida. Use AAAA-MM-DD.');
        return;
      }
      occurred_at = date.toISOString();
    }

    mutation.mutate({
      kind,
      amount: amount.replace(',', '.'),
      category: category?.id ?? null,
      occurred_at,
      note: note.trim() || undefined,
    });
  };

  const toggleKind = (value: 'INCOME' | 'EXPENSE') => {
    setKind(value);
    setCategory(null);
  };

  const modalContent = useMemo(() => {
    if (categoriesQuery.isLoading) {
      return <Text style={styles.modalText}>Carregando categorias...</Text>;
    }
    if (categories.length === 0) {
      return <Text style={styles.modalText}>Nenhuma categoria encontrada.</Text>;
    }
    return categories.map((item) => (
      <Pressable
        key={item.id}
        style={styles.modalItem}
        onPress={() => {
          setCategory(item);
          setShowModal(false);
        }}
      >
        <Text style={styles.modalText}>{item.name}</Text>
      </Pressable>
    ));
  }, [categories, categoriesQuery.isLoading]);

  return (
    <Screen scroll contentStyle={styles.container}>
      <Card style={styles.amountCard}>
        <Text style={styles.amountLabel}>Valor</Text>
        <TextInput
          style={styles.amountInput}
          placeholder="0,00"
          placeholderTextColor={colors.muted}
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
        <Text style={styles.amountHelp}>Use ponto ou virgula.</Text>
      </Card>

      <View style={styles.segmented}>
        <Pressable
          style={[styles.segmentButton, kind === 'EXPENSE' && styles.segmentActive]}
          onPress={() => toggleKind('EXPENSE')}
        >
          <Text style={[styles.segmentText, kind === 'EXPENSE' && styles.segmentTextActive]}>
            Saida
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentButton, kind === 'INCOME' && styles.segmentActive]}
          onPress={() => toggleKind('INCOME')}
        >
          <Text style={[styles.segmentText, kind === 'INCOME' && styles.segmentTextActive]}>
            Entrada
          </Text>
        </Pressable>
      </View>

      <Card style={styles.detailsCard}>
        <Pressable style={styles.select} onPress={() => setShowModal(true)}>
          <Text style={styles.selectLabel}>Categoria</Text>
          <Text style={styles.selectValue}>{selectedCategoryLabel}</Text>
        </Pressable>

        <TextInput
          style={styles.input}
          placeholder="Data (AAAA-MM-DD)"
          placeholderTextColor={colors.muted}
          value={dateText}
          onChangeText={setDateText}
        />

        <TextInput
          style={styles.input}
          placeholder="Observacao (opcional)"
          placeholderTextColor={colors.muted}
          value={note}
          onChangeText={setNote}
        />
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <PrimaryButton label="Salvar movimentacao" onPress={handleSubmit} disabled={mutation.isPending} />

      <Modal visible={showModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Selecione a categoria</Text>
            <Pressable
              style={styles.modalItem}
              onPress={() => {
                setCategory(null);
                setShowModal(false);
              }}
            >
              <Text style={styles.modalText}>Sem categoria</Text>
            </Pressable>
            {modalContent}
            <Pressable style={styles.modalClose} onPress={() => setShowModal(false)}>
              <Text style={styles.modalCloseText}>Fechar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  amountCard: {
    gap: spacing.sm,
  },
  amountLabel: {
    color: colors.muted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  amountInput: {
    fontSize: 36,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.sm,
  },
  amountHelp: {
    color: colors.muted,
    fontSize: 12,
  },
  segmented: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  segmentActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    color: colors.primary,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#fff',
  },
  detailsCard: {
    gap: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
    backgroundColor: '#f8fafc',
  },
  select: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    backgroundColor: '#f8fafc',
  },
  selectLabel: {
    fontSize: 12,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  selectValue: {
    fontSize: 16,
    color: colors.text,
  },
  error: {
    color: colors.danger,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  modalItem: {
    paddingVertical: spacing.sm,
  },
  modalText: {
    fontSize: 15,
    color: colors.text,
  },
  modalClose: {
    alignSelf: 'flex-end',
  },
  modalCloseText: {
    color: colors.primary,
    fontWeight: '600',
  },
});
