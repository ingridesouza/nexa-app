import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../components/Card';
import { ImportResultCard } from '../components/ImportResultCard';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useColors } from '../contexts/ThemeContext';
import { useStatementUpload } from '../hooks/useStatementUpload';
import type { AppStackParamList } from '../navigation/AppStack';
import { fetchImports } from '../services/imports';
import { radius, spacing, withAlpha } from '../theme/tokens';
import { formatPeriod } from '../utils/formatDate';

export function ImportScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const colors = useColors();
  const importsQuery = useQuery({ queryKey: ['imports'], queryFn: fetchImports });
  const { formats, pickAndUpload, isUploading, error, result } = useStatementUpload();

  const history = (importsQuery.data ?? []).filter((item) => item.status === 'DONE');
  const openReview = (importId: string) => navigation.navigate('ImportReview', { importId });

  return (
    <Screen scroll contentStyle={styles.container}>
      <SectionHeader
        title="Importar extrato"
        subtitle="Anexe o arquivo. O banco, o titular e o período são identificados sozinhos."
      />

      <Pressable
        onPress={pickAndUpload}
        disabled={isUploading || !formats.data}
        accessibilityRole="button"
        accessibilityLabel="Anexar extrato ou fatura"
        style={({ pressed }) => [
          styles.dropArea,
          { borderColor: withAlpha(colors.primary, 0.4), backgroundColor: colors.surface },
          pressed ? styles.pressed : null,
        ]}
      >
        <View style={[styles.dropIcon, { backgroundColor: withAlpha(colors.primary, 0.1) }]}>
          {isUploading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <MaterialIcons name="upload-file" size={28} color={colors.primary} />
          )}
        </View>
        <Text style={[styles.dropTitle, { color: colors.text }]}>
          {isUploading ? 'Lendo seu arquivo...' : 'Anexar extrato ou fatura'}
        </Text>
        <Text style={[styles.dropHint, { color: colors.muted }]}>
          {isUploading && formats.data?.uses_ai
            ? 'Isso pode levar alguns minutos.'
            : formats.data?.description ?? ''}
        </Text>
      </Pressable>

      {formats.isError ? (
        <Pressable onPress={() => formats.refetch()} accessibilityRole="button">
          <Text style={{ color: colors.danger }}>
            Não foi possível preparar o envio. Toque para tentar de novo.
          </Text>
        </Pressable>
      ) : null}

      {formats.data?.uses_ai ? (
        <Text style={[styles.privacy, { color: colors.muted }]}>
          Se for preciso, o arquivo é lido por um serviço de inteligência artificial. Ele não fica guardado no Nexa.
        </Text>
      ) : null}

      {error ? (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      ) : null}

      {result ? <ImportResultCard result={result} onReview={() => openReview(result.id)} /> : null}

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
  dropArea: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: radius.xl,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  dropIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  dropHint: {
    fontSize: 13,
    textAlign: 'center',
  },
  privacy: {
    fontSize: 12,
    textAlign: 'center',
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
