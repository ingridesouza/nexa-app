import React from 'react';
import { StyleSheet } from 'react-native';

import { Aurora } from '../components/Aurora';
import { BrandWriteOn } from '../components/BrandWriteOn';
import { Screen } from '../components/Screen';
import { useFontsReady } from '../contexts/FontsContext';
import { useColors } from '../contexts/ThemeContext';

export function LoadingScreen() {
  const fontsReady = useFontsReady();
  const colors = useColors();

  return (
    <Screen
      contentStyle={styles.container}
      backdrop={<Aurora style={styles.backdrop} fadeTo={colors.backgroundBottom} />}
    >
      {fontsReady ? <BrandWriteOn text="Nexa" fontSize={44} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    bottom: '40%',
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
