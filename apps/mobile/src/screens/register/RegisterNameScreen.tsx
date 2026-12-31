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

const MAX_NAME = 80;

export function RegisterNameScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RegisterFlowParamList>>();
  const colors = useColors();
  const { state, setFullName } = useRegisterFlow();
  const [name, setName] = useState(state.fullName);
  const [error, setError] = useState('');

  const isValid = name.trim().length >= 2;

  const handleChangeText = (text: string) => {
    setName(text);
    if (error) setError('');
  };

  const handleContinue = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Informe seu nome.');
      return;
    }
    if (trimmed.length > MAX_NAME) {
      setError(`Nome deve ter no máximo ${MAX_NAME} caracteres.`);
      return;
    }
    setFullName(trimmed);
    navigation.navigate('RegisterEmail');
  };

  const handleBack = () => {
    navigation.getParent()?.goBack();
  };

  return (
    <AuthShell
      title={'Prazer em\nconhecer!'}
      hint="Como podemos te chamar?"
      progress={1 / 4}
      onBack={handleBack}
      footer={
        <PrimaryButton
          label="Continuar"
          onPress={handleContinue}
          disabled={!isValid}
          accessibilityLabel="Continuar para email"
          pressScale={0.98}
        />
      }
    >
      <Field
        label="Nome completo"
        placeholder="Seu nome completo"
        autoCapitalize="words"
        autoCorrect={false}
        autoFocus
        maxLength={MAX_NAME}
        value={name}
        valid={isValid}
        invalid={!!error}
        onChangeText={handleChangeText}
        onSubmitEditing={handleContinue}
      />
      <Text style={[styles.helper, { color: error ? colors.danger : colors.muted }]}>
        {error || 'Use o nome que preferir. Pode mudar depois.'}
      </Text>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  helper: {
    fontSize: 13,
  },
});
