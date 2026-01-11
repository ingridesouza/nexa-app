import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { GlassCard } from '../components/GlassCard';
import { MeshBackground } from '../components/MeshBackground';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchMonthSummary } from '../services/finance';
import { colors, radius, spacing } from '../theme/tokens';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';

type ActionTileProps = {
  title: string;
  iconName: keyof typeof MaterialIcons.glyphMap;
  accentColor: string;
  backgroundColor: string;
  onPress: () => void;
};

const tips = [
  'Separe um pequeno valor para imprevistos e evite apertos inesperados.',
  'Registrar seus gastos logo após acontecer ajuda a manter o controle.',
  'Defina um limite semanal e ajuste se perceber excessos.',
  'Pequenas escolhas diárias somam muito ao fim do mês.',
  'Revise assinaturas que você quase não usa e recupere folga no orçamento.',
];

const toNumber = (value?: string) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) {
    return 'Bom dia';
  }
  if (hour < 18) {
    return 'Boa tarde';
  }
  return 'Boa noite';
};

const getFirstName = (email?: string) => {
  if (!email) {
    return 'por aqui';
  }
  const base = email.split('@')[0] ?? '';
  const rawName = base.split(/[._-]/)[0] ?? '';
  if (!rawName) {
    return 'por aqui';
  }
  return rawName.charAt(0).toUpperCase() + rawName.slice(1);
};

const getDailyTip = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const day = Math.floor(diff / (1000 * 60 * 60 * 24));
  return tips[day % tips.length];
};

function ActionTile({ title, iconName, accentColor, backgroundColor, onPress }: ActionTileProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionTile,
        { backgroundColor },
        pressed ? { transform: [{ scale: 0.98 }] } : null,
      ]}
    >
      <View style={[styles.actionIcon, { backgroundColor: accentColor }]}>
        <MaterialIcons name={iconName} size={18} color={colors.surface} />
      </View>
      <Text style={styles.actionTitle}>{title}</Text>
    </Pressable>
  );
}

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { user } = useAuth();
  const summaryQuery = useQuery({
    queryKey: ['summary'],
    queryFn: fetchMonthSummary,
  });

  const summary = summaryQuery.data ?? {
    income_total: '0.00',
    expense_total: '0.00',
    net_total: '0.00',
  };

  const firstName = getFirstName(user?.email);
  const greeting = getGreeting();
  const dailyTip = useMemo(() => getDailyTip(), []);

  const incomeValue = toNumber(summary.income_total);
  const expenseValue = toNumber(summary.expense_total);
  const netValue = toNumber(summary.net_total);

  const progress = incomeValue > 0 ? Math.min(Math.max(expenseValue / incomeValue, 0), 1) : 0;
  const netMessage =
    netValue >= 0
      ? `Você ainda tem ${formatCurrencyBRL(netValue)} para usar com calma.`
      : `Este mês está em ${formatCurrencyBRL(netValue)}. Vamos ajustar aos poucos.`;

  return (
    <Screen
      scroll
      contentStyle={styles.container}
      gradientColors={[colors.backgroundMesh, colors.backgroundMesh]}
    >
      <MeshBackground />

      <View style={styles.header}>
        <View style={styles.headerIdentity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{firstName.charAt(0)}</Text>
          </View>
          <View>
            <Text style={styles.headerGreeting}>{greeting}</Text>
            <Text style={styles.headerName}>{firstName}</Text>
          </View>
        </View>
        <Pressable style={styles.notificationButton}>
          <MaterialIcons name="notifications-none" size={22} color={colors.primaryDark} />
        </Pressable>
      </View>

      <View style={styles.heroText}>
        <Text style={styles.heroTitle}>Olá, {firstName}.</Text>
        <Text style={styles.heroSubtitle}>Você está indo bem.</Text>
      </View>

      <GlassCard style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Seu resumo do mês</Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryIcon, styles.summaryIconIncome]}>
              <MaterialIcons name="north-east" size={16} color="#16a34a" />
            </View>
            <View>
              <Text style={styles.summaryLabel}>Entradas</Text>
              <Text style={styles.summaryValue}>{formatCurrencyBRL(incomeValue)}</Text>
            </View>
          </View>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryIcon, styles.summaryIconExpense]}>
              <MaterialIcons name="south-east" size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.summaryLabel}>Saídas</Text>
              <Text style={styles.summaryValue}>{formatCurrencyBRL(expenseValue)}</Text>
            </View>
          </View>
        </View>
        <View style={styles.summaryDivider} />
        <Text style={styles.summaryMessage}>{netMessage}</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        {summaryQuery.isLoading ? (
          <Text style={styles.summaryHelper}>Atualizando resumo...</Text>
        ) : null}
        {summaryQuery.isError ? (
          <Text style={styles.summaryError}>Não foi possível carregar o resumo.</Text>
        ) : null}
      </GlassCard>

      <View style={styles.actions}>
        <ActionTile
          title="Registrar gasto"
          iconName="remove"
          accentColor="rgba(99, 102, 241, 0.9)"
          backgroundColor="rgba(234, 231, 255, 0.9)"
          onPress={() => navigation.navigate('CreateTransaction', { kind: 'EXPENSE' })}
        />
        <ActionTile
          title="Registrar entrada"
          iconName="add"
          accentColor="rgba(16, 185, 129, 0.9)"
          backgroundColor="rgba(225, 245, 235, 0.9)"
          onPress={() => navigation.navigate('CreateTransaction', { kind: 'INCOME' })}
        />
      </View>

      <View style={styles.tipCard}>
        <View style={styles.tipIcon}>
          <MaterialIcons name="lightbulb-outline" size={18} color={colors.primary} />
        </View>
        <View style={styles.tipContent}>
          <Text style={styles.tipTitle}>Dica do dia</Text>
          <Text style={styles.tipText}>{dailyTip}</Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.backgroundMesh,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(79, 70, 229, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.primaryDark,
    fontWeight: '700',
    fontSize: 16,
  },
  headerGreeting: {
    color: colors.muted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  headerName: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 16,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  heroText: {
    gap: spacing.xs,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
  },
  heroSubtitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primary,
  },
  summaryCard: {
    gap: spacing.md,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  summaryItem: {
    flex: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  summaryIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryIconIncome: {
    backgroundColor: 'rgba(22, 163, 74, 0.14)',
  },
  summaryIconExpense: {
    backgroundColor: 'rgba(67, 56, 202, 0.14)',
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.35)',
  },
  summaryMessage: {
    color: colors.text,
    fontSize: 14,
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  summaryHelper: {
    color: colors.muted,
    fontSize: 12,
  },
  summaryError: {
    color: colors.danger,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionTile: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    minHeight: 110,
    justifyContent: 'space-between',
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  tipCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(99, 102, 241, 0.4)',
    padding: spacing.lg,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
  tipIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipContent: {
    flex: 1,
    gap: spacing.xs,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  tipText: {
    color: colors.muted,
    fontSize: 13,
  },
});
