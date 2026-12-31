import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { enableScreens } from 'react-native-screens';

import { AuthProvider } from './src/contexts/AuthContext';
import { FontsProvider } from './src/contexts/FontsContext';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { ToastProvider } from './src/contexts/ToastContext';
import './src/i18n';
import { RootNavigator } from './src/navigation/RootNavigator';
import { contentFrame } from './src/theme/tokens';

enableScreens();

const queryClient = new QueryClient();

function AppContent() {
  const { isDark, colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.backgroundBottom }}>
      <View style={[{ flex: 1, overflow: 'hidden' }, contentFrame]}>
        <RootNavigator />
      </View>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </View>
  );
}

export default function App() {
  return (
    <FontsProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <SafeAreaProvider>
              <ToastProvider>
                <NavigationContainer>
                  <AppContent />
                </NavigationContainer>
              </ToastProvider>
            </SafeAreaProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </FontsProvider>
  );
}
