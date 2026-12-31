import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AuthShell } from '../../components/AuthShell';
import { Field } from '../../components/Field';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Text } from '../../components/Text';
import { useRegisterFlow } from '../../contexts/RegisterFlowContext';
import { useColors } from '../../contexts/ThemeContext';
import type { RegisterFlowParamList } from '../../navigation/RegisterFlow';
import { radius, spacing } from '../../theme/tokens';

const MIN_PASSWORD = 8;

type PasswordStrength = 'weak' | 'medium' | 'strong';

function getPasswordStrength(password: string): PasswordStrength {
  if (password.length < MIN_PASSWORD) return 'weak';
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChars = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  const score = [hasUpperCase, hasLowerCase, hasNumbers, hasSpecialChars].filter(Boolean).length;
  if (score >= 3 && password.length >= 10) return 'strong';
  if (score >= 2) return 'medium';
  return 'weak';
}

function getStrengthLabel(strength: PasswordStrength): string {
  switch (strength) {
    case 'weak':
      return 'Fraca';
    case 'medium':
      return 'Média';
    case 'strong':
      return 'Forte';
  }
}

export function RegisterPasswordScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RegisterFlowParamList>>();
  const colors = useColors();
  const { state, setPassword } = useRegisterFlow();
  const [password, setPasswordLocal] = useState(state.password);
  const [error, setError] = useState('');

  const strengthAnim = useRef(new Animated.Value(0)).current;

  const strength = getPasswordStrength(password);
  const strengthPercent = strength === 'weak' ? 0.33 : strength === 'medium' ? 0.66 : 1;
  const isValid = password.length >= MIN_PASSWORD;

  const getStrengthColor = (str: PasswordStrength): string => {
    switch (str) {
      case 'weak':
        return colors.danger;
      case 'medium':
        return colors.warning;
      case 'strong':
        return colors.success;
    }
  };

  useEffect(() => {
    Animated.timing(strengthAnim, {
      toValue: password.length > 0 ? strengthPercent : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [strengthAnim, strengthPercent, password.length]);

  const handleChangeText = (text: string) => {
    setPasswordLocal(text);
    if (error) setError('');
  };

  const handleContinue = () => {
    if (!password) {
      setError('Crie uma senha.');
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(`A senha deve ter no mínimo ${MIN_PASSWORD} caracteres.`);
      return;
    }
    setPassword(password);
    navigation.navigate('RegisterConfirm');
  };

  const tips = [
    { label: 'Mínimo de 8 caracteres', done: isValid },
    { label: 'Letras maiúsculas e minúsculas', done: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: 'Números ou símbolos', done: /\d|[!@#$%^&*(),.?":{}|<>]/.test(password) },
  ];

  return (
    <AuthShell
      title={'Crie uma\nsenha'}
      hint="Ela protege tudo o que você guardar aqui."
      progress={3 / 4}
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          label="Continuar"
          onPress={handleContinue}
          disabled={!isValid}
          accessibilityLabel="Continuar para revisão"
          pressScale={0.98}
        />
      }
    >
      <Field
        label="Senha"
        placeholder="Mínimo de 8 caracteres"
        secret
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        value={password}
        invalid={!!error}
        onChangeText={handleChangeText}
        onSubmitEditing={handleContinue}
      />
      {password.length > 0 ? (
        <View style={styles.strength}>
          <View style={[styles.bar, { backgroundColor: colors.border }]}>
            <Animated.View
              style={[
                styles.fill,
                {
                  width: strengthAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                  backgroundColor: getStrengthColor(strength),
                },
              ]}
            />
          </View>
          <Text style={[styles.tip, { color: getStrengthColor(strength) }]}>
            {getStrengthLabel(strength)}
          </Text>
        </View>
      ) : null}
      {error ? (
        <Text style={[styles.tip, { color: colors.danger }]}>{error}</Text>
      ) : (
        tips.map((tip) => (
          <View key={tip.label} style={styles.row}>
            <Feather
              name={tip.done ? 'check-circle' : 'circle'}
              size={15}
              color={tip.done ? colors.success : colors.muted}
            />
            <Text style={[styles.tip, { color: tip.done ? colors.success : colors.muted }]}>
              {tip.label}
            </Text>
          </View>
        ))
      )}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  strength: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bar: {
    flex: 1,
    height: 6,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tip: {
    fontSize: 13,
  },
});
