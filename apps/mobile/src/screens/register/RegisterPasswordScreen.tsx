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
      return 'Media';
    case 'strong':
      return 'Forte';
  }
}

function getStrengthColor(strength: PasswordStrength): string {
  switch (strength) {
    case 'weak':
      return colors.danger;
    case 'medium':
      return '#f59e0b';
    case 'strong':
      return colors.success;
  }
}

export function RegisterPasswordScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RegisterFlowParamList>>();
  const { state, setPassword } = useRegisterFlow();
  const [password, setPasswordLocal] = useState(state.password);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const strengthAnim = useRef(new Animated.Value(0)).current;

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

  const strength = getPasswordStrength(password);
  const strengthPercent = strength === 'weak' ? 0.33 : strength === 'medium' ? 0.66 : 1;
  const isValid = password.length >= MIN_PASSWORD;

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
      setError(`A senha deve ter no minimo ${MIN_PASSWORD} caracteres.`);
      return;
    }
    setPassword(password);
    navigation.navigate('RegisterConfirm');
  };

  const getInputBorderColor = () => {
    if (error) return colors.danger;
    if (isFocused) return colors.primary;
    if (isValid) return getStrengthColor(strength);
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
                onPress={() => navigation.goBack()}
                accessibilityLabel="Voltar"
              >
                <MaterialIcons name="chevron-left" size={24} color={colors.text} />
              </Pressable>
              <Text style={styles.title}>Criar conta</Text>
              <View style={styles.backPlaceholder} />
            </View>

            <ProgressDots total={4} activeIndex={2} style={styles.progress} />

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
                <MaterialIcons name="lock" size={36} color={colors.primary} />
              </View>

              <Text style={styles.headline}>Crie uma senha</Text>
              <Text style={styles.subheadline}>Proteja sua conta com uma senha forte</Text>

              <View style={styles.inputContainer}>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: getInputBorderColor() },
                    isFocused && styles.inputFocused,
                  ]}
                  placeholder="Minimo 8 caracteres"
                  placeholderTextColor={colors.muted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                  value={password}
                  onChangeText={handleChangeText}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  accessibilityLabel="Senha"
                  accessibilityHint="Crie uma senha segura"
                />
                <Pressable
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(!showPassword)}
                  accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  <MaterialIcons
                    name={showPassword ? 'visibility-off' : 'visibility'}
                    size={22}
                    color={colors.muted}
                  />
                </Pressable>
              </View>

              {password.length > 0 && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBar}>
                    <Animated.View
                      style={[
                        styles.strengthFill,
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
                  <Text style={[styles.strengthLabel, { color: getStrengthColor(strength) }]}>
                    {getStrengthLabel(strength)}
                  </Text>
                </View>
              )}

              {error ? (
                <View style={styles.errorContainer}>
                  <MaterialIcons name="error-outline" size={14} color={colors.danger} />
                  <Text style={styles.error}>{error}</Text>
                </View>
              ) : (
                <View style={styles.tipsContainer}>
                  <View style={styles.tipRow}>
                    <MaterialIcons
                      name={password.length >= MIN_PASSWORD ? 'check-circle' : 'radio-button-unchecked'}
                      size={16}
                      color={password.length >= MIN_PASSWORD ? colors.success : colors.muted}
                    />
                    <Text style={[styles.tipText, password.length >= MIN_PASSWORD && styles.tipDone]}>
                      Minimo 8 caracteres
                    </Text>
                  </View>
                  <View style={styles.tipRow}>
                    <MaterialIcons
                      name={/[A-Z]/.test(password) && /[a-z]/.test(password) ? 'check-circle' : 'radio-button-unchecked'}
                      size={16}
                      color={/[A-Z]/.test(password) && /[a-z]/.test(password) ? colors.success : colors.muted}
                    />
                    <Text style={[styles.tipText, /[A-Z]/.test(password) && /[a-z]/.test(password) && styles.tipDone]}>
                      Letras maiusculas e minusculas
                    </Text>
                  </View>
                  <View style={styles.tipRow}>
                    <MaterialIcons
                      name={/\d/.test(password) || /[!@#$%^&*(),.?":{}|<>]/.test(password) ? 'check-circle' : 'radio-button-unchecked'}
                      size={16}
                      color={/\d/.test(password) || /[!@#$%^&*(),.?":{}|<>]/.test(password) ? colors.success : colors.muted}
                    />
                    <Text style={[styles.tipText, (/\d/.test(password) || /[!@#$%^&*(),.?":{}|<>]/.test(password)) && styles.tipDone]}>
                      Numeros ou simbolos
                    </Text>
                  </View>
                </View>
              )}
            </Animated.View>

            <View style={styles.footer}>
              <PrimaryButton
                label="Continuar"
                onPress={handleContinue}
                disabled={!isValid}
                accessibilityLabel="Continuar para revisao"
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
    paddingRight: 50,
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
  eyeButton: {
    position: 'absolute',
    right: spacing.md,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  strengthContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  strengthBar: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 3,
  },
  strengthLabel: {
    fontSize: 12,
    fontWeight: '600',
    width: 50,
    textAlign: 'right',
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
  tipsContainer: {
    width: '100%',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tipText: {
    fontSize: 13,
    color: colors.muted,
  },
  tipDone: {
    color: colors.success,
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
