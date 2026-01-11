import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { OnboardingStep2Screen } from '../screens/onboarding/OnboardingStep2Screen';
import { OnboardingStep3Screen } from '../screens/onboarding/OnboardingStep3Screen';
import { OnboardingWelcomeScreen } from '../screens/onboarding/OnboardingWelcomeScreen';

export type OnboardingStackParamList = {
  OnboardingWelcome: undefined;
  OnboardingStep2: undefined;
  OnboardingStep3: undefined;
};

type OnboardingStackProps = {
  onFinish: () => void;
};

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export function OnboardingStack({ onFinish }: OnboardingStackProps) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="OnboardingWelcome"
        children={({ navigation }) => (
          <OnboardingWelcomeScreen onNext={() => navigation.navigate('OnboardingStep2')} />
        )}
      />
      <Stack.Screen
        name="OnboardingStep2"
        children={({ navigation }) => (
          <OnboardingStep2Screen onNext={() => navigation.navigate('OnboardingStep3')} />
        )}
      />
      <Stack.Screen
        name="OnboardingStep3"
        children={() => <OnboardingStep3Screen onFinish={onFinish} />}
      />
    </Stack.Navigator>
  );
}
