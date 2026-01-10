import { useNavigation, useRoute } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { AppStackParamList } from '../navigation/AppStack';
import { createTransaction, fetchCategories } from '../services/finance';
import type { Category } from '../types/finance';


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
    <View style={styles.container}>
      <Text style={styles.title}>Nova movimentacao</Text>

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

      <TextInput
        style={styles.input}
        placeholder="Valor (ex: 150.00)"
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
      />

      <Pressable style={styles.select} onPress={() => setShowModal(true)}>
        <Text style={styles.selectLabel}>Categoria</Text>
        <Text style={styles.selectValue}>{selectedCategoryLabel}</Text>
      </Pressable>

      <TextInput
        style={styles.input}
        placeholder="Data (AAAA-MM-DD)"
        value={dateText}
        onChangeText={setDateText}
      />

      <TextInput
        style={styles.input}
        placeholder="Observacao (opcional)"
        value={note}
        onChangeText={setNote}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={[styles.submitButton, mutation.isPending && styles.submitDisabled]}
        onPress={handleSubmit}
        disabled={mutation.isPending}
      >
        <Text style={styles.submitText}>Salvar</Text>
      </Pressable>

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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 12,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 4,
  },
  segmented: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5f5',
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: '#1e3a8a',
    borderColor: '#1e3a8a',
  },
  segmentText: {
    color: '#1e3a8a',
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#fff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
  },
  select: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    gap: 6,
  },
  selectLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  selectValue: {
    fontSize: 16,
  },
  submitButton: {
    backgroundColor: '#1e40af',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitText: {
    color: '#fff',
    fontWeight: '600',
  },
  error: {
    color: '#b91c1c',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalItem: {
    paddingVertical: 10,
  },
  modalText: {
    fontSize: 15,
  },
  modalClose: {
    alignSelf: 'flex-end',
  },
  modalCloseText: {
    color: '#1e3a8a',
    fontWeight: '600',
  },
});
