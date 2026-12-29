import React from 'react';
import { StyleSheet } from 'react-native';

import { BrandWriteOn } from '../components/BrandWriteOn';
import { Screen } from '../components/Screen';
import { useFontsReady } from '../contexts/FontsContext';

export function LoadingScreen() {
  const fontsReady = useFontsReady();

  return (
    <Screen contentStyle={styles.container}>
      {fontsReady ? <BrandWriteOn text="Nexa" fontSize={44} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
