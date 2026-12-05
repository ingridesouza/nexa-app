import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressDots } from '../../components/ProgressDots';
import { Screen } from '../../components/Screen';
import { useAuth } from '../../contexts/AuthContext';
import { useRegisterFlow } from '../../contexts/RegisterFlowContext';
import { useColors } from '../../contexts/ThemeContext';
import type { RegisterFlowParamList } from '../../navigation/RegisterFlow';
import { radius, spacing } from '../../theme/tokens';

export function RegisterConfirmScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RegisterFlowParamList>>();
  const colors = useColors();
  const { signUp } = useAuth();
  const { state, reset } = useRegisterFlow();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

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
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, scaleAnim]);

  const maskedPassword = '••••••••';

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);

    try {
      await signUp(state.email, state.password, state.fullName);
      reset();
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: Record<string, string[]> } };
      const data = axiosError?.response?.data;

      if (data?.email) {
        setError(
          data.email[0] === 'user with this email already exists.'
            ? 'Este email ja esta em uso.'
            : data.email[0],
        );
      } else if (data?.password) {
        setError(data.password[0]);
      } else {
        setError('Nao foi possivel criar conta. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const FieldRow = ({
    icon,
    label,
    value,
    onEdit,
    accessibilityLabel,
  }: {
    icon: keyof typeof MaterialIcons.glyphMap;
    label: string;
    value: string;
    onEdit: () => void;
    accessibilityLabel: string;
  }) => (
    <View style={styles.fieldRow}>
      <View style={[styles.fieldIcon, { backgroundColor: `${colors.primary}15` }]}>
        <MaterialIcons name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.fieldContent}>
        <Text style={[styles.fieldLabel, { color: colors.muted }]}>{label}</Text>
        <Text style={[styles.fieldValue, { color: colors.text }]} numberOfLines={1}>
          {value}
        </Text>
      </View>
      <Pressable
        onPress={onEdit}
        style={[styles.editButton, { backgroundColor: `${colors.primary}10` }]}
        accessibilityLabel={accessibilityLabel}
      >
        <MaterialIcons name="edit" size={18} color={colors.primary} />
      </Pressable>
    </View>
  );

  return (
    <Screen
      contentStyle={styles.screen}
      gradientColors={[colors.surface, colors.backgroundTop]}
      gradientStart={{ x: 0.5, y: 0 }}
      gradientEnd={{ x: 0.5, y: 1 }}
    >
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
              onPress={() => navigation.goBack()}
              accessibilityLabel="Voltar"
            >
              <MaterialIcons name="chevron-left" size={24} color={colors.text} />
            </Pressable>
            <Text style={[styles.title, { color: colors.text }]}>Revisar</Text>
            <View style={styles.backPlaceholder} />
          </View>

          <ProgressDots total={4} activeIndex={3} style={styles.progress} />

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
                { backgroundColor: `${colors.primary}15`, transform: [{ scale: scaleAnim }] },
              ]}
            >
              <Text style={styles.iconEmoji}>🎉</Text>
            </Animated.View>

            <Text style={[styles.headline, { color: colors.text }]}>Quase la!</Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>Confira seus dados antes de finalizar</Text>

            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              <FieldRow
                icon="person"
                label="NOME"
                value={state.fullName}
                onEdit={() => navigation.navigate('RegisterName')}
                accessibilityLabel="Editar nome"
              />

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <FieldRow
                icon="email"
                label="E-MAIL"
                value={state.email}
                onEdit={() => navigation.navigate('RegisterEmail')}
                accessibilityLabel="Editar email"
              />

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <FieldRow
                icon="lock"
                label="SENHA"
                value={maskedPassword}
                onEdit={() => navigation.navigate('RegisterPassword')}
                accessibilityLabel="Editar senha"
              />
            </View>

            {error ? (
              <View style={[styles.errorContainer, { backgroundColor: `${colors.danger}10` }]}>
                <MaterialIcons name="error-outline" size={16} color={colors.danger} />
                <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
              </View>
            ) : null}
          </Animated.View>

          <View style={styles.footer}>
            <PrimaryButton
              label={isSubmitting ? 'Criando conta...' : 'Criar minha conta'}
              onPress={handleSubmit}
              disabled={isSubmitting}
              accessibilityLabel="Criar conta"
              gradientColors={[colors.primary, colors.primaryLight]}
              pressScale={0.98}
              buttonStyle={styles.button}
              rightIcon={
                !isSubmitting ? (
                  <MaterialIcons name="check" size={20} color="#fff" />
                ) : undefined
              }
            />
            <Text style={[styles.termsText, { color: colors.muted }]}>
              Ao criar sua conta, voce concorda com nossos{' '}
              <Text style={[styles.termsLink, { color: colors.primary }]}>Termos de Uso</Text> e{' '}
              <Text style={[styles.termsLink, { color: colors.primary }]}>Politica de Privacidade</Text>
            </Text>
          </View>
        </View>
      </View>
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
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  iconEmoji: {
    fontSize: 40,
  },
  headline: {
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  card: {
    width: '100%',
    borderRadius: radius.lg,
    padding: spacing.md,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  fieldIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldContent: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 11,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  fieldValue: {
    fontSize: 15,
    fontWeight: '500',
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    marginLeft: 52,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  error: {
    fontSize: 13,
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  button: {
    borderRadius: radius.lg,
    height: 56,
  },
  termsText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    fontWeight: '500',
  },
});
