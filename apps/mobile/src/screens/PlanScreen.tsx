import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

import { BudgetCategoryItem } from '../components/BudgetCategoryItem';
import { BudgetSummaryCard } from '../components/BudgetSummaryCard';
import { TipCard } from '../components/TipCard';
import { Screen } from '../components/Screen';
import { useBudgetProgress } from '../hooks/useBudgetProgress';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchCategories, upsertBudget } from '../services/finance';
import { upsertOfflineBudget } from '../storage/budgets';
import type { BudgetCategoryProgress, Category } from '../types/finance';
import { colors, radius, shadow, spacing } from '../theme/tokens';
import { formatCurrencyBRL, formatCurrencyBRLFromCents, parseDigitsToCents } from '../utils/formatCurrencyBRL';


const fallbackCategories: Category[] = [
  { id: 'housing', name: 'Moradia', kind: 'EXPENSE', is_default: true },
  { id: 'food', name: 'Alimentação', kind: 'EXPENSE', is_default: true },
  { id: 'transport', name: 'Transporte', kind: 'EXPENSE', is_default: true },
];

const tips = [
  'Defina limites realistas e ajuste no fim da semana.',
  'Categorias pequenas também merecem atenção. Somadas, fazem diferença.',
  'Use o planejado como guia, não como pressão.',
];

const toNumber = (value?: string) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getDailyTip = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const day = Math.floor(diff / (1000 * 60 * 60 * 24));
  return tips[day % tips.length];
};

const getCategoryStyle = (category: BudgetCategoryProgress, index: number) => {
  const normalized = category.name.toLowerCase();
  if (normalized.includes('moradia')) {
    return { accent: '#2563eb', icon: 'home' as const };
  }
  if (normalized.includes('aliment')) {
    return { accent: '#7c3aed', icon: 'restaurant' as const };
  }
  if (normalized.includes('transp')) {
    return { accent: '#16a34a', icon: 'directions-car' as const };
  }
  const palette = ['#6366f1', '#0ea5e9', '#f97316', '#10b981'];
  return { accent: palette[index % palette.length], icon: 'category' as const };
};

