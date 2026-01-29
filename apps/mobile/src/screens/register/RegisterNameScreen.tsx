import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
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
  const [isFocused, setIsFocused] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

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
      setError(`Nome deve ter no maximo ${MAX_NAME} caracteres.`);
      return;
    }
    setFullName(trimmed);
    navigation.navigate('RegisterEmail');
  };

  const handleBack = () => {
    navigation.getParent()?.goBack();
  };

  const getInputBorderColor = () => {
    if (error) return colors.danger;
    if (isValid && !isFocused) return colors.success;
    if (isFocused) return colors.primary;
    return colors.border;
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

            <Animated.View
              style={[
                styles.center,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <View style={styles.iconContainer}>
                <Text style={styles.iconEmoji}>👋</Text>
              </View>

              <Text style={styles.headline}>Prazer em conhecer!</Text>
              <Text style={styles.subheadline}>Como podemos te chamar?</Text>

              <View style={styles.inputContainer}>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: getInputBorderColor() },
                    isFocused && styles.inputFocused,
                  ]}
                  placeholder="Seu nome completo"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="words"
                  autoCorrect={false}
                  autoFocus
                  maxLength={MAX_NAME}
                  value={name}
                  onChangeText={handleChangeText}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  accessibilityLabel="Nome completo"
                  accessibilityHint="Digite seu nome para continuar"
                />
                {isValid && !isFocused && (
                  <View style={styles.validIcon}>
                    <MaterialIcons name="check-circle" size={22} color={colors.success} />
                  </View>
                )}
              </View>

              {error ? (
                <View style={styles.errorContainer}>
                  <MaterialIcons name="error-outline" size={14} color={colors.danger} />
                  <Text style={styles.error}>{error}</Text>
                </View>
              ) : (
                <Text style={styles.helper}>
                  Use o nome que preferir. Pode mudar depois.
                </Text>
              )}
            </Animated.View>

            <View style={styles.footer}>
              <PrimaryButton
                label="Continuar"
                onPress={handleContinue}
                disabled={!isValid}
                accessibilityLabel="Continuar para email"
                gradientColors={isValid ? [colors.primary, '#6366f1'] : ['#a5b4fc', '#a5b4fc']}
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
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  iconEmoji: {
    fontSize: 36,
  },
  headline: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  subheadline: {
    fontSize: 16,
    color: colors.muted,
    marginBottom: spacing.lg,
  },
  inputContainer: {
    width: '100%',
    position: 'relative',
  },
  input: {
    width: '100%',
    borderWidth: 2,
    borderRadius: radius.md,
    padding: spacing.md,
    paddingRight: 48,
    fontSize: 18,
    color: colors.text,
    backgroundColor: '#ffffff',
    textAlign: 'center',
  },
  inputFocused: {
    backgroundColor: '#fefefe',
    shadowColor: colors.primary,
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  validIcon: {
    position: 'absolute',
    right: spacing.md,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.xs,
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
    marginTop: spacing.xs,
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
