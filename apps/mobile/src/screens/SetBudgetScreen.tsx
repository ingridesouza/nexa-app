import { useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { fetchBudgets, fetchCategories, upsertBudget } from '../services/finance';
import type { Category } from '../types/finance';


function getCurrentMonth(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${today.getFullYear()}-${month}`;
}

export function SetBudgetScreen() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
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
        setError('Informe ao menos um limite valido.');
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
      navigation.goBack();
    } catch {
      setError('Nao foi possivel salvar os limites.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Definir limites</Text>
      <Text style={styles.subtitle}>Escolha os limites por categoria deste mes.</Text>

      {categories.map((category) => (
        <View key={category.id} style={styles.row}>
          <Text style={styles.rowLabel}>{category.name}</Text>
          <TextInput
            style={styles.input}
            placeholder="0.00"
            keyboardType="numeric"
            value={limits[category.id] ?? ''}
            onChangeText={(value) => handleChange(category.id, value)}
          />
        </View>
      ))}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={[styles.primaryButton, saving && styles.primaryDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        <Text style={styles.primaryText}>{saving ? 'Salvando...' : 'Salvar limites'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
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
  row: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  rowLabel: {
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5f5',
    borderRadius: 8,
    padding: 8,
  },
  error: {
    color: '#b91c1c',
  },
  primaryButton: {
    marginTop: 12,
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
});
