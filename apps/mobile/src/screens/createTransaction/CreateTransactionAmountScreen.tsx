import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';

import { DismissKeyboardView } from '../../components/DismissKeyboardView';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { useCreateTransactionFlow } from '../../contexts/CreateTransactionFlowContext';
import { useColors } from '../../contexts/ThemeContext';
import type { CreateTransactionFlowParamList } from '../../navigation/CreateTransactionFlow';
import { spacing } from '../../theme/tokens';
import { quietOutline } from '../../utils/quietOutline';
import { formatCurrencyBRLFromCents, typedCents } from '../../utils/formatCurrencyBRL';

export function CreateTransactionAmountScreen() {
  const colors = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<CreateTransactionFlowParamList>>();
  const { width } = useWindowDimensions();
  const { state, setAmountCents } = useCreateTransactionFlow();
  const [error, setError] = useState('');
  const input = useRef<TextInput>(null);

  // Focusing while the screen is still sliding in does not open the keyboard.
  useEffect(() => {
    const timer = setTimeout(() => input.current?.focus(), 400);
    return () => clearTimeout(timer);
  }, []);

  const fontSize = width < 360 ? 48 : 56;
  const formattedAmount = useMemo(
    () => formatCurrencyBRLFromCents(state.amountCents),
    [state.amountCents],
  );
  const isIncome = state.kind === 'INCOME';
  const title = isIncome ? 'Registrar entrada' : 'Registrar gasto';
  const headline = isIncome ? 'Quanto você recebeu?' : 'Quanto você gastou?';

  const handleChangeText = (text: string) => {
    const cents = typedCents(text, state.amountCents, formattedAmount);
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
    <Screen contentStyle={styles.screen} keyboardAvoiding>
      <DismissKeyboardView>
        <View style={styles.wrapper}>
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

            <View style={styles.progress}>
              <ProgressBar progress={1 / 3} />
            </View>

            <View style={styles.center}>
              <Text style={[styles.headline, { color: colors.text }]}>{headline}</Text>
              <TextInput
                style={[quietOutline, styles.input, { fontSize, color: colors.primary }]}
                keyboardType="number-pad"
                ref={input}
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
      </DismissKeyboardView>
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
    height: 56,
  },
});
