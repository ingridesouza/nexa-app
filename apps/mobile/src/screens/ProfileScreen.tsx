import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useAuth } from '../contexts/AuthContext';
import { colors, spacing } from '../theme/tokens';

export function ProfileScreen() {
  const { user, signOut } = useAuth();

  return (
    <Screen contentStyle={styles.container}>
      <SectionHeader
        title="Perfil"
        subtitle="Sua conta, do seu jeito."
      />
      <Card style={styles.card}>
        <Text style={styles.label}>Seu e-mail</Text>
        <Text style={styles.value}>{user?.email ?? 'Nao informado'}</Text>
      </Card>
      <Card style={styles.card}>
        <Text style={styles.label}>Privacidade</Text>
        <Text style={styles.value}>Seus dados ficam com voce. Tudo seguro por aqui.</Text>
      </Card>
      <PrimaryButton label="Sair da conta" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  card: {
    gap: spacing.xs,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  value: {
    color: colors.text,
    fontSize: 16,
  },
});
