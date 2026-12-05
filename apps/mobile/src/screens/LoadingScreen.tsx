import React from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { Screen } from '../components/Screen';
import { useColors } from '../contexts/ThemeContext';

export function LoadingScreen() {
  const colors = useColors();
  return (
    <Screen contentStyle={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
