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
import type { RegisterFlowParamList } from '../../navigation/RegisterFlow';
import { colors, radius, spacing } from '../../theme/tokens';

export function RegisterConfirmScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RegisterFlowParamList>>();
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
      <View style={styles.fieldIcon}>
        <MaterialIcons name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.fieldContent}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={styles.fieldValue} numberOfLines={1}>
          {value}
        </Text>
      </View>
      <Pressable
        onPress={onEdit}
        style={styles.editButton}
        accessibilityLabel={accessibilityLabel}
      >
        <MaterialIcons name="edit" size={18} color={colors.primary} />
      </Pressable>
    </View>
  );

  return (
    <Screen
      contentStyle={styles.screen}
      gradientColors={['#ffffff', '#f1ecff']}
      gradientStart={{ x: 0.5, y: 0 }}
      gradientEnd={{ x: 0.5, y: 1 }}
    >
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
            <Text style={styles.title}>Revisar</Text>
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
                { transform: [{ scale: scaleAnim }] },
              ]}
            >
              <Text style={styles.iconEmoji}>🎉</Text>
            </Animated.View>

            <Text style={styles.headline}>Quase la!</Text>
            <Text style={styles.subtitle}>Confira seus dados antes de finalizar</Text>

            <View style={styles.card}>
              <FieldRow
                icon="person"
                label="NOME"
                value={state.fullName}
                onEdit={() => navigation.navigate('RegisterName')}
                accessibilityLabel="Editar nome"
              />

              <View style={styles.divider} />

              <FieldRow
                icon="email"
                label="E-MAIL"
                value={state.email}
                onEdit={() => navigation.navigate('RegisterEmail')}
                accessibilityLabel="Editar email"
              />

              <View style={styles.divider} />

              <FieldRow
                icon="lock"
                label="SENHA"
                value={maskedPassword}
                onEdit={() => navigation.navigate('RegisterPassword')}
                accessibilityLabel="Editar senha"
              />
            </View>

            {error ? (
              <View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={16} color={colors.danger} />
                <Text style={styles.error}>{error}</Text>
              </View>
            ) : null}
          </Animated.View>

          <View style={styles.footer}>
            <PrimaryButton
              label={isSubmitting ? 'Criando conta...' : 'Criar minha conta'}
              onPress={handleSubmit}
              disabled={isSubmitting}
              accessibilityLabel="Criar conta"
              gradientColors={[colors.primary, '#6366f1']}
              pressScale={0.98}
              buttonStyle={styles.button}
              rightIcon={
                !isSubmitting ? (
                  <MaterialIcons name="check" size={20} color="#fff" />
                ) : undefined
              }
            />
            <Text style={styles.termsText}>
              Ao criar sua conta, voce concorda com nossos{' '}
              <Text style={styles.termsLink}>Termos de Uso</Text> e{' '}
              <Text style={styles.termsLink}>Politica de Privacidade</Text>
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
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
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
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  card: {
    width: '100%',
    backgroundColor: '#ffffff',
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
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldContent: {
    flex: 1,
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 11,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  fieldValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '500',
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 52,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    backgroundColor: 'rgba(185, 28, 28, 0.08)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  error: {
    color: colors.danger,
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
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: colors.primary,
    fontWeight: '500',
  },
});
