import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AppStackParamList } from '../navigation/AppStack';
import { fetchBudgetProgress } from '../services/finance';


function getCurrentMonth(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${today.getFullYear()}-${month}`;
}

export function PlanScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const [showAll, setShowAll] = useState(false);
  const month = getCurrentMonth();

  const progressQuery = useQuery({
    queryKey: ['budgets-progress', month],
    queryFn: () => fetchBudgetProgress(month),
  });

  const categories = progressQuery.data?.categories ?? [];
  const visibleCategories = useMemo(() => {
    if (showAll) {
      return categories;
    }
    return categories.slice(0, 3);
  }, [categories, showAll]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Planejar</Text>

      {progressQuery.isLoading ? (
        <Text style={styles.helper}>Carregando progresso...</Text>
      ) : null}

      {progressQuery.isError ? (
        <Text style={styles.error}>Nao foi possivel carregar os dados.</Text>
      ) : null}

      {categories.length === 0 && !progressQuery.isLoading ? (
        <Text style={styles.empty}>Nenhum limite definido para este mes.</Text>
      ) : null}

      <View style={styles.cards}>
        {visibleCategories.map((item) => (
          <View key={item.category_id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardPercent}>Usou {item.percent_used}%</Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.min(item.percent_used, 100)}%` },
                ]}
              />
            </View>
            <Text style={styles.cardAmount}>
              R$ {item.spent} / R$ {item.limit}
            </Text>
          </View>
        ))}
      </View>

      {categories.length > 3 ? (
        <Pressable style={styles.link} onPress={() => setShowAll((prev) => !prev)}>
          <Text style={styles.linkText}>{showAll ? 'Ver menos' : 'Ver todas'}</Text>
        </Pressable>
      ) : null}

      <Pressable
        style={styles.primaryButton}
        onPress={() => navigation.navigate('SetBudget')}
      >
        <Text style={styles.primaryText}>Definir limites</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 16,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  helper: {
    color: '#64748b',
  },
  error: {
    color: '#b91c1c',
  },
  empty: {
    color: '#475569',
  },
  cards: {
    gap: 12,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardPercent: {
    color: '#475569',
    fontWeight: '600',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0ea5e9',
  },
  cardAmount: {
    color: '#1f2937',
    fontWeight: '600',
  },
  link: {
    alignSelf: 'flex-start',
  },
  linkText: {
    color: '#1e3a8a',
    fontWeight: '600',
  },
  primaryButton: {
    marginTop: 'auto',
    backgroundColor: '#1e3a8a',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryText: {
    color: '#fff',
    fontWeight: '600',
  },
});
