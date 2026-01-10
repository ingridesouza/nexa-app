import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import type { AppStackParamList } from '../navigation/AppStack';
import { colors, spacing } from '../theme/tokens';

export function LearnScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  return (
    <Screen scroll contentStyle={styles.container}>
      <SectionHeader
        title="Entender melhor"
        subtitle="Ideias simples para cuidar do seu mes."
      />

      <View style={styles.cards}>
        <Card style={styles.learnCard}>
          <Text style={styles.cardTitle}>Planeje com leveza</Text>
          <Text style={styles.cardText}>Limites claros deixam suas escolhas mais tranquilas.</Text>
        </Card>
        <Card style={styles.learnCard}>
          <Text style={styles.cardTitle}>Veja o que importa</Text>
          <Text style={styles.cardText}>Foque no que ja saiu e no que ainda cabe.</Text>
        </Card>
        <Card style={styles.learnCard}>
          <Text style={styles.cardTitle}>Use o modo decisao</Text>
          <Text style={styles.cardText}>Tire a duvida rapida antes de gastar.</Text>
        </Card>
      </View>

      <PrimaryButton label="Abrir modo decisao" onPress={() => navigation.navigate('Decision')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  cards: {
    gap: spacing.md,
  },
  learnCard: {
    padding: spacing.lg,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  cardText: {
    color: colors.muted,
  },
});
