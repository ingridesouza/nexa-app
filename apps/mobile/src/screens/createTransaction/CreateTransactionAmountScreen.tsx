import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressDots } from '../../components/ProgressDots';
import { Screen } from '../../components/Screen';
import { useCreateTransactionFlow } from '../../contexts/CreateTransactionFlowContext';
import { useColors } from '../../contexts/ThemeContext';
import type { CreateTransactionFlowParamList } from '../../navigation/CreateTransactionFlow';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import { formatCurrencyBRLFromCents, parseDigitsToCents } from '../../utils/formatCurrencyBRL';

export function CreateTransactionAmountScreen() {
  const colors = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<CreateTransactionFlowParamList>>();
  const { width } = useWindowDimensions();
  const { state, setAmountCents } = useCreateTransactionFlow();
  const [error, setError] = useState('');

  const fontSize = width < 360 ? 48 : 56;
  const formattedAmount = useMemo(
    () => formatCurrencyBRLFromCents(state.amountCents),
    [state.amountCents],
  );
  const isIncome = state.kind === 'INCOME';
  const title = isIncome ? 'Registrar entrada' : 'Registrar gasto';
  const headline = isIncome ? 'Quanto você recebeu?' : 'Quanto você gastou?';

  const handleChangeText = (text: string) => {
    const cents = parseDigitsToCents(text);
    setAmountCents(cents);
    if (error) {
      setError('');
    }
  };

  const handleContinue = () => {
    if (state.amountCents <= 0) {
      setError('Digite um valor maior que zero.');
      return;
    }
    navigation.navigate('CreateTransactionCategory');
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
            <View style={[styles.blob, styles.blobTopLeft, { backgroundColor: withAlpha(colors.primary, 0.12) }]} />
            <View style={[styles.blob, styles.blobTopRight, { backgroundColor: withAlpha(colors.accent, 0.14) }]} />
            <View
              style={[styles.blob, styles.blobBottomLeft, { backgroundColor: withAlpha(colors.success, 0.1) }]}
            />
            <View
              style={[styles.blob, styles.blobBottomRight, { backgroundColor: withAlpha(colors.primary, 0.1) }]}
            />
          </View>

          <View style={styles.content}>
            <View style={styles.topBar}>
              <Pressable
                style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => navigation.goBack()}
              >
                <MaterialIcons name="chevron-left" size={24} color={colors.text} />
              </Pressable>
              <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
              <View style={styles.backPlaceholder} />
            </View>

            <ProgressDots total={3} activeIndex={0} style={styles.progress} />

            <View style={styles.center}>
              <Text style={[styles.headline, { color: colors.text }]}>{headline}</Text>
              <TextInput
                style={[styles.input, { fontSize, color: colors.primary }]}
                keyboardType="number-pad"
                value={formattedAmount}
                onChangeText={handleChangeText}
                selection={{
                  start: formattedAmount.length,
                  end: formattedAmount.length,
                }}
                accessibilityLabel="Digite o valor do gasto"
                accessibilityHint="Informe o valor em reais para continuar"
              />
              {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
              <Text style={[styles.helper, { color: colors.muted }]}>Não precisa ser perfeito. Dá pra editar depois.</Text>
            </View>

            <View style={styles.footer}>
              <PrimaryButton
                label="Continuar"
                onPress={handleContinue}
                accessibilityLabel="Continuar para escolher categoria"
                gradientColors={[colors.primary, colors.primaryLight]}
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
    top: -80,
    left: -60,
  },
  blobTopRight: {
    width: 260,
    height: 260,
    borderRadius: 130,
    top: -100,
    right: -120,
  },
  blobBottomLeft: {
    width: 240,
    height: 240,
    borderRadius: 120,
    bottom: -120,
    left: -80,
  },
  blobBottomRight: {
    width: 200,
    height: 200,
    borderRadius: 100,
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
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  headline: {
    fontSize: 22,
    fontWeight: '600',
  },
  input: {
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: spacing.sm,
    letterSpacing: -0.5,
  },
  error: {
    opacity: 0.85,
    fontSize: 13,
  },
  helper: {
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
