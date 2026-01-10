import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export function MovementsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Movimentacoes</Text>
      <Text>Tela em construcao.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
});
