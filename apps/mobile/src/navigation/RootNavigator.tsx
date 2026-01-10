import React, { useEffect, useState } from 'react';

import { useAuth } from '../contexts/AuthContext';
import { AppStack } from './AppStack';
import { AuthStack } from './AuthStack';
import { LoadingScreen } from '../screens/LoadingScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { getOnboardingSeen, setOnboardingSeen } from '../storage/onboarding';

export function RootNavigator() {
  const { user, isLoading } = useAuth();
  const [hasSeenOnboarding, setHasSeenOnboardingState] = useState<boolean | null>(null);

  useEffect(() => {
    let isActive = true;
    const loadOnboarding = async () => {
      try {
        const seen = await getOnboardingSeen();
        if (isActive) {
          setHasSeenOnboardingState(seen);
        }
      } catch {
        if (isActive) {
          setHasSeenOnboardingState(true);
        }
      }
    };
    loadOnboarding();
    return () => {
      isActive = false;
    };
  }, []);

  if (isLoading || hasSeenOnboarding === null) {
    return <LoadingScreen />;
  }

  if (!hasSeenOnboarding) {
    const handleFinish = async () => {
      await setOnboardingSeen();
      setHasSeenOnboardingState(true);
    };

    return <OnboardingScreen onFinish={handleFinish} onLogin={handleFinish} />;
  }

  return user ? <AppStack /> : <AuthStack />;
}
