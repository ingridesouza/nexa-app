import React from 'react';

import { useAuth } from '../contexts/AuthContext';
import { AppStack } from './AppStack';
import { AuthStack } from './AuthStack';
import { LoadingScreen } from '../screens/LoadingScreen';

export function RootNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  return user ? <AppStack /> : <AuthStack />;
}
