import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { OnboardingMessagesScreen } from '../screens/onboarding/OnboardingMessagesScreen';
import { OnboardingWelcomeScreen } from '../screens/onboarding/OnboardingWelcomeScreen';

export type OnboardingStackParamList = {
  OnboardingWelcome: undefined;
  OnboardingMessages: undefined;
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
          <OnboardingWelcomeScreen onNext={() => navigation.navigate('OnboardingMessages')} />
        )}
      />
      <Stack.Screen
        name="OnboardingMessages"
        children={() => <OnboardingMessagesScreen onFinish={onFinish} />}
      />
    </Stack.Navigator>
  );
}
