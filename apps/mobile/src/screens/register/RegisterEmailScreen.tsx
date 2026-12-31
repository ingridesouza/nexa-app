import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import { AuthShell } from '../../components/AuthShell';
import { Field } from '../../components/Field';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Text } from '../../components/Text';
import { useRegisterFlow } from '../../contexts/RegisterFlowContext';
import { useColors } from '../../contexts/ThemeContext';
import type { RegisterFlowParamList } from '../../navigation/RegisterFlow';

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function RegisterEmailScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RegisterFlowParamList>>();
  const colors = useColors();
  const { state, setEmail } = useRegisterFlow();
  const [email, setEmailLocal] = useState(state.email);
  const [error, setError] = useState('');

  const isValid = EMAIL_REGEX.test(email.trim());

  const handleChangeText = (text: string) => {
    setEmailLocal(text);
    if (error) setError('');
  };

  const handleContinue = () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Informe seu e-mail.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('Informe um e-mail válido.');
      return;
    }
    setEmail(trimmed);
    navigation.navigate('RegisterPassword');
  };

  return (
    <AuthShell
      title={'Qual seu\ne-mail?'}
      hint="É com ele que você entra na sua conta."
      progress={2 / 4}
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          label="Continuar"
          onPress={handleContinue}
          disabled={!isValid}
          accessibilityLabel="Continuar para senha"
          pressScale={0.98}
        />
      }
    >
      <Field
        label="E-mail"
        placeholder="voce@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        value={email}
        valid={isValid}
        invalid={!!error}
        onChangeText={handleChangeText}
        onSubmitEditing={handleContinue}
      />
      <Text style={[styles.helper, { color: error ? colors.danger : colors.muted }]}>
        {error || 'Não se preocupe, não enviaremos spam.'}
      </Text>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  helper: {
    fontSize: 13,
  },
});
