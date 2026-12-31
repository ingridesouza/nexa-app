import { Feather, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Cut down to Portuguese characters (see assets/fonts/README.md).
const FONTS = {
  InterTight_400Regular: require('../../assets/fonts/InterTight_400Regular.ttf'),
  InterTight_500Medium: require('../../assets/fonts/InterTight_500Medium.ttf'),
  InterTight_600SemiBold: require('../../assets/fonts/InterTight_600SemiBold.ttf'),
  Caveat_700Bold: require('../../assets/fonts/Caveat_700Bold.ttf'),
  ...MaterialIcons.font,
  ...Feather.font,
  ...Ionicons.font,
};

const FontsReadyContext = createContext(false);

export function useFontsReady() {
  return useContext(FontsReadyContext);
}

/**
 * Loads the app's custom fonts without blocking anything else from
 * mounting (navigation, auth check, storage reads all proceed in
 * parallel) - only the screens that render custom-font text before
 * `useFontsReady()` is true need to hold off, so loading time doesn't
 * serialize on top of the rest of the boot sequence.
 */
export function FontsProvider({ children }: { children: React.ReactNode }) {
  const [fontsLoaded, fontError] = useFonts(FONTS);

  // On the web, "loaded" only means the fonts were declared: some browsers
  // download a face when text first uses it, showing a fallback until then.
  // Asking for every face makes the app wait for the files themselves.
  const [webFontsReady, setWebFontsReady] = useState(Platform.OS !== 'web');
  const settled = fontsLoaded || !!fontError;

  useEffect(() => {
    if (Platform.OS !== 'web' || !settled) {
      return;
    }
    let isActive = true;
    Promise.all(Object.keys(FONTS).map((family) => document.fonts.load(`16px "${family}"`)))
      // A font that fails to arrive must not hold the app on the loading screen.
      .catch(() => {})
      .then(() => {
        if (isActive) {
          setWebFontsReady(true);
        }
      });
    return () => {
      isActive = false;
    };
  }, [settled]);

  const ready = settled && webFontsReady;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  return <FontsReadyContext.Provider value={ready}>{children}</FontsReadyContext.Provider>;
}
