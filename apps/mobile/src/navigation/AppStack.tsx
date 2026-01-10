import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { AppTabs } from './AppTabs';
import { CreateTransactionScreen } from '../screens/CreateTransactionScreen';

export type AppStackParamList = {
  Tabs: undefined;
  CreateTransaction: { kind?: 'INCOME' | 'EXPENSE' } | undefined;
};

const Stack = createNativeStackNavigator<AppStackParamList>();

export function AppStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={AppTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="CreateTransaction"
        component={CreateTransactionScreen}
        options={{ title: 'Registrar movimentacao', presentation: 'modal' }}
      />
    </Stack.Navigator>
  );
}
