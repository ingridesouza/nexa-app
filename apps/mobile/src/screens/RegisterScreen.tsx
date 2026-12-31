import React, { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text, TextInput } from '../components/Text';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useAuth } from '../contexts/AuthContext';
import { useColors } from '../contexts/ThemeContext';
import { radius, spacing } from '../theme/tokens';

const MAX_NAME = 80;

type FieldErrors = {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
};

export function RegisterScreen({ navigation }: { navigation: any }) {
  const { signUp } = useAuth();
  const colors = useColors();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: keyof FieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleRegister = async () => {
    if (isSubmitting) {
      return;
    }
    setError('');
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedEmail = email.trim();
    const errors: FieldErrors = {};
    const fullName = [trimmedFirst, trimmedLast].filter(Boolean).join(' ');

    if (!trimmedFirst) {
      errors.firstName = 'Informe seu nome.';
    }
    if (!trimmedLast) {
      errors.lastName = 'Informe seu sobrenome.';
    }
    if (!trimmedEmail) {
      errors.email = 'Informe seu email.';
    } else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      errors.email = 'Informe um email valido.';
    }
    if (!password) {
      errors.password = 'Crie uma senha.';
    }
    if (fullName.length > MAX_NAME) {
      errors.firstName = `Nome completo deve ter no maximo ${MAX_NAME} caracteres.`;
    }

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }

    try {
      setIsSubmitting(true);
      await signUp(trimmedEmail, password, fullName);
    } catch {
      setError('Nao foi possivel criar conta.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Screen scroll contentStyle={styles.container}>
      <SectionHeader
        title="Crie sua conta"
        subtitle="Comece seu mes com mais tranquilidade."
      />
      <Card style={styles.card}>
        <Text style={[styles.label, { color: colors.muted }]}>Seu nome</Text>
        <TextInput
          style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
          placeholder="Seu nome"
          placeholderTextColor={colors.muted}
          autoCapitalize="words"
          value={firstName}
          onChangeText={(value) => {
            setFirstName(value);
            clearFieldError('firstName');
          }}
        />
        {fieldErrors.firstName ? <Text style={[styles.fieldError, { color: colors.danger }]}>{fieldErrors.firstName}</Text> : null}
        <Text style={[styles.label, { color: colors.muted }]}>Seu sobrenome</Text>
        <TextInput
          style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
          placeholder="Seu sobrenome"
          placeholderTextColor={colors.muted}
          autoCapitalize="words"
          value={lastName}
          onChangeText={(value) => {
            setLastName(value);
            clearFieldError('lastName');
          }}
        />
        {fieldErrors.lastName ? <Text style={[styles.fieldError, { color: colors.danger }]}>{fieldErrors.lastName}</Text> : null}
        <Text style={[styles.label, { color: colors.muted }]}>Seu e-mail</Text>
        <TextInput
          style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
          placeholder="voce@email.com"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            clearFieldError('email');
          }}
        />
        {fieldErrors.email ? <Text style={[styles.fieldError, { color: colors.danger }]}>{fieldErrors.email}</Text> : null}
        <Text style={[styles.label, { color: colors.muted }]}>Sua senha</Text>
        <TextInput
          style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
          placeholder="Crie uma senha segura"
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            clearFieldError('password');
          }}
        />
        {fieldErrors.password ? <Text style={[styles.fieldError, { color: colors.danger }]}>{fieldErrors.password}</Text> : null}
      </Card>
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <PrimaryButton
        label={isSubmitting ? 'Criando...' : 'Criar conta'}
        onPress={handleRegister}
        disabled={isSubmitting}
      />
      <Pressable style={styles.link} onPress={() => navigation.navigate('Login')}>
        <Text style={[styles.linkText, { color: colors.primary }]}>Voltar para entrar</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  card: {
    gap: spacing.sm,
  },
  label: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
  },
  error: {},
  fieldError: {
    fontSize: 12,
  },
  link: {
    alignItems: 'center',
  },
  linkText: {
    fontWeight: '600',
  },
});
