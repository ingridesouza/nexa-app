import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import { useColors } from '../contexts/ThemeContext';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchMonthSummary } from '../services/finance';
import { radius, spacing, withAlpha } from '../theme/tokens';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';

type ActionTileProps = {
  title: string;
  iconName: keyof typeof MaterialIcons.glyphMap;
  accentColor: string;
  backgroundColor: string;
  onPress: () => void;
};

const toNumber = (value?: string) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getGreeting = (t: (key: string) => string) => {
  const hour = new Date().getHours();
  if (hour < 12) {
    return t('home.greeting.morning');
  }
  if (hour < 18) {
    return t('home.greeting.afternoon');
  }
  return t('home.greeting.evening');
};

const getFirstName = (name?: string, email?: string) => {
  // The registered name wins; the e-mail is only a last resort.
  const source = name?.trim() || email?.split('@')[0] || '';
  const rawName = source.split(/[\s._-]/)[0] ?? '';
  if (!rawName) {
    return 'por aqui';
  }
  return rawName.charAt(0).toUpperCase() + rawName.slice(1);
};

const getDailyTip = (tips: string[]) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const day = Math.floor(diff / (1000 * 60 * 60 * 24));
  return tips[day % tips.length];
};

function ActionTile({ title, iconName, accentColor, backgroundColor, onPress }: ActionTileProps) {
  const colors = useColors();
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
      <Text style={[styles.actionTitle, { color: colors.text }]}>{title}</Text>
    </Pressable>
  );
}

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { user } = useAuth();
  const colors = useColors();
  const { t } = useTranslation();
  const summaryQuery = useQuery({
    queryKey: ['summary'],
    queryFn: fetchMonthSummary,
  });

  const summary = summaryQuery.data ?? {
    income_total: '0.00',
    expense_total: '0.00',
    net_total: '0.00',
  };

  const firstName = getFirstName(user?.nickname || user?.full_name || undefined, user?.email);
  const greeting = getGreeting(t);
  const tips = t('home.tips', { returnObjects: true }) as string[];
  const dailyTip = useMemo(() => getDailyTip(tips), [tips]);

  const incomeValue = toNumber(summary.income_total);
  const expenseValue = toNumber(summary.expense_total);
  const netValue = toNumber(summary.net_total);

  const progress = incomeValue > 0 ? Math.min(Math.max(expenseValue / incomeValue, 0), 1) : 0;
  const netMessage =
    netValue >= 0
      ? `Você ainda tem ${formatCurrencyBRL(netValue)} para usar com calma.`
      : `Este mês está em ${formatCurrencyBRL(netValue)}. Vamos ajustar aos poucos.`;

  const hasActivity = incomeValue > 0 || expenseValue > 0;
  const heroMessage = !summaryQuery.isLoading && !hasActivity
    ? 'Vamos começar pelo seu extrato?'
    : netValue < 0
      ? 'Este mês pede um pouco mais de atenção.'
      : progress >= 0.8
        ? 'Você já usou quase tudo que entrou. Vamos ficar de olho?'
        : 'Você está indo bem.';

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIdentity}>
          <View style={[styles.avatar, { backgroundColor: withAlpha(colors.primary, 0.12) }]}>
            <Text style={[styles.avatarText, { color: colors.primaryDark }]}>{firstName.charAt(0)}</Text>
          </View>
          <View>
            <Text style={[styles.headerGreeting, { color: colors.muted }]}>{greeting}</Text>
            <Text style={[styles.headerName, { color: colors.text }]}>{firstName}</Text>
          </View>
        </View>
        <Pressable
          style={[styles.notificationButton, { backgroundColor: colors.surface, shadowColor: colors.primaryDark }]}
        >
          <MaterialIcons name="notifications-none" size={22} color={colors.primaryDark} />
        </Pressable>
      </View>

      <View style={styles.heroText}>
        <Text style={[styles.heroTitle, { color: colors.text }]}>Olá, {firstName}.</Text>
        <Text style={[styles.heroSubtitle, { color: colors.primary }]}>{heroMessage}</Text>
      </View>

      <Card style={styles.summaryCard}>
        <Text style={[styles.summaryTitle, { color: colors.text }]}>Seu resumo do mês</Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryIcon, { backgroundColor: withAlpha(colors.income, 0.14) }]}>
              <MaterialIcons name="north-east" size={16} color={colors.income} />
            </View>
            <View>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Entradas</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrencyBRL(incomeValue)}</Text>
            </View>
          </View>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryIcon, { backgroundColor: withAlpha(colors.expense, 0.14) }]}>
              <MaterialIcons name="south-east" size={16} color={colors.expense} />
            </View>
            <View>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Saídas</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrencyBRL(expenseValue)}</Text>
            </View>
          </View>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
        <Text style={[styles.summaryMessage, { color: colors.text }]}>{netMessage}</Text>
        <View style={[styles.progressTrack, { backgroundColor: colors.borderLight }]}>
          <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: colors.primary }]} />
        </View>
        {summaryQuery.isLoading ? (
          <Text style={[styles.summaryHelper, { color: colors.muted }]}>Atualizando resumo...</Text>
        ) : null}
        {summaryQuery.isError ? (
          <Text style={[styles.summaryError, { color: colors.danger }]}>Não foi possível carregar o resumo.</Text>
        ) : null}
      </Card>

      <Pressable
        onPress={() => navigation.navigate('Import')}
        accessibilityRole="button"
        accessibilityLabel="Enviar extrato ou fatura"
        style={({ pressed }) => [
          styles.importCard,
          { backgroundColor: colors.primary },
          pressed ? { transform: [{ scale: 0.98 }] } : null,
        ]}
      >
        <MaterialIcons name="upload-file" size={28} color={colors.surface} />
        <View style={styles.tipContent}>
          <Text style={[styles.importTitle, { color: colors.surface }]}>Enviar extrato ou fatura</Text>
          <Text style={[styles.importText, { color: colors.surface }]}>
            Traga tudo de uma vez, sem digitar.
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color={colors.surface} />
      </Pressable>

      <View style={styles.actions}>
        <ActionTile
          title="Registrar gasto"
          iconName="remove"
          accentColor={colors.expense}
          backgroundColor={withAlpha(colors.expense, 0.12)}
          onPress={() => navigation.navigate('CreateTransaction', { kind: 'EXPENSE' })}
        />
        <ActionTile
          title="Registrar entrada"
          iconName="add"
          accentColor={colors.income}
          backgroundColor={withAlpha(colors.income, 0.12)}
          onPress={() => navigation.navigate('CreateTransaction', { kind: 'INCOME' })}
        />
      </View>

      <View
        style={[
          styles.tipCard,
          { borderColor: withAlpha(colors.accent, 0.4), backgroundColor: colors.surface },
        ]}
      >
        <View style={[styles.tipIcon, { backgroundColor: withAlpha(colors.accent, 0.12) }]}>
          <MaterialIcons name="lightbulb-outline" size={18} color={colors.primary} />
        </View>
        <View style={styles.tipContent}>
          <Text style={[styles.tipTitle, { color: colors.text }]}>Dica do dia</Text>
          <Text style={[styles.tipText, { color: colors.muted }]}>{dailyTip}</Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  importCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
  },
  importTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  importText: {
    fontSize: 13,
  },
  container: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontWeight: '700',
    fontSize: 16,
  },
  headerGreeting: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  headerName: {
    fontWeight: '600',
    fontSize: 16,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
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
  },
  heroSubtitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  summaryCard: {
    gap: spacing.md,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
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
  summaryLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  summaryDivider: {
    height: 1,
  },
  summaryMessage: {
    fontSize: 14,
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  summaryHelper: {
    fontSize: 12,
  },
  summaryError: {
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
  },
  tipCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: spacing.lg,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  tipIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  },
  tipText: {
    fontSize: 13,
  },
});
