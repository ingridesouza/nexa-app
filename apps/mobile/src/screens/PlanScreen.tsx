import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchBudgetProgress } from '../services/finance';
import { colors, radius, spacing } from '../theme/tokens';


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
  const totals = progressQuery.data?.totals;
  const visibleCategories = useMemo(() => {
    if (showAll) {
      return categories;
    }
    return categories.slice(0, 3);
  }, [categories, showAll]);

  const percentUsed = totals?.limit && Number(totals.limit) > 0
    ? Math.round((Number(totals.spent) / Number(totals.limit)) * 100)
    : null;

  return (
    <Screen scroll contentStyle={styles.container}>
      <SectionHeader
        title="Planejar"
        subtitle="Um limite claro deixa tudo mais leve."
      />

      {progressQuery.isLoading ? (
        <Text style={styles.helper}>Carregando progresso...</Text>
      ) : null}

      {progressQuery.isError ? (
        <Text style={styles.error}>Nao foi possivel carregar os dados.</Text>
      ) : null}

      <Card style={styles.insightCard}>
        <Text style={styles.insightLabel}>Insight do mes</Text>
        {percentUsed !== null ? (
          <>
            <Text style={styles.insightTitle}>Voce ja usou {percentUsed}%</Text>
            <Text style={styles.insightSubtitle}>
              R$ {totals?.spent} de R$ {totals?.limit}
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.insightTitle}>Defina limites para acompanhar</Text>
            <Text style={styles.insightSubtitle}>Em poucos minutos voce organiza seu mes.</Text>
          </>
        )}
      </Card>

      {categories.length === 0 && !progressQuery.isLoading ? (
        <Text style={styles.empty}>Nenhum limite definido para este mes.</Text>
      ) : null}

      <SectionHeader
        title="Categorias"
        subtitle="Voce ja usou..."
        actionLabel={categories.length > 3 ? (showAll ? 'Ver menos' : 'Ver todas') : undefined}
        onPress={categories.length > 3 ? () => setShowAll((prev) => !prev) : undefined}
      />

      <View style={styles.cards}>
        {visibleCategories.map((item) => (
          <Card key={item.category_id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardPercent}>Voce ja usou {item.percent_used}%</Text>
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
          </Card>
        ))}
      </View>

      <PrimaryButton
        label="Definir limites"
        onPress={() => navigation.navigate('SetBudget')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  helper: {
    color: colors.muted,
  },
  error: {
    color: colors.danger,
  },
  empty: {
    color: colors.muted,
  },
  insightCard: {
    gap: spacing.xs,
  },
  insightLabel: {
    color: colors.muted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  insightTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  },
  insightSubtitle: {
    color: colors.muted,
  },
  cards: {
    gap: spacing.md,
  },
  card: {
    gap: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  cardPercent: {
    color: colors.muted,
    fontWeight: '600',
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
  },
  cardAmount: {
    color: colors.text,
    fontWeight: '600',
  },
});
