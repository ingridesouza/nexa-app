import { useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useToast } from '../contexts/ToastContext';
import { Text, TextInput } from '../components/Text';

import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { useColors } from '../contexts/ThemeContext';
import { fetchBudgets, fetchCategories, upsertBudget } from '../services/finance';
import { radius, spacing } from '../theme/tokens';


function getCurrentMonth(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${today.getFullYear()}-${month}`;
}

export function SetBudgetScreen() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const colors = useColors();
  const month = getCurrentMonth();

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'EXPENSE'],
    queryFn: () => fetchCategories('EXPENSE'),
  });

  const budgetsQuery = useQuery({
    queryKey: ['budgets', month],
    queryFn: () => fetchBudgets(month),
  });

  const categories = (categoriesQuery.data ?? []).filter((item) => item.is_default);
  const budgets = budgetsQuery.data ?? [];

  const initialLimits = useMemo(() => {
    const map = new Map<string, string>();
    budgets.forEach((budget) => {
      if (budget.category_id) {
        map.set(budget.category_id, budget.limit_amount);
      }
    });
    return map;
  }, [budgets]);

  const [limits, setLimits] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const next: Record<string, string> = {};
    initialLimits.forEach((value, key) => {
      next[key] = value;
    });
    setLimits(next);
  }, [initialLimits]);

  const handleChange = (categoryId: string, value: string) => {
    setLimits((prev) => ({ ...prev, [categoryId]: value }));
  };

  const toast = useToast();

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      const payloads = categories
        .map((category) => ({
          category,
          limit: limits[category.id],
        }))
        .filter(({ limit }) => limit && Number(limit.replace(',', '.')) > 0);

      if (payloads.length === 0) {
        setError('Informe ao menos um limite válido.');
        setSaving(false);
        return;
      }

      await Promise.all(
        payloads.map(({ category, limit }) =>
          upsertBudget({
            category_id: category.id,
            month,
            limit_amount: String(limit).replace(',', '.'),
          }),
        ),
      );

      await queryClient.invalidateQueries({ queryKey: ['budgets-progress', month] });
      await queryClient.invalidateQueries({ queryKey: ['budgets', month] });
      toast('Limites salvos.');
      navigation.goBack();
    } catch {
      setError('Não foi possível salvar os limites.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scroll contentStyle={styles.container}>
      <PageHeader
        onBack={() => navigation.goBack()}
        title="Definir limites"
        subtitle="Escolha limites simples para este mês."
      />

      {categories.map((category) => (
        <Card key={category.id} style={styles.row}>
          <Text style={[styles.rowLabel, { color: colors.text }]}>{category.name}</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
            placeholder="0,00"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            value={limits[category.id] ?? ''}
            onChangeText={(value) => handleChange(category.id, value)}
          />
        </Card>
      ))}

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <PrimaryButton
        label={saving ? 'Salvando...' : 'Salvar limites'}
        onPress={handleSave}
        disabled={saving}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  row: {
    gap: spacing.sm,
  },
  rowLabel: {
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    fontSize: 16,
  },
  error: {},
});
