import { Caveat_700Bold } from '@expo-google-fonts/caveat';
import {
  InterTight_400Regular,
  InterTight_500Medium,
  InterTight_600SemiBold,
} from '@expo-google-fonts/inter-tight';
import { Feather, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

SplashScreen.preventAutoHideAsync().catch(() => {});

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
  const [fontsLoaded, fontError] = useFonts({
    InterTight_400Regular,
    InterTight_500Medium,
    InterTight_600SemiBold,
    Caveat_700Bold,
    ...MaterialIcons.font,
    ...Feather.font,
    ...Ionicons.font,
  });

  // Web-only: expo-font's load-listener isn't supported in every browser
  // (Safari/Firefox/Edge), so there `fontsLoaded` can resolve before the
  // browser has actually finished painting with the webfont.
  // document.fonts.ready is the browser's own reliable signal for that.
  const [webFontsReady, setWebFontsReady] = useState(Platform.OS !== 'web');

  useEffect(() => {
    if (Platform.OS !== 'web' || !fontsLoaded) {
      return;
    }
    let isActive = true;
    document.fonts.ready.then(() => {
      if (isActive) {
        setWebFontsReady(true);
      }
    });
    return () => {
      isActive = false;
    };
  }, [fontsLoaded]);

  const ready = (fontsLoaded || !!fontError) && webFontsReady;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  return <FontsReadyContext.Provider value={ready}>{children}</FontsReadyContext.Provider>;
}
