import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import { useColors } from '../contexts/ThemeContext';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchMonthSummary } from '../services/finance';
import { fetchImports } from '../services/imports';
import { radius, spacing, withAlpha } from '../theme/tokens';
import { formatCurrencyBRL } from '../utils/formatCurrencyBRL';
import { formatIsoDate } from '../utils/formatDate';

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

  const importsQuery = useQuery({ queryKey: ['imports'], queryFn: fetchImports });
  // Statements usually cover past months, so an empty month is not a new user.
  const lastStatementDay = (importsQuery.data ?? [])
    .flatMap((item) => (item.status === 'DONE' && item.period_end ? [item.period_end] : []))
    .sort()
    .pop();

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
  const hasActivity = incomeValue > 0 || expenseValue > 0;
  const percentSpent = Math.round(progress * 100);

  // Every sentence here comes from the user's own numbers; with no data yet,
  // or none loaded, we do not comment on their month.
  const getHeroMessage = () => {
    if (!summaryQuery.data) {
      return null;
    }
    if (!hasActivity) {
      if (!importsQuery.data) {
        return null;
      }
      return lastStatementDay
        ? `Nada neste mês ainda. Seus extratos vão até ${formatIsoDate(lastStatementDay)}.`
        : 'Vamos começar pelo seu extrato?';
    }
    if (incomeValue === 0) {
      return `Saíram ${formatCurrencyBRL(expenseValue)} neste mês e não há entradas.`;
    }
    if (netValue < 0) {
      return `Saíram ${formatCurrencyBRL(-netValue)} a mais do que entrou neste mês.`;
    }
    if (netValue === 0) {
      return 'Tudo o que entrou neste mês já saiu.';
    }
    return `Sobraram ${formatCurrencyBRL(netValue)} do que entrou neste mês.`;
  };
  const heroMessage = getHeroMessage();

  return (
    <Screen scroll contentStyle={styles.container}>
      <PageHeader
        title="Início"
        action={
          <Pressable
            style={[styles.notificationButton, { backgroundColor: colors.surface, shadowColor: colors.primaryDark }]}
          >
            <MaterialIcons name="notifications-none" size={22} color={colors.primaryDark} />
          </Pressable>
        }
      />

      <View style={styles.heroText}>
        <Text style={[styles.heroTitle, { color: colors.text }]}>
          {greeting}, {firstName}.
        </Text>
        {heroMessage ? (
          <Text style={[styles.heroSubtitle, { color: colors.primary }]}>{heroMessage}</Text>
        ) : null}
      </View>

      {summaryQuery.isLoading ? (
        <Text style={[styles.summaryHelper, { color: colors.muted }]}>Atualizando resumo...</Text>
      ) : null}
      {summaryQuery.isError ? (
        <Text style={[styles.summaryError, { color: colors.danger }]}>Não foi possível carregar o resumo.</Text>
      ) : null}

      {hasActivity ? (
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
          {incomeValue > 0 ? (
            <>
              <View style={[styles.progressTrack, { backgroundColor: colors.borderLight }]}>
                <View style={[styles.progressFill, { width: `${percentSpent}%`, backgroundColor: colors.primary }]} />
              </View>
              <Text style={[styles.summaryMessage, { color: colors.muted }]}>
                {percentSpent >= 100
                  ? 'As saídas já alcançaram o que entrou.'
                  : `${percentSpent}% do que entrou já saiu.`}
              </Text>
            </>
          ) : null}
        </Card>
      ) : null}

      <Pressable
        onPress={() => navigation.navigate('Tabs', { screen: 'Assistant' })}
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
    fontSize: 22,
    fontWeight: '700',
  },
  heroSubtitle: {
    fontSize: 18,
    fontWeight: '600',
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
