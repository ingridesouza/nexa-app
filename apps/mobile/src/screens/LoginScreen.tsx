import React, { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { AuthShell } from '../components/AuthShell';
import { Field } from '../components/Field';
import { PrimaryButton } from '../components/PrimaryButton';
import { Text } from '../components/Text';
import { useAuth } from '../contexts/AuthContext';
import { useColors } from '../contexts/ThemeContext';
import { spacing } from '../theme/tokens';

export function LoginScreen({ navigation }: { navigation: any }) {
  const colors = useColors();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    Keyboard.dismiss();
    try {
      await signIn(email.trim(), password);
    } catch {
      setError('Não foi possível entrar. Verifique seus dados.');
    }
  };

  return (
    <AuthShell
      title={'Bem-vindo\nde volta'}
      hint="Uma visão clara para suas escolhas."
      footer={
        <>
          <PrimaryButton
            label="Entrar"
            onPress={handleLogin}
            accessibilityLabel="Entrar na conta"
            pressScale={0.98}
          />
          <View style={styles.row}>
            <Text style={[styles.small, { color: colors.muted }]}>Ainda não tem conta?</Text>
            <Pressable
              onPress={() => navigation.navigate('Register')}
              accessibilityRole="button"
              hitSlop={12}
            >
              <Text style={[styles.link, { color: colors.text }]}>Criar minha conta</Text>
            </Pressable>
          </View>
        </>
      }
    >
      <Field
        label="E-mail"
        placeholder="voce@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        valid={email.trim().length > 0 && email.includes('@')}
        onChangeText={(text) => {
          setEmail(text);
          setError('');
        }}
      />
      <Field
        label="Senha"
        placeholder="Digite sua senha"
        secret
        value={password}
        invalid={!!error}
        onChangeText={(text) => {
          setPassword(text);
          setError('');
        }}
        onSubmitEditing={handleLogin}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[styles.small, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  small: {
    fontSize: 14,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
  },
});
