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
import { useColors } from '../../contexts/ThemeContext';
import type { RegisterFlowParamList } from '../../navigation/RegisterFlow';
import { radius, spacing } from '../../theme/tokens';

const MAX_NAME = 80;

export function RegisterNameScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RegisterFlowParamList>>();
  const colors = useColors();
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
      gradientColors={[colors.surface, colors.backgroundTop]}
      gradientStart={{ x: 0.5, y: 0 }}
      gradientEnd={{ x: 0.5, y: 1 }}
      keyboardAvoiding
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.wrapper}>
          <View pointerEvents="none" style={styles.blobLayer}>
            <View style={[styles.blob, styles.blobBase, { backgroundColor: `${colors.primary}15`, top: -80, left: -60, width: 220, height: 220, borderRadius: 110 }]} />
            <View style={[styles.blob, styles.blobBase, { backgroundColor: `${colors.primaryDark}18`, top: -100, right: -120, width: 260, height: 260, borderRadius: 130 }]} />
            <View style={[styles.blob, styles.blobBase, { backgroundColor: `${colors.success}12`, bottom: -120, left: -80, width: 240, height: 240, borderRadius: 120 }]} />
            <View style={[styles.blob, styles.blobBase, { backgroundColor: `${colors.primary}12`, bottom: -80, right: -60, width: 200, height: 200, borderRadius: 100 }]} />
          </View>

          <View style={styles.content}>
            <View style={styles.topBar}>
              <Pressable
                style={[styles.backButton, { backgroundColor: colors.surface, borderColor: `${colors.muted}30` }]}
                onPress={handleBack}
                accessibilityLabel="Voltar"
              >
                <MaterialIcons name="chevron-left" size={24} color={colors.text} />
              </Pressable>
              <Text style={[styles.title, { color: colors.text }]}>Criar conta</Text>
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
              <View style={[styles.iconContainer, { backgroundColor: `${colors.primary}15` }]}>
                <Text style={styles.iconEmoji}>👋</Text>
              </View>

              <Text style={[styles.headline, { color: colors.text }]}>Prazer em conhecer!</Text>
              <Text style={[styles.subheadline, { color: colors.muted }]}>Como podemos te chamar?</Text>

              <View style={styles.inputContainer}>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: getInputBorderColor(), color: colors.text, backgroundColor: colors.surface },
                    isFocused && [styles.inputFocused, { shadowColor: colors.primary }],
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
                  <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
                </View>
              ) : (
                <Text style={[styles.helper, { color: colors.muted }]}>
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
                gradientColors={isValid ? [colors.primary, colors.primaryLight] : [colors.border, colors.border]}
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
  blobBase: {
    position: 'absolute',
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
    borderWidth: 1,
  },
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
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
    textAlign: 'center',
  },
  subheadline: {
    fontSize: 16,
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
    textAlign: 'center',
  },
  inputFocused: {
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
    fontSize: 13,
  },
  helper: {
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
