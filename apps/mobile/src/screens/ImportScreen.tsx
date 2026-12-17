import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useColors } from '../contexts/ThemeContext';
import type { AppStackParamList } from '../navigation/AppStack';
import { createAccount, fetchAccounts } from '../services/finance';
import { fetchImports, uploadImport } from '../services/imports';
import { radius, spacing } from '../theme/tokens';
import type { Account, AccountRole, AccountType } from '../types/finance';
import type { Import, ImportSourceType } from '../types/imports';

const SOURCE_TYPE_OPTIONS: { value: ImportSourceType; label: string }[] = [
  { value: 'CSV', label: 'Planilha (CSV)' },
  { value: 'OFX', label: 'Arquivo do banco (OFX)' },
  { value: 'PDF_NUBANK_EXTRATO', label: 'Extrato Nubank (PDF)' },
  { value: 'PDF_NUBANK_FATURA', label: 'Fatura Nubank (PDF)' },
  { value: 'PDF_ITAU_EXTRATO', label: 'Extrato Itau (PDF)' },
];

const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: 'CHECKING', label: 'Conta corrente' },
  { value: 'CREDIT_CARD', label: 'Cartao de credito' },
  { value: 'RESERVE', label: 'Reserva' },
];

function describeResult(result: Import): string {
  const parts = [`${result.new_count} movimentacao(oes) nova(s)`];
  if (result.duplicate_count > 0) {
    parts.push(`${result.duplicate_count} ja existente(s)`);
  }
  if (result.transfer_count > 0) {
    parts.push(`${result.transfer_count} transferencia(s) identificada(s)`);
  }
  return parts.join(', ') + '.';
}

