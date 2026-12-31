import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../components/Text';

import { Card } from '../components/Card';
import { HeroBand, useOnBand } from '../components/insights/HeroBand';
import { PageHeader } from '../components/PageHeader';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { useColors } from '../contexts/ThemeContext';
import { useInsights } from '../hooks/useInsights';
import { checkDecision, fetchCategories } from '../services/finance';
import type { Category, DecisionResponse } from '../types/finance';
import { contentFrame, radius, spacing, withAlpha } from '../theme/tokens';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { monthName } from '../utils/month';

const QUICK_AMOUNTS = [50, 100, 200, 500];

export function DecisionScreen() {
  const colors = useColors();
  const onBand = useOnBand();
  const navigation = useNavigation();
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [result, setResult] = useState<DecisionResponse | null>(null);
  const [error, setError] = useState('');
  const insights = useInsights().data;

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
      setError('Não foi possível verificar agora.');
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
      return <Text style={[styles.modalText, { color: colors.text }]}>Carregando categorias...</Text>;
    }
    if (categories.length === 0) {
      return <Text style={[styles.modalText, { color: colors.text }]}>Nenhuma categoria encontrada.</Text>;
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
        <Text style={[styles.modalText, { color: colors.text }]}>{item.name}</Text>
      </Pressable>
    ));
  }, [categories, categoriesQuery.isLoading, colors.text]);

  return (
    <Screen scroll contentStyle={styles.container}>
      <PageHeader title="Posso gastar?" onBack={() => navigation.goBack()} />

      {insights && insights.months.length > 0 ? (
        <HeroBand>
          <Text style={[styles.bandLabel, { color: onBand.muted }]}>
            {Number(insights.net_total) < 0 ? 'Faltou' : 'Sobrou'} em {monthName(insights.month)}
          </Text>
          <Text style={[styles.bandValue, { color: onBand.text }]}>
            {formatCurrencyBRL(Math.abs(Number(insights.net_total)))}
          </Text>
          <Text style={[styles.bandLabel, { color: onBand.muted }]}>
            Saíram {formatCurrencyBRL(insights.expense_total)} no mês.
          </Text>
        </HeroBand>
      ) : null}

      <Card style={styles.amountCard}>
        <Text style={[styles.amountLabel, { color: colors.muted }]}>Valor</Text>
        <TextInput
          style={[styles.amountInput, { color: colors.text, borderBottomColor: colors.border }]}
          placeholder="0,00"
          placeholderTextColor={colors.muted}
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
        <View style={styles.quick}>
          {QUICK_AMOUNTS.map((value) => (
            <Pressable
              key={value}
              onPress={() => setAmount(String(value))}
              accessibilityRole="button"
              style={[styles.quickChip, { backgroundColor: withAlpha(colors.primary, 0.08) }]}
            >
              <Text style={[styles.quickText, { color: colors.primary }]}>R$ {value}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={styles.selectCard}>
        <Pressable
          style={[styles.select, { borderColor: colors.border, backgroundColor: colors.inputBackground }]}
          onPress={() => setShowModal(true)}
        >
          <Text style={[styles.selectLabel, { color: colors.muted }]}>Categoria (opcional)</Text>
          <Text style={[styles.selectValue, { color: colors.text }]}>{category?.name ?? 'Sem categoria'}</Text>
        </Pressable>
      </Card>

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <PrimaryButton label="Verificar" onPress={handleCheck} disabled={mutation.isPending} />

      {result ? (
        <Card style={styles.resultCard}>
          <Text style={[styles.resultTitle, { color: colors.text }]}>{result.title}</Text>
          <Text style={[styles.resultMessage, { color: colors.muted }]}>{result.message}</Text>
          <Text style={[styles.resultContext, { color: colors.muted }]}>Valor analisado: R$ {amount || '0,00'}</Text>
        </Card>
      ) : null}

      <Modal visible={showModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Selecione a categoria</Text>
            <Pressable
              style={styles.modalItem}
              onPress={() => {
                setCategory(null);
                setShowModal(false);
              }}
            >
              <Text style={[styles.modalText, { color: colors.text }]}>Sem categoria</Text>
            </Pressable>
            {modalContent}
            <Pressable style={styles.modalClose} onPress={() => setShowModal(false)}>
              <Text style={[styles.modalCloseText, { color: colors.primary }]}>Fechar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bandLabel: {
    fontSize: 14,
  },
  bandValue: {
    fontSize: 32,
    fontWeight: '800',
  },
  quick: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickText: {
    fontSize: 13,
    fontWeight: '700',
  },
  container: {
    gap: spacing.lg,
  },
  amountCard: {
    gap: spacing.sm,
  },
  amountLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  amountInput: {
    fontSize: 36,
    fontWeight: '600',
    textAlign: 'center',
    borderBottomWidth: 1,
    paddingVertical: spacing.sm,
  },
  amountHelp: {
    fontSize: 12,
  },
  selectCard: {
    gap: spacing.sm,
  },
  select: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  selectLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  selectValue: {
    fontSize: 16,
  },
  error: {},
  resultCard: {
    gap: spacing.sm,
  },
  resultTitle: {
    fontSize: 26,
    fontWeight: '700',
  },
  resultMessage: {
    fontSize: 16,
  },
  resultContext: {
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    ...contentFrame,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalItem: {
    paddingVertical: spacing.sm,
  },
  modalText: {
    fontSize: 15,
  },
  modalClose: {
    alignSelf: 'flex-end',
  },
  modalCloseText: {
    fontWeight: '600',
  },
});
