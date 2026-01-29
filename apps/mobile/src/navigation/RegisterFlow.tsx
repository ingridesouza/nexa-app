import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { RegisterFlowProvider } from '../contexts/RegisterFlowContext';
import { RegisterConfirmScreen } from '../screens/register/RegisterConfirmScreen';
import { RegisterEmailScreen } from '../screens/register/RegisterEmailScreen';
import { RegisterNameScreen } from '../screens/register/RegisterNameScreen';
import { RegisterPasswordScreen } from '../screens/register/RegisterPasswordScreen';

export type RegisterFlowParamList = {
  RegisterName: undefined;
  RegisterEmail: undefined;
  RegisterPassword: undefined;
  RegisterConfirm: undefined;
};

const Stack = createNativeStackNavigator<RegisterFlowParamList>();

export function RegisterFlow() {
  return (
    <RegisterFlowProvider>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="RegisterName" component={RegisterNameScreen} />
        <Stack.Screen name="RegisterEmail" component={RegisterEmailScreen} />
        <Stack.Screen name="RegisterPassword" component={RegisterPasswordScreen} />
        <Stack.Screen name="RegisterConfirm" component={RegisterConfirmScreen} />
      </Stack.Navigator>
    </RegisterFlowProvider>
  );
}
