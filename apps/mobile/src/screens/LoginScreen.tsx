import { MaterialIcons } from '@expo/vector-icons';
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

import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import { colors, radius, spacing } from '../theme/tokens';

export function LoginScreen({ navigation }: { navigation: any }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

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

    // Pulse animation for the icon
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [fadeAnim, slideAnim, pulseAnim]);

  const isEmailValid = email.trim().length > 0 && email.includes('@');
  const isPasswordValid = password.length >= 6;
  const isFormValid = isEmailValid && isPasswordValid;

  const handleLogin = async () => {
    setError('');
    Keyboard.dismiss();
    try {
      await signIn(email.trim(), password);
    } catch {
      setError('Nao foi possivel entrar. Verifique seus dados.');
    }
  };

  const getEmailBorderColor = () => {
    if (error) return colors.border;
    if (isEmailValid && !emailFocused) return colors.success;
    if (emailFocused) return colors.primary;
    return colors.border;
  };

  const getPasswordBorderColor = () => {
    if (error) return colors.danger;
    if (isPasswordValid && !passwordFocused) return colors.success;
    if (passwordFocused) return colors.primary;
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
              <Text style={styles.title}>Nexa</Text>
            </View>

            <Animated.View
              style={[
                styles.center,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.iconContainer,
                  { transform: [{ scale: pulseAnim }] },
                ]}
              >
                <MaterialIcons name="lock-open" size={32} color={colors.primary} />
              </Animated.View>

              <Text style={styles.headline}>Bem-vindo de volta!</Text>
              <Text style={styles.subheadline}>
                Uma visao clara para suas escolhas.
              </Text>

              <View style={styles.formContainer}>
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>E-mail</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={[
                        styles.input,
                        { borderColor: getEmailBorderColor() },
                        emailFocused && styles.inputFocused,
                      ]}
                      placeholder="voce@email.com"
                      placeholderTextColor={colors.muted}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      autoCorrect={false}
                      value={email}
                      onChangeText={(text) => {
                        setEmail(text);
                        if (error) setError('');
                      }}
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
                      accessibilityLabel="E-mail"
                    />
                    {isEmailValid && !emailFocused && (
                      <View style={styles.validIcon}>
                        <MaterialIcons
                          name="check-circle"
                          size={22}
                          color={colors.success}
                        />
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Senha</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={[
                        styles.input,
                        { borderColor: getPasswordBorderColor() },
                        passwordFocused && styles.inputFocused,
                      ]}
                      placeholder="Digite sua senha"
                      placeholderTextColor={colors.muted}
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        if (error) setError('');
                      }}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                      accessibilityLabel="Senha"
                    />
                    <Pressable
                      style={styles.eyeIcon}
                      onPress={() => setShowPassword(!showPassword)}
                      accessibilityLabel={
                        showPassword ? 'Ocultar senha' : 'Mostrar senha'
                      }
                    >
                      <MaterialIcons
                        name={showPassword ? 'visibility-off' : 'visibility'}
                        size={22}
                        color={colors.muted}
                      />
                    </Pressable>
                  </View>
                </View>

                {error ? (
                  <View style={styles.errorContainer}>
                    <MaterialIcons
                      name="error-outline"
                      size={16}
                      color={colors.danger}
                    />
                    <Text style={styles.error}>{error}</Text>
                  </View>
                ) : null}
              </View>
            </Animated.View>

            <View style={styles.footer}>
              <PrimaryButton
                label="Entrar"
                onPress={handleLogin}
                disabled={!isFormValid}
                accessibilityLabel="Entrar na conta"
                gradientColors={
                  isFormValid
                    ? [colors.primary, '#6366f1']
                    : ['#a5b4fc', '#a5b4fc']
                }
                pressScale={0.98}
                buttonStyle={styles.button}
                rightIcon={
                  <MaterialIcons name="arrow-forward" size={18} color="#fff" />
                }
              />

              <View style={styles.registerContainer}>
                <Text style={styles.registerText}>Ainda nao tem conta?</Text>
                <Pressable onPress={() => navigation.navigate('Register')}>
                  <Text style={styles.registerLink}>Criar minha conta</Text>
                </Pressable>
              </View>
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
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 1,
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
    textAlign: 'center',
  },
  formContainer: {
    width: '100%',
    gap: spacing.md,
  },
  inputWrapper: {
    gap: spacing.xs,
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '500',
    marginLeft: spacing.xs,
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
    fontSize: 16,
    color: colors.text,
    backgroundColor: '#ffffff',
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
  eyeIcon: {
    position: 'absolute',
    right: spacing.md,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    padding: spacing.xs,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.lg,
  },
  button: {
    borderRadius: radius.lg,
    height: 56,
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  registerText: {
    color: colors.muted,
    fontSize: 14,
  },
  registerLink: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
});
