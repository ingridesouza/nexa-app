import { useMutation, useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { checkDecision, fetchCategories } from '../services/finance';
import type { Category, DecisionResponse } from '../types/finance';

export function LearnScreen() {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [result, setResult] = useState<DecisionResponse | null>(null);
  const [error, setError] = useState('');

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'EXPENSE'],
    queryFn: () => fetchCategories('EXPENSE'),
  });

  const categories = categoriesQuery.data ?? [];

  const mutation = useMutation({
    mutationFn: checkDecision,
    onSuccess: (data) => {
      setResult(data);
    },
    onError: () => {
      setError('Nao foi possivel verificar agora.');
    },
  });

  const handleCheck = () => {
    setError('');
    setResult(null);
    if (!amount.trim()) {
      setError('Informe um valor.');
      return;
    }
    mutation.mutate({
      amount: amount.replace(',', '.'),
      category_id: category?.id ?? null,
    });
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
      <Text style={styles.title}>Modo decisao</Text>
      <Text style={styles.subtitle}>Veja se cabe no seu mes.</Text>

      <TextInput
        style={styles.input}
        placeholder="Valor (ex: 79.90)"
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
      />

      <Pressable style={styles.select} onPress={() => setShowModal(true)}>
        <Text style={styles.selectLabel}>Categoria (opcional)</Text>
        <Text style={styles.selectValue}>{category?.name ?? 'Sem categoria'}</Text>
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={[styles.primaryButton, mutation.isPending && styles.primaryDisabled]}
        onPress={handleCheck}
        disabled={mutation.isPending}
      >
        <Text style={styles.primaryText}>Verificar</Text>
      </Pressable>

      {result ? (
        <View style={styles.resultCard}>
          <Text style={styles.resultTitle}>{result.title}</Text>
          <Text style={styles.resultMessage}>{result.message}</Text>
        </View>
      ) : null}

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
  },
  subtitle: {
    color: '#475569',
    marginBottom: 8,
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
  primaryButton: {
    backgroundColor: '#1e3a8a',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryDisabled: {
    opacity: 0.6,
  },
  primaryText: {
    color: '#fff',
    fontWeight: '600',
  },
  resultCard: {
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    gap: 6,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  resultMessage: {
    color: '#475569',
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