function getCurrentMonth(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${today.getFullYear()}-${month}`;
}

export function PlanScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const [showAll, setShowAll] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [limitCents, setLimitCents] = useState(0);
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const month = getCurrentMonth();

  const progressQuery = useBudgetProgress(month);
  const categoriesQuery = useQuery({
    queryKey: ['categories', 'EXPENSE'],
    queryFn: async () => {
      try {
        return await fetchCategories('EXPENSE');
      } catch {
        return fallbackCategories;
      }
    },
  });

  const data = progressQuery.data;
  const categories = data?.categories ?? [];
  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => (b.percent_used ?? 0) - (a.percent_used ?? 0)),
    [categories],
  );
  const visibleCategories = showAll ? sortedCategories : sortedCategories.slice(0, 3);

  const totalLimit = toNumber(data?.totals.limit);
  const totalSpent = toNumber(data?.totals.spent);
  const percentUsed = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const summaryTitle =
    totalLimit > 0
      ? `Você já usou ${percentUsed}% do que planejou`
      : 'Defina limites para acompanhar';
  const summarySubtitle =
    totalLimit > 0
      ? `${formatCurrencyBRL(totalSpent)} de ${formatCurrencyBRL(totalLimit)}`
      : 'Adicione limites para visualizar seu progresso.';

  const dailyTip = useMemo(() => getDailyTip(), []);
  const availableCategories = categoriesQuery.data ?? fallbackCategories;
  const formattedLimit = formatCurrencyBRLFromCents(limitCents);

  useEffect(() => {
    if (showLimitModal && !selectedCategory && availableCategories.length > 0) {
      setSelectedCategory(availableCategories[0]);
    }
  }, [availableCategories, selectedCategory, showLimitModal]);

  const handleOpenModal = () => {
    setShowLimitModal(true);
    setModalError('');
  };

  const handleCloseModal = () => {
    setShowLimitModal(false);
    setShowCategoryPicker(false);
    setModalError('');
    setLimitCents(0);
  };

  const handleSaveLimit = async () => {
    if (!selectedCategory) {
      setModalError('Selecione uma categoria.');
      return;
    }
    if (limitCents <= 0) {
      setModalError('Digite um limite válido.');
      return;
    }
    setSaving(true);
    setModalError('');
    const limitAmount = (limitCents / 100).toFixed(2);
    let saved = false;
    try {
      await upsertBudget({
        category_id: selectedCategory.id,
        month,
        limit_amount: limitAmount,
      });
      saved = true;
    } catch {
      try {
        await upsertOfflineBudget({
          category_id: selectedCategory.id,
          category_name: selectedCategory.name,
          month,
          limit_amount: limitAmount,
        });
        saved = true;
      } catch {
        setModalError('Não foi possível salvar o limite.');
      }
    }
    if (saved) {
      await queryClient.invalidateQueries({ queryKey: ['budgets-progress', month] });
      handleCloseModal();
    }
    setSaving(false);
  };

  return (
    <>
      <Screen
        scroll
        contentStyle={styles.container}
        refreshControl={(
          <RefreshControl
            refreshing={progressQuery.isFetching}
            onRefresh={progressQuery.refetch}
            tintColor={colors.primary}
          />
        )}
      >
        <View style={styles.topBar}>
          <View style={styles.topBarSurface}>
            <Pressable
              accessibilityLabel="Voltar"
              style={styles.backButton}
              onPress={() => {
                if (navigation.canGoBack()) {
                  navigation.goBack();
                }
              }}
            >
              <MaterialIcons name="chevron-left" size={22} color={colors.primary} />
            </Pressable>
            <Text style={styles.topBarTitle}>Planejar</Text>
            <View style={styles.topBarSpacer} />
          </View>
        </View>

        <View style={styles.headline}>
          <Text style={styles.headlineTitle}>Seu planejamento para o mês</Text>
          <Text style={styles.headlineSubtitle}>Tudo sob controle por aqui.</Text>
        </View>

        <BudgetSummaryCard
          title={summaryTitle}
          subtitle={summarySubtitle}
          percentUsed={percentUsed}
          isLoading={progressQuery.isLoading}
        />

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Categorias</Text>
            <Text style={styles.sectionSubtitle}>Seus limites por categoria.</Text>
          </View>
          {sortedCategories.length > 3 ? (
            <Pressable
              onPress={() => setShowAll((prev) => !prev)}
              accessibilityLabel="Ver todas as categorias"
            >
              <Text style={styles.sectionAction}>{showAll ? 'Ver menos' : 'Ver todas'}</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.categories}>
          {progressQuery.isLoading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <BudgetCategoryItem
                key={`skeleton-${index}`}
                name=""
                percentUsed={0}
                spentLabel=""
                limitLabel=""
                accentColor={colors.border}
                isLoading
              />
            ))
          ) : visibleCategories.length > 0 ? (
            visibleCategories.map((category, index) => {
              const style = getCategoryStyle(category, index);
              return (
                <BudgetCategoryItem
                  key={category.category_id}
                  name={category.name}
                  percentUsed={category.percent_used}
                  spentLabel={formatCurrencyBRL(toNumber(category.spent))}
                  limitLabel={formatCurrencyBRL(toNumber(category.limit))}
                  accentColor={style.accent}
                  iconName={style.icon}
                />
              );
            })
          ) : (
            <Text style={styles.empty}>Nenhuma categoria cadastrada até agora.</Text>
          )}
        </View>

        <TipCard title="Dica do dia" body={dailyTip} />

        <Pressable
          style={styles.addCard}
          accessibilityLabel="Adicionar categoria"
          onPress={handleOpenModal}
        >
          <View style={styles.addIcon}>
            <MaterialIcons name="add" size={20} color={colors.primary} />
          </View>
          <Text style={styles.addText}>Adicionar categoria</Text>
        </Pressable>
      </Screen>

      <Modal visible={showLimitModal} transparent animationType="slide">
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.modalContainer}
            >
              <View style={styles.modalCard}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Definir limite</Text>
                  <Pressable onPress={handleCloseModal}>
                    <MaterialIcons name="close" size={20} color={colors.muted} />
                  </Pressable>
                </View>

                <Pressable
                  style={styles.select}
                  onPress={() => setShowCategoryPicker((prev) => !prev)}
                >
                  <Text style={styles.selectLabel}>Categoria</Text>
                  <View style={styles.selectRow}>
                    <Text style={styles.selectValue}>
                      {selectedCategory?.name ?? 'Selecione uma categoria'}
                    </Text>
                    <MaterialIcons name="expand-more" size={20} color={colors.muted} />
                  </View>
                </Pressable>

                {showCategoryPicker ? (
                  <View style={styles.selectList}>
                    {availableCategories.map((category) => (
                      <Pressable
                        key={category.id}
                        style={styles.selectItem}
                        onPress={() => {
                          setSelectedCategory(category);
                          setShowCategoryPicker(false);
                        }}
                      >
                        <Text style={styles.selectItemText}>{category.name}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                <Text style={styles.inputLabel}>Limite mensal</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={formattedLimit}
                  onChangeText={(value) => setLimitCents(parseDigitsToCents(value))}
                  placeholder="R$ 0,00"
                  placeholderTextColor={colors.muted}
                />

                {modalError ? <Text style={styles.error}>{modalError}</Text> : null}

                <View style={styles.modalActions}>
                  <Pressable style={styles.modalCancel} onPress={handleCloseModal}>
                    <Text style={styles.modalCancelText}>Cancelar</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.modalSave, saving && styles.modalSaveDisabled]}
                    onPress={handleSaveLimit}
                    disabled={saving}
                  >
                    <Text style={styles.modalSaveText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
                  </Pressable>
                </View>
              </View>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  topBar: {
    paddingHorizontal: spacing.lg,
  },
  topBarSurface: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
    ...shadow.card,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  topBarSpacer: {
    width: 36,
  },
  headline: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  headlineTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  headlineSubtitle: {
    fontSize: 14,
    color: colors.muted,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: colors.muted,
  },
  sectionAction: {
    color: colors.primary,
    fontWeight: '600',
  },
  categories: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  empty: {
    color: colors.muted,
    fontSize: 14,
  },
  addCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(99, 102, 241, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  addIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
  },
  addText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  select: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    backgroundColor: '#f8fafc',
    gap: spacing.xs,
  },
  selectLabel: {
    fontSize: 12,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectValue: {
    fontSize: 16,
    color: colors.text,
  },
  selectList: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    maxHeight: 200,
  },
  selectItem: {
    padding: spacing.md,
  },
  selectItemText: {
    fontSize: 16,
    color: colors.text,
  },
  inputLabel: {
    fontSize: 12,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 18,
    color: colors.text,
    backgroundColor: '#f8fafc',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  modalCancel: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  modalCancelText: {
    color: colors.muted,
    fontWeight: '600',
  },
  modalSave: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  modalSaveDisabled: {
    opacity: 0.7,
  },
  modalSaveText: {
    color: '#fff',
    fontWeight: '600',
  },
});
