import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressDots } from '../../components/ProgressDots';
import { Screen } from '../../components/Screen';
import { useRegisterFlow } from '../../contexts/RegisterFlowContext';
import type { RegisterFlowParamList } from '../../navigation/RegisterFlow';
import { colors, radius, spacing } from '../../theme/tokens';

const MAX_NAME = 80;

export function RegisterNameScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RegisterFlowParamList>>();
  const { state, setFullName } = useRegisterFlow();
  const [name, setName] = useState(state.fullName);
  const [error, setError] = useState('');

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
      setError(`Nome deve ter no maximo ${MAX_NAME} caracteres.`);
      return;
    }
    setFullName(trimmed);
    navigation.navigate('RegisterEmail');
  };

  const handleBack = () => {
    navigation.getParent()?.goBack();
  };

  return (
    <Screen
      contentStyle={styles.screen}
      gradientColors={['#ffffff', '#f1ecff']}
      gradientStart={{ x: 0.5, y: 0 }}
      gradientEnd={{ x: 0.5, y: 1 }}
      keyboardAvoiding
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.wrapper}>
          <View pointerEvents="none" style={styles.blobLayer}>
            <View style={[styles.blob, styles.blobTopLeft]} />
            <View style={[styles.blob, styles.blobTopRight]} />
            <View style={[styles.blob, styles.blobBottomLeft]} />
            <View style={[styles.blob, styles.blobBottomRight]} />
          </View>

          <View style={styles.content}>
            <View style={styles.topBar}>
              <Pressable
                style={styles.backButton}
                onPress={handleBack}
                accessibilityLabel="Voltar"
              >
                <MaterialIcons name="chevron-left" size={24} color={colors.text} />
              </Pressable>
              <Text style={styles.title}>Criar conta</Text>
              <View style={styles.backPlaceholder} />
            </View>

            <ProgressDots total={4} activeIndex={0} style={styles.progress} />

            <View style={styles.center}>
              <Text style={styles.headline}>Como podemos te chamar?</Text>
              <TextInput
                style={styles.input}
                placeholder="Seu nome completo"
                placeholderTextColor={colors.muted}
                autoCapitalize="words"
                autoCorrect={false}
                autoFocus
                maxLength={MAX_NAME}
                value={name}
                onChangeText={handleChangeText}
                accessibilityLabel="Nome completo"
                accessibilityHint="Digite seu nome para continuar"
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Text style={styles.helper}>Use o nome que preferir. Pode mudar depois.</Text>
            </View>

            <View style={styles.footer}>
              <PrimaryButton
                label="Continuar"
                onPress={handleContinue}
                accessibilityLabel="Continuar para email"
                gradientColors={[colors.primary, colors.primary]}
                pressScale={0.98}
                buttonStyle={styles.button}
                rightIcon={<MaterialIcons name="arrow-forward" size={18} color="#fff" />}
              />
            </View>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: 0,
  },
  wrapper: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  blobLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  blob: {
    position: 'absolute',
    opacity: 0.35,
  },
  blobTopLeft: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(124, 58, 237, 0.16)',
    top: -80,
    left: -60,
  },
  blobTopRight: {
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(99, 102, 241, 0.18)',
    top: -100,
    right: -120,
  },
  blobBottomLeft: {
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    bottom: -120,
    left: -80,
  },
  blobBottomRight: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(124, 58, 237, 0.12)',
    bottom: -80,
    right: -60,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  progress: {
    marginTop: spacing.sm,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  headline: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 18,
    color: colors.text,
    backgroundColor: '#f8fafc',
    textAlign: 'center',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  helper: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  button: {
    borderRadius: radius.lg,
    height: 56,
  },
});
