import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthShell } from '../../components/AuthShell';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Text } from '../../components/Text';
import { useAuth } from '../../contexts/AuthContext';
import { useRegisterFlow } from '../../contexts/RegisterFlowContext';
import { useColors } from '../../contexts/ThemeContext';
import type { RegisterFlowParamList } from '../../navigation/RegisterFlow';
import { radius, shadow, spacing } from '../../theme/tokens';

export function RegisterConfirmScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RegisterFlowParamList>>();
  const colors = useColors();
  const { signUp } = useAuth();
  const { state, reset } = useRegisterFlow();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const maskedPassword = '••••••••';

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);

    try {
      await signUp(state.email, state.password, state.fullName);
      reset();
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: Record<string, string[]> } };
      const data = axiosError?.response?.data;

      if (data?.email) {
        setError(
          data.email[0] === 'user with this email already exists.'
            ? 'Este e-mail já está em uso.'
            : data.email[0],
        );
      } else if (data?.password) {
        setError(data.password[0]);
      } else {
        setError('Não foi possível criar a conta. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const rows = [
    { label: 'Nome', value: state.fullName, to: 'RegisterName' as const, edit: 'Editar nome' },
    { label: 'E-mail', value: state.email, to: 'RegisterEmail' as const, edit: 'Editar e-mail' },
    { label: 'Senha', value: maskedPassword, to: 'RegisterPassword' as const, edit: 'Editar senha' },
  ];

  return (
    <AuthShell
      title={'Quase\nlá!'}
      hint="Confira seus dados antes de finalizar."
      progress={4 / 4}
      onBack={() => navigation.goBack()}
      footer={
        <>
          <PrimaryButton
            label={isSubmitting ? 'Criando conta...' : 'Criar minha conta'}
            onPress={handleSubmit}
            disabled={isSubmitting}
            accessibilityLabel="Criar conta"
            pressScale={0.98}
          />
          <Text style={[styles.terms, { color: colors.muted }]}>
            Ao criar sua conta, você concorda com nossos{' '}
            <Text style={[styles.link, { color: colors.text }]}>Termos de Uso</Text> e{' '}
            <Text style={[styles.link, { color: colors.text }]}>Política de Privacidade</Text>
          </Text>
        </>
      }
    >
      {rows.map((row) => (
        <View key={row.label} style={[styles.row, shadow.card, { backgroundColor: colors.surface }]}>
          <View style={styles.grow}>
            <Text style={[styles.label, { color: colors.muted }]}>{row.label}</Text>
            <Text numberOfLines={1} style={[styles.value, { color: colors.text }]}>
              {row.value}
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate(row.to)}
            accessibilityRole="button"
            accessibilityLabel={row.edit}
            style={[styles.edit, { backgroundColor: colors.borderLight }]}
          >
            <Feather name="edit-2" size={16} color={colors.text} />
          </Pressable>
        </View>
      ))}
      {error ? (
        <Text accessibilityRole="alert" style={[styles.label, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  grow: {
    flex: 1,
  },
  label: {
    fontSize: 12,
  },
  value: {
    fontSize: 17,
  },
  edit: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  terms: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  link: {
    fontWeight: '600',
  },
});
