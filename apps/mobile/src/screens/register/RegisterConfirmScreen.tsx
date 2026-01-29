import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../components/Card';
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

          <View style={styles.center}>
            <Text style={styles.headline}>Tudo certo?</Text>
            <Text style={styles.subtitle}>Confira seus dados antes de criar a conta.</Text>

            <Card style={styles.card}>
              <View style={styles.fieldRow}>
                <View style={styles.fieldContent}>
                  <Text style={styles.fieldLabel}>NOME</Text>
                  <Text style={styles.fieldValue}>{state.fullName}</Text>
                </View>
                <Pressable
                  onPress={() => navigation.navigate('RegisterName')}
                  accessibilityLabel="Editar nome"
                >
                  <Text style={styles.editLink}>Editar</Text>
                </Pressable>
              </View>

              <View style={styles.divider} />

              <View style={styles.fieldRow}>
                <View style={styles.fieldContent}>
                  <Text style={styles.fieldLabel}>E-MAIL</Text>
                  <Text style={styles.fieldValue}>{state.email}</Text>
                </View>
                <Pressable
                  onPress={() => navigation.navigate('RegisterEmail')}
                  accessibilityLabel="Editar email"
                >
                  <Text style={styles.editLink}>Editar</Text>
                </Pressable>
              </View>

              <View style={styles.divider} />

              <View style={styles.fieldRow}>
                <View style={styles.fieldContent}>
                  <Text style={styles.fieldLabel}>SENHA</Text>
                  <Text style={styles.fieldValue}>{maskedPassword}</Text>
                </View>
                <Pressable
                  onPress={() => navigation.navigate('RegisterPassword')}
                  accessibilityLabel="Editar senha"
                >
                  <Text style={styles.editLink}>Editar</Text>
                </Pressable>
              </View>
            </Card>

            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>

          <View style={styles.footer}>
            <PrimaryButton
              label={isSubmitting ? 'Criando...' : 'Criar conta'}
              onPress={handleSubmit}
              disabled={isSubmitting}
              accessibilityLabel="Criar conta"
              gradientColors={[colors.primary, colors.primary]}
              pressScale={0.98}
              buttonStyle={styles.button}
            />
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
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  headline: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.text,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  card: {
    width: '100%',
    padding: spacing.md,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  fieldContent: {
    flex: 1,
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 11,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  fieldValue: {
    color: colors.text,
    fontSize: 16,
  },
  editLink: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    textAlign: 'center',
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
