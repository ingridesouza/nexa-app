import { useMutation, useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { checkDecision, fetchCategories } from '../services/finance';
import type { Category, DecisionResponse } from '../types/finance';
import { colors, radius, spacing } from '../theme/tokens';


export function DecisionScreen() {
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
    <Screen scroll contentStyle={styles.container}>
      <SectionHeader
        title="Modo decisao"
        subtitle="Uma resposta direta para o que voce quer fazer."
      />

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

      <Card style={styles.selectCard}>
        <Pressable style={styles.select} onPress={() => setShowModal(true)}>
          <Text style={styles.selectLabel}>Categoria (opcional)</Text>
          <Text style={styles.selectValue}>{category?.name ?? 'Sem categoria'}</Text>
        </Pressable>
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <PrimaryButton label="Verificar" onPress={handleCheck} disabled={mutation.isPending} />

      {result ? (
        <Card style={styles.resultCard}>
          <Text style={styles.resultTitle}>{result.title}</Text>
          <Text style={styles.resultMessage}>{result.message}</Text>
          <Text style={styles.resultContext}>Valor analisado: R$ {amount || '0,00'}</Text>
        </Card>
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
  selectCard: {
    gap: spacing.sm,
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
  resultCard: {
    gap: spacing.sm,
  },
  resultTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  resultMessage: {
    color: colors.muted,
    fontSize: 16,
  },
  resultContext: {
    color: colors.muted,
    fontSize: 13,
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
