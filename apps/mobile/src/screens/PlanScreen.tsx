import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { BudgetCategoryCard } from '../components/BudgetCategoryCard';
import { BudgetGradientCard } from '../components/BudgetGradientCard';
import { DismissKeyboardView } from '../components/DismissKeyboardView';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { TipCard } from '../components/TipCard';
import { useColors } from '../contexts/ThemeContext';
import { useBudgetProgress } from '../hooks/useBudgetProgress';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchCategories, upsertBudget } from '../services/finance';
import { upsertOfflineBudget } from '../storage/budgets';
import type { BudgetCategoryProgress, Category } from '../types/finance';
import { contentFrame, radius, shadow, spacing, withAlpha } from '../theme/tokens';
import {
  formatCurrencyBRL,
  formatCurrencyBRLFromCents,
  parseDigitsToCents,
} from '../utils/formatCurrencyBRL';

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

const toNumber = (value?: string | number) => {
  const parsed = typeof value === 'string' ? Number(value) : Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const clampPercent = (value?: number) => {
  const numeric = Number(value ?? 0);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.max(0, Math.min(Math.round(numeric), 100));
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
    return { accent: '#F59E0B', icon: 'restaurant' as const };
  }
  if (normalized.includes('transp')) {
    return { accent: '#16a34a', icon: 'directions-car' as const };
  }
  const palette = ['#0F766E', '#1E3A8A', '#F59E0B', '#059669'];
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
  const colors = useColors();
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
    () =>
      [...categories].sort((a, b) => {
        const percentDiff = toNumber(b.percent_used) - toNumber(a.percent_used);
        if (percentDiff !== 0) {
          return percentDiff;
        }
        return toNumber(b.spent) - toNumber(a.spent);
      }),
    [categories],
  );
  const visibleCategories = showAll ? sortedCategories : sortedCategories.slice(0, 3);

  const totalLimit = toNumber(data?.totals.limit);
  const totalSpent = toNumber(data?.totals.spent);
  const percentUsed = clampPercent(totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0);
  const totalSpentLabel = formatCurrencyBRL(totalSpent);
  const totalLimitLabel = formatCurrencyBRL(totalLimit);

  const dailyTip = useMemo(() => getDailyTip(), []);
  const availableCategories = categoriesQuery.data ?? fallbackCategories;
  const formattedLimit = formatCurrencyBRLFromCents(limitCents);

  useEffect(() => {
    if (showLimitModal && !selectedCategory && availableCategories.length > 0) {
      setSelectedCategory(availableCategories[0]);
    }
  }, [availableCategories, selectedCategory, showLimitModal]);

  const handleOpenModal = (category?: BudgetCategoryProgress) => {
    setModalError('');
    setShowCategoryPicker(false);

    if (category) {
      const matched = availableCategories.find((item) => item.id === category.category_id);
      setSelectedCategory(
        matched ?? {
          id: category.category_id,
          name: category.name,
          kind: 'EXPENSE',
          is_default: true,
        },
      );
      setLimitCents(Math.round(toNumber(category.limit) * 100));
    } else {
      setSelectedCategory(null);
      setLimitCents(0);
    }

    setShowLimitModal(true);
  };

  const handleCloseModal = () => {
    setShowLimitModal(false);
    setShowCategoryPicker(false);
    setModalError('');
    setLimitCents(0);
    setSelectedCategory(null);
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
        stickyHeaderIndices={[0]}
        refreshControl={(
          <RefreshControl
            refreshing={progressQuery.isFetching}
            onRefresh={progressQuery.refetch}
            tintColor={colors.primary}
          />
        )}
      >
        <View style={[styles.topBar, { backgroundColor: withAlpha(colors.backgroundTop, 0.6) }]}>
          <View
            style={[
              styles.topBarSurface,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Pressable
              accessibilityLabel="Voltar"
              accessibilityRole="button"
              style={[styles.backButton, { backgroundColor: withAlpha(colors.primary, 0.12) }]}
              onPress={() => {
                if (navigation.canGoBack()) {
                  navigation.goBack();
                }
              }}
            >
              <MaterialIcons name="chevron-left" size={22} color={colors.primary} />
            </Pressable>
            <Text style={[styles.topBarTitle, { color: colors.text }]}>Planejar</Text>
            <View style={styles.topBarSpacer} />
          </View>
        </View>

        <View style={styles.headline}>
          <Text style={[styles.headlineTitle, { color: colors.text }]}>Seu planejamento para o mês</Text>
          <Text style={[styles.headlineSubtitle, { color: colors.primary }]}>Tudo sob controle por aqui.</Text>
        </View>

        <TipCard title="Dica do dia" body={dailyTip} />

        <BudgetGradientCard
          percentUsed={percentUsed}
          spentLabel={totalSpentLabel}
          limitLabel={totalLimitLabel}
          isLoading={progressQuery.isLoading}
        />

        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Categorias</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>Seus limites por categoria.</Text>
          </View>
          {sortedCategories.length > 3 ? (
            <Pressable
              onPress={() => setShowAll((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel="Ver todas as categorias"
            >
              <Text style={[styles.sectionAction, { color: colors.primary }]}>{showAll ? 'Ver menos' : 'Ver todas'}</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.categories}>
          {progressQuery.isLoading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <BudgetCategoryCard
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
                <BudgetCategoryCard
                  key={category.category_id}
                  name={category.name}
                  percentUsed={clampPercent(category.percent_used)}
                  spentLabel={formatCurrencyBRL(toNumber(category.spent))}
                  limitLabel={formatCurrencyBRL(toNumber(category.limit))}
                  accentColor={style.accent}
                  iconName={style.icon}
                  onPress={() => handleOpenModal(category)}
                />
              );
            })
          ) : (
            <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                Ainda não tem planejamento definido. Comece com um limite simples.
              </Text>
              <PrimaryButton label="Definir um limite" onPress={() => handleOpenModal()} />
            </View>
          )}
        </View>

        <Pressable
          style={[
            styles.addCard,
            { backgroundColor: colors.surface, borderColor: withAlpha(colors.primary, 0.4) },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Adicionar categoria"
          onPress={() => handleOpenModal()}
        >
          <View style={[styles.addIcon, { backgroundColor: withAlpha(colors.primary, 0.12) }]}>
            <MaterialIcons name="add" size={20} color={colors.primary} />
          </View>
          <View style={styles.addTexts}>
            <Text style={[styles.addTitle, { color: colors.primary }]}>Adicionar Categoria</Text>
            <Text style={[styles.addSubtitle, { color: colors.muted }]}>Crie um novo objetivo de gastos</Text>
          </View>
        </Pressable>
      </Screen>

      <Modal visible={showLimitModal} transparent animationType="slide">
        <DismissKeyboardView>
          <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.modalContainer}
            >
              <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>Definir limite</Text>
                  <Pressable
                    onPress={handleCloseModal}
                    accessibilityRole="button"
                    accessibilityLabel="Fechar modal"
                  >
                    <MaterialIcons name="close" size={20} color={colors.muted} />
                  </Pressable>
                </View>

                <Pressable
                  style={[styles.select, { borderColor: colors.border, backgroundColor: colors.inputBackground }]}
                  onPress={() => setShowCategoryPicker((prev) => !prev)}
                >
                  <Text style={[styles.selectLabel, { color: colors.muted }]}>Categoria</Text>
                  <View style={styles.selectRow}>
                    <Text style={[styles.selectValue, { color: colors.text }]}>
                      {selectedCategory?.name ?? 'Selecione uma categoria'}
                    </Text>
                    <MaterialIcons name="expand-more" size={20} color={colors.muted} />
                  </View>
                </Pressable>

                {showCategoryPicker ? (
                  <View style={[styles.selectList, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                    {availableCategories.map((category) => (
                      <Pressable
                        key={category.id}
                        style={styles.selectItem}
                        onPress={() => {
                          setSelectedCategory(category);
                          setShowCategoryPicker(false);
                        }}
                      >
                        <Text style={[styles.selectItemText, { color: colors.text }]}>{category.name}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                <Text style={[styles.inputLabel, { color: colors.muted }]}>Limite mensal</Text>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground },
                  ]}
                  keyboardType="number-pad"
                  value={formattedLimit}
                  onChangeText={(value) => setLimitCents(parseDigitsToCents(value))}
                  placeholder="R$ 0,00"
                  placeholderTextColor={colors.muted}
                />

                {modalError ? <Text style={[styles.error, { color: colors.danger }]}>{modalError}</Text> : null}

                <View style={styles.modalActions}>
                  <Pressable
                    style={styles.modalCancel}
                    onPress={handleCloseModal}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.modalCancelText, { color: colors.muted }]}>Cancelar</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.modalSave, { backgroundColor: colors.primary }, saving && styles.modalSaveDisabled]}
                    onPress={handleSaveLimit}
                    disabled={saving}
                    accessibilityRole="button"
                  >
                    <Text style={styles.modalSaveText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
                  </Pressable>
                </View>
              </View>
            </KeyboardAvoidingView>
          </View>
        </DismissKeyboardView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  topBar: {
    paddingBottom: spacing.sm,
    zIndex: 2,
  },
  topBarSurface: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    ...shadow.card,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  topBarSpacer: {
    width: 36,
  },
  headline: {
    gap: spacing.xs,
  },
  headlineTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  headlineSubtitle: {
    fontSize: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 13,
  },
  sectionAction: {
    fontWeight: '600',
  },
  categories: {
    gap: spacing.md,
  },
  emptyState: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    ...shadow.card,
  },
  emptyText: {
    fontSize: 14,
  },
  addCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  addIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTexts: {
    flex: 1,
    gap: spacing.xs,
  },
  addTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  addSubtitle: {
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContainer: {
    padding: spacing.lg,
  },
  modalCard: {
    ...contentFrame,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadow.card,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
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
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectValue: {
    fontSize: 16,
  },
  selectList: {
    borderRadius: radius.md,
    borderWidth: 1,
    maxHeight: 200,
  },
  selectItem: {
    padding: spacing.md,
  },
  selectItemText: {
    fontSize: 16,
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
    fontSize: 18,
  },
  error: {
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
    fontWeight: '600',
  },
  modalSave: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  modalSaveDisabled: {
    opacity: 0.7,
  },
  modalSaveText: {
    color: '#fff',
    fontWeight: '600',
  },
});
