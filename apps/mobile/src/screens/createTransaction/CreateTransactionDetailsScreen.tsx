import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

import { Card } from '../../components/Card';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressDots } from '../../components/ProgressDots';
import { Screen } from '../../components/Screen';
import { useCreateTransactionFlow } from '../../contexts/CreateTransactionFlowContext';
import type { CreateTransactionFlowParamList } from '../../navigation/CreateTransactionFlow';
import { createTransaction } from '../../services/finance';
import { colors, radius, spacing } from '../../theme/tokens';
import { formatCurrencyBRLFromCents } from '../../utils/formatCurrencyBRL';

export function CreateTransactionDetailsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CreateTransactionFlowParamList>>();
  const queryClient = useQueryClient();
  const { state, setDateText, setNote, reset } = useCreateTransactionFlow();
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: createTransaction,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['transactions'] });
      await queryClient.invalidateQueries({ queryKey: ['summary'] });
      reset();
      const parent = navigation.getParent();
      if (parent) {
        parent.goBack();
        return;
      }
      navigation.goBack();
    },
    onError: () => {
      setError('Não foi possível salvar a movimentação.');
    },
  });

  const handleSave = () => {
    setError('');
    if (state.amountCents <= 0) {
      setError('Informe um valor válido.');
      return;
    }

    let occurred_at: string | undefined;
    if (state.dateText.trim()) {
      const parts = state.dateText.trim().split('-');
      if (parts.length !== 3) {
        setError('Data inválida. Use AAAA-MM-DD.');
        return;
      }
      const [year, month, day] = parts.map((item) => Number(item));
      if (!year || !month || !day) {
        setError('Data inválida. Use AAAA-MM-DD.');
        return;
      }
      const date = new Date(year, month - 1, day, 12, 0, 0);
      if (Number.isNaN(date.getTime())) {
        setError('Data inválida. Use AAAA-MM-DD.');
        return;
      }
      occurred_at = date.toISOString();
    }

    const amount = (state.amountCents / 100).toFixed(2);

    mutation.mutate({
      kind: state.kind,
      amount,
      category: state.category?.id ?? null,
      occurred_at,
      note: state.note.trim() || undefined,
    });
  };

  return (
    <Screen
      scroll
      contentStyle={styles.screen}
      gradientColors={['#ffffff', '#f1ecff']}
      gradientStart={{ x: 0.5, y: 0 }}
      gradientEnd={{ x: 0.5, y: 1 }}
      keyboardAvoiding
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.content}>
          <View style={styles.topBar}>
            <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
              <MaterialIcons name="chevron-left" size={24} color={colors.text} />
            </Pressable>
            <Text style={styles.title}>Detalhes</Text>
            <View style={styles.backPlaceholder} />
          </View>

          <ProgressDots total={3} activeIndex={2} style={styles.progress} />

          <Card style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Resumo</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Valor</Text>
              <Text style={styles.summaryValue}>{formatCurrencyBRLFromCents(state.amountCents)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Categoria</Text>
              <Text style={styles.summaryValue}>{state.category?.name ?? 'Sem categoria'}</Text>
            </View>
          </Card>

          <Card style={styles.formCard}>
            <Text style={styles.inputLabel}>Data (opcional)</Text>
            <TextInput
              style={styles.input}
              placeholder="AAAA-MM-DD"
              placeholderTextColor={colors.muted}
              value={state.dateText}
              onChangeText={setDateText}
              keyboardType="numbers-and-punctuation"
            />

            <Text style={styles.inputLabel}>Observação (opcional)</Text>
            <TextInput
              style={[styles.input, styles.inputNote]}
              placeholder="Ex: almoço, mercado, uber"
              placeholderTextColor={colors.muted}
              value={state.note}
              onChangeText={setNote}
              multiline
            />
          </Card>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PrimaryButton
            label="Salvar movimentação"
            onPress={handleSave}
            accessibilityLabel="Salvar movimentação"
            disabled={mutation.isPending}
            gradientColors={[colors.primary, colors.primary]}
            pressScale={0.98}
            rightIcon={<MaterialIcons name="check" size={18} color="#fff" />}
          />
        </View>
      </TouchableWithoutFeedback>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  content: {
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  progress: {
    marginTop: spacing.sm,
  },
  summaryCard: {
    gap: spacing.sm,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 13,
  },
  summaryValue: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
  formCard: {
    gap: spacing.sm,
  },
  inputLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: colors.muted,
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
  inputNote: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
});
