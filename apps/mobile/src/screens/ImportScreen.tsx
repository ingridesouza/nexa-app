import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';

import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { useColors } from '../contexts/ThemeContext';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchImports } from '../services/imports';
import { spacing } from '../theme/tokens';
import { formatPeriod } from '../utils/formatDate';

export function ImportScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const colors = useColors();
  const importsQuery = useQuery({ queryKey: ['imports'], queryFn: fetchImports });

  const history = (importsQuery.data ?? []).filter((item) => item.status === 'DONE');
  const openReview = (importId: string) => navigation.navigate('ImportReview', { importId });

  return (
    <Screen scroll contentStyle={styles.container}>
      <PageHeader
        onBack={() => navigation.goBack()}
        title="Arquivos importados"
        subtitle="Para enviar outro, fale com o Nilo. Ele mostra o que leu antes de gravar."
      />

      <PrimaryButton
        label="Anexar pelo Nilo"
        onPress={() => navigation.navigate('Tabs', { screen: 'Assistant' })}
      />

      {importsQuery.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
      {importsQuery.isError ? (
        <Pressable onPress={() => void importsQuery.refetch()} accessibilityRole="button">
          <Text style={{ color: colors.danger }}>
            Não foi possível carregar. Toque para tentar de novo.
          </Text>
        </Pressable>
      ) : null}
      {importsQuery.isSuccess && history.length === 0 ? (
        <Text style={{ color: colors.muted }}>Nenhum arquivo importado ainda.</Text>
      ) : null}

      {history.length > 0 ? (
        <Card style={styles.history}>
          <Text style={[styles.historyTitle, { color: colors.text }]}>Arquivos já importados</Text>
          {history.map((item) => (
            <Pressable
              key={item.id}
              style={styles.historyRow}
              accessibilityRole="button"
              onPress={() => openReview(item.id)}
            >
              <View style={styles.historyTexts}>
                <Text style={[styles.historyName, { color: colors.text }]}>
                  {item.account_name}
                </Text>
                <Text style={[styles.historyDetail, { color: colors.muted }]}>
                  {formatPeriod(item.period_start, item.period_end)}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
            </Pressable>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  history: {
    gap: spacing.sm,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    minHeight: 44,
  },
  historyTexts: {
    flex: 1,
  },
  historyName: {
    fontWeight: '600',
  },
  historyDetail: {
    fontSize: 12,
  },
});
