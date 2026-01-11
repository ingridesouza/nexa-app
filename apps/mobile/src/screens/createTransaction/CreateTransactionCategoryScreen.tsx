import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressDots } from '../../components/ProgressDots';
import { Screen } from '../../components/Screen';
import { useCreateTransactionFlow } from '../../contexts/CreateTransactionFlowContext';
import type { CreateTransactionFlowParamList } from '../../navigation/CreateTransactionFlow';
import { fetchCategories } from '../../services/finance';
import { colors, radius, spacing } from '../../theme/tokens';
import { formatCurrencyBRLFromCents } from '../../utils/formatCurrencyBRL';

export function CreateTransactionCategoryScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CreateTransactionFlowParamList>>();
  const { state, setCategory } = useCreateTransactionFlow();

  const categoriesQuery = useQuery({
    queryKey: ['categories', state.kind],
    queryFn: () => fetchCategories(state.kind),
  });

  const categories = categoriesQuery.data ?? [];

  return (
    <Screen
      scroll
      contentStyle={styles.screen}
      gradientColors={['#ffffff', '#f1ecff']}
      gradientStart={{ x: 0.5, y: 0 }}
      gradientEnd={{ x: 0.5, y: 1 }}
    >
      <View style={styles.topBar}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialIcons name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Categoria</Text>
        <View style={styles.backPlaceholder} />
      </View>

      <ProgressDots total={3} activeIndex={1} style={styles.progress} />

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Valor</Text>
        <Text style={styles.summaryValue}>{formatCurrencyBRLFromCents(state.amountCents)}</Text>
      </View>

      <Text style={styles.sectionTitle}>Escolha uma categoria</Text>

      <View style={styles.list}>
        <Pressable
          style={[
            styles.categoryItem,
            state.category === null && styles.categoryItemActive,
          ]}
          onPress={() => setCategory(null)}
        >
          <Text
            style={[styles.categoryText, state.category === null && styles.categoryTextActive]}
          >
            Sem categoria
          </Text>
        </Pressable>

        {categoriesQuery.isLoading ? (
          <Text style={styles.helper}>Carregando categorias...</Text>
        ) : null}
        {categoriesQuery.isError ? (
          <Text style={styles.error}>Não foi possível carregar as categorias.</Text>
        ) : null}

        {categories.map((category) => (
          <Pressable
            key={category.id}
            style={[
              styles.categoryItem,
              state.category?.id === category.id && styles.categoryItemActive,
            ]}
            onPress={() => setCategory(category)}
          >
            <Text
              style={[
                styles.categoryText,
                state.category?.id === category.id && styles.categoryTextActive,
              ]}
            >
              {category.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <Card style={styles.footerCard}>
        <PrimaryButton
          label="Continuar"
          onPress={() => navigation.navigate('CreateTransactionDetails')}
          accessibilityLabel="Continuar para detalhes da transação"
          gradientColors={[colors.primary, colors.primary]}
          pressScale={0.98}
          rightIcon={<MaterialIcons name="arrow-forward" size={18} color="#fff" />}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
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
  summary: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  list: {
    gap: spacing.sm,
  },
  categoryItem: {
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  categoryItemActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(67, 56, 202, 0.08)',
  },
  categoryText: {
    color: colors.text,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  helper: {
    color: colors.muted,
    fontSize: 13,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  footerCard: {
    marginTop: spacing.sm,
  },
});
