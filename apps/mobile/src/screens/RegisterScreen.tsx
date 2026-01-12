import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput } from 'react-native';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useAuth } from '../contexts/AuthContext';
import { colors, radius, spacing } from '../theme/tokens';

const MAX_NAME = 80;

type FieldErrors = {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
};

export function RegisterScreen({ navigation }: { navigation: any }) {
  const { signUp } = useAuth();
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
        <Text style={styles.label}>Seu nome</Text>
        <TextInput
          style={styles.input}
          placeholder="Seu nome"
          placeholderTextColor={colors.muted}
          autoCapitalize="words"
          value={firstName}
          onChangeText={(value) => {
            setFirstName(value);
            clearFieldError('firstName');
          }}
        />
        {fieldErrors.firstName ? <Text style={styles.fieldError}>{fieldErrors.firstName}</Text> : null}
        <Text style={styles.label}>Seu sobrenome</Text>
        <TextInput
          style={styles.input}
          placeholder="Seu sobrenome"
          placeholderTextColor={colors.muted}
          autoCapitalize="words"
          value={lastName}
          onChangeText={(value) => {
            setLastName(value);
            clearFieldError('lastName');
          }}
        />
        {fieldErrors.lastName ? <Text style={styles.fieldError}>{fieldErrors.lastName}</Text> : null}
        <Text style={styles.label}>Seu e-mail</Text>
        <TextInput
          style={styles.input}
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
        {fieldErrors.email ? <Text style={styles.fieldError}>{fieldErrors.email}</Text> : null}
        <Text style={styles.label}>Sua senha</Text>
        <TextInput
          style={styles.input}
          placeholder="Crie uma senha segura"
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            clearFieldError('password');
          }}
        />
        {fieldErrors.password ? <Text style={styles.fieldError}>{fieldErrors.password}</Text> : null}
      </Card>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton
        label={isSubmitting ? 'Criando...' : 'Criar conta'}
        onPress={handleRegister}
        disabled={isSubmitting}
      />
      <Pressable style={styles.link} onPress={() => navigation.navigate('Login')}>
        <Text style={styles.linkText}>Voltar para entrar</Text>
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
    color: colors.muted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
    backgroundColor: '#f8fafc',
  },
  error: {
    color: colors.danger,
  },
  fieldError: {
    color: colors.danger,
    fontSize: 12,
  },
  link: {
    alignItems: 'center',
  },
  linkText: {
    color: colors.primary,
    fontWeight: '600',
  },
});