export function ImportScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const colors = useColors();

  const accountsQuery = useQuery({ queryKey: ['accounts'], queryFn: fetchAccounts });
  const importsQuery = useQuery({ queryKey: ['imports'], queryFn: fetchImports });

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<ImportSourceType>('CSV');
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountInstitution, setNewAccountInstitution] = useState('');
  const [newAccountRole, setNewAccountRole] = useState<AccountRole>('PF');
  const [newAccountType, setNewAccountType] = useState<AccountType>('CHECKING');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [lastResult, setLastResult] = useState<Import | null>(null);

  const accounts = accountsQuery.data ?? [];
  const activeAccountId = selectedAccountId ?? accounts[0]?.id ?? null;

  const handleCreateAccount = async () => {
    setError('');
    if (!newAccountName.trim() || !newAccountInstitution.trim()) {
      setError('Preencha o nome e a instituicao da conta.');
      return;
    }
    try {
      const account = await createAccount({
        name: newAccountName.trim(),
        institution: newAccountInstitution.trim(),
        role: newAccountRole,
        type: newAccountType,
      });
      await queryClient.invalidateQueries({ queryKey: ['accounts'] });
      setSelectedAccountId(account.id);
      setIsCreatingAccount(false);
      setNewAccountName('');
      setNewAccountInstitution('');
    } catch {
      setError('Nao foi possivel criar a conta.');
    }
  };

  const handlePickAndUpload = async () => {
    setError('');
    setLastResult(null);
    if (!activeAccountId) {
      setError('Crie ou escolha uma conta antes de importar.');
      return;
    }

    const picked = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
      type: ['text/csv', 'text/plain', 'application/pdf', '*/*'],
    });
    if (picked.canceled || !picked.assets?.[0]) {
      return;
    }

    setIsUploading(true);
    try {
      const result = await uploadImport(activeAccountId, sourceType, picked.assets[0]);
      setLastResult(result);
      await queryClient.invalidateQueries({ queryKey: ['imports'] });
      await queryClient.invalidateQueries({ queryKey: ['transactions'] });
      await queryClient.invalidateQueries({ queryKey: ['summary-month'] });
    } catch (err) {
      const message =
        (err as { response?: { data?: Record<string, string[]> } })?.response?.data;
      const firstError = message ? Object.values(message)[0]?.[0] : undefined;
      setError(firstError ?? 'Nao foi possivel importar o arquivo.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Screen scroll contentStyle={styles.container}>
      <SectionHeader
        title="Importar extrato"
        subtitle="Traga seus extratos e faturas para organizar tudo automaticamente."
      />

      <Card style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.text }]}>Conta</Text>
        {accounts.map((account: Account) => (
          <Pressable
            key={account.id}
            onPress={() => setSelectedAccountId(account.id)}
            style={[
              styles.optionRow,
              {
                borderColor:
                  activeAccountId === account.id ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={{ color: colors.text }}>
              {account.name} - {account.institution}
            </Text>
          </Pressable>
        ))}

        {!isCreatingAccount ? (
          <Pressable onPress={() => setIsCreatingAccount(true)}>
            <Text style={[styles.link, { color: colors.primary }]}>+ Nova conta</Text>
          </Pressable>
        ) : (
          <View style={styles.newAccountForm}>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  color: colors.text,
                  backgroundColor: colors.inputBackground,
                },
              ]}
              placeholder="Nome da conta (ex: Conta corrente)"
              placeholderTextColor={colors.muted}
              value={newAccountName}
              onChangeText={setNewAccountName}
            />
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  color: colors.text,
                  backgroundColor: colors.inputBackground,
                },
              ]}
              placeholder="Instituicao (ex: Nubank, Itau)"
              placeholderTextColor={colors.muted}
              value={newAccountInstitution}
              onChangeText={setNewAccountInstitution}
            />
            <View style={styles.optionsRow}>
              {(['PF', 'PJ'] as AccountRole[]).map((role) => (
                <Pressable
                  key={role}
                  onPress={() => setNewAccountRole(role)}
                  style={[
                    styles.chip,
                    {
                      borderColor:
                        newAccountRole === role ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: colors.text }}>
                    {role === 'PF' ? 'Pessoa fisica' : 'Pessoa juridica'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.optionsRow}>
              {ACCOUNT_TYPE_OPTIONS.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => setNewAccountType(option.value)}
                  style={[
                    styles.chip,
                    {
                      borderColor:
                        newAccountType === option.value ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: colors.text }}>{option.label}</Text>
                </Pressable>
              ))}
            </View>
            <PrimaryButton label="Salvar conta" onPress={handleCreateAccount} />
          </View>
        )}
      </Card>

      <Card style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.text }]}>
          Tipo de arquivo
        </Text>
        {SOURCE_TYPE_OPTIONS.map((option) => (
          <Pressable
            key={option.value}
            onPress={() => setSourceType(option.value)}
            style={[
              styles.optionRow,
              {
                borderColor:
                  sourceType === option.value ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={{ color: colors.text }}>{option.label}</Text>
          </Pressable>
        ))}
      </Card>

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      {lastResult ? (
        <Card style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>
            {lastResult.status === 'FAILED'
              ? 'Nao foi possivel importar'
              : 'Importacao concluida'}
          </Text>
          <Text style={{ color: colors.text }}>
            {lastResult.status === 'FAILED'
              ? lastResult.error_message
              : describeResult(lastResult)}
          </Text>
          {lastResult.needs_review ? (
            <Text style={{ color: colors.danger }}>
              O saldo final nao bateu com o extrato - revise as movimentacoes
              importadas.
            </Text>
          ) : null}
        </Card>
      ) : null}

      <PrimaryButton
        label={isUploading ? 'Importando...' : 'Escolher arquivo e importar'}
        onPress={handlePickAndUpload}
        disabled={isUploading || !activeAccountId}
      />

      {(importsQuery.data ?? []).length > 0 ? (
        <Card style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>
            Importacoes recentes
          </Text>
          {(importsQuery.data ?? []).map((item) => (
            <Pressable
              key={item.id}
              style={styles.historyRow}
              onPress={() => navigation.navigate('ImportReview', { importId: item.id })}
            >
              <Text style={{ color: colors.text }}>
                {new Date(item.created_at).toLocaleDateString('pt-BR')} -{' '}
                {item.status === 'DONE' ? `${item.new_count} novas` : item.status}
              </Text>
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
  section: {
    gap: spacing.sm,
  },
  sectionLabel: {
    fontWeight: '600',
    fontSize: 16,
  },
  optionRow: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  newAccountForm: {
    gap: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    fontSize: 16,
  },
  link: {
    fontWeight: '600',
  },
  error: {},
  historyRow: {
    paddingVertical: spacing.xs,
  },
});
