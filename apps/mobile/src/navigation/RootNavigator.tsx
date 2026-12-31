import React, { useEffect, useState } from 'react';

import { useAuth } from '../contexts/AuthContext';
import { useFontsReady } from '../contexts/FontsContext';
import i18n from '../i18n';
import { AppStack } from './AppStack';
import { AuthStack } from './AuthStack';
import { OnboardingStack } from './OnboardingStack';
import { BriefingScreen } from '../screens/onboarding/BriefingScreen';
import { LoadingScreen } from '../screens/LoadingScreen';
import { getOnboardingSeen, setOnboardingSeen } from '../storage/onboarding';

// Keeps the brand loader visible long enough to write "Nexa" once and be
// read, even when the session check resolves instantly. Runs concurrently
// with the auth/onboarding checks below, not after them.
const MIN_LOADING_MS = 2500;

export function RootNavigator() {
  const { user, isLoading } = useAuth();
  const fontsReady = useFontsReady();
  const [hasSeenOnboarding, setHasSeenOnboardingState] = useState<boolean | null>(null);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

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

  // The saved preference wins over the device language.
  const language = user?.language;
  useEffect(() => {
    if (language) {
      void i18n.changeLanguage(language);
    }
  }, [language]);

  // Counted from when "Nexa" can be written, so a slow font never cuts it short.
  useEffect(() => {
    if (!fontsReady) {
      return;
    }
    const timer = setTimeout(() => setMinTimeElapsed(true), MIN_LOADING_MS);
    return () => clearTimeout(timer);
  }, [fontsReady]);

  if (isLoading || hasSeenOnboarding === null || !minTimeElapsed || !fontsReady) {
    return <LoadingScreen />;
  }

  if (!hasSeenOnboarding) {
    const handleFinish = async () => {
      await setOnboardingSeen();
      setHasSeenOnboardingState(true);
    };

    return <OnboardingStack onFinish={handleFinish} />;
  }

  if (user && !user.briefing_completed_at) {
    return <BriefingScreen />;
  }

  return user ? <AppStack /> : <AuthStack />;
}
