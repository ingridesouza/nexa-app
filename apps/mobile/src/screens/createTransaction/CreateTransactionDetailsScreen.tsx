import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';

import { Card } from '../../components/Card';
import { DismissKeyboardView } from '../../components/DismissKeyboardView';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { useCreateTransactionFlow } from '../../contexts/CreateTransactionFlowContext';
import { useColors } from '../../contexts/ThemeContext';
import type { CreateTransactionFlowParamList } from '../../navigation/CreateTransactionFlow';
import { createTransaction } from '../../services/finance';
import { duplicateNotice } from '../../utils/duplicateNotice';
import { radius, spacing } from '../../theme/tokens';
import { formatCurrencyBRLFromCents } from '../../utils/formatCurrencyBRL';
import { useToast } from '../../contexts/ToastContext';

export function CreateTransactionDetailsScreen() {
  const colors = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<CreateTransactionFlowParamList>>();
  const queryClient = useQueryClient();
  const { state, setDateText, setNote, reset } = useCreateTransactionFlow();
  const [error, setError] = useState('');
  const [repeated, setRepeated] = useState('');

  const toast = useToast();
  const mutation = useMutation({
    mutationFn: createTransaction,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['transactions'] });
      await queryClient.invalidateQueries({ queryKey: ['summary'] });
      await queryClient.invalidateQueries({ queryKey: ['insights'] });
      reset();
      toast('Movimentação registrada.');
      const parent = navigation.getParent();
      if (parent) {
        parent.goBack();
        return;
      }
      navigation.goBack();
    },
    onError: (failure) => {
      const notice = duplicateNotice(failure);
      if (notice) {
        setRepeated(notice);
        return;
      }
      setError('Não foi possível salvar a movimentação.');
    },
  });

  const handleSave = () => {
    setError('');
    setRepeated('');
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
      // The button says so once the warning is on screen.
      confirm_duplicate: !!repeated,
    });
  };

  return (
    <Screen scroll contentStyle={styles.screen} keyboardAvoiding>
      <DismissKeyboardView>
        <View style={styles.content}>
          <View style={styles.topBar}>
            <Pressable
              style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => navigation.goBack()}
            >
              <MaterialIcons name="chevron-left" size={24} color={colors.text} />
            </Pressable>
            <Text style={[styles.title, { color: colors.text }]}>Detalhes</Text>
            <View style={styles.backPlaceholder} />
          </View>

          <View style={styles.progress}>
            <ProgressBar progress={3 / 3} />
          </View>

          <Card style={styles.summaryCard}>
            <Text style={[styles.summaryTitle, { color: colors.text }]}>Resumo</Text>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Valor</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrencyBRLFromCents(state.amountCents)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Categoria</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{state.category?.name ?? 'Sem categoria'}</Text>
            </View>
          </Card>

          <Card style={styles.formCard}>
            <Text style={[styles.inputLabel, { color: colors.muted }]}>Data (opcional)</Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground },
              ]}
              placeholder="AAAA-MM-DD"
              placeholderTextColor={colors.muted}
              value={state.dateText}
              onChangeText={setDateText}
              keyboardType="numbers-and-punctuation"
            />

            <Text style={[styles.inputLabel, { color: colors.muted }]}>Observação (opcional)</Text>
            <TextInput
              style={[
                styles.input,
                styles.inputNote,
                { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground },
              ]}
              placeholder="Ex: almoço, mercado, uber"
              placeholderTextColor={colors.muted}
              value={state.note}
              onChangeText={setNote}
              multiline
            />
          </Card>

          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

          {repeated ? (
            <Text accessibilityRole="alert" style={[styles.error, { color: colors.warning }]}>
              {repeated} Se for outra, toque em salvar mesmo assim.
            </Text>
          ) : null}

          <PrimaryButton
            label={repeated ? 'Salvar mesmo assim' : 'Salvar movimentação'}
            onPress={handleSave}
            accessibilityLabel="Salvar movimentação"
            disabled={mutation.isPending}
            gradientColors={[colors.primary, colors.primaryLight]}
            pressScale={0.98}
            rightIcon={<MaterialIcons name="check" size={18} color="#fff" />}
          />
        </View>
      </DismissKeyboardView>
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
    borderWidth: 1,
  },
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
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
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryValue: {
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
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
  },
  inputNote: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  error: {
    fontSize: 13,
  },
});
