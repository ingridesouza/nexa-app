import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { AppTabs } from './AppTabs';
import { CreateTransactionScreen } from '../screens/CreateTransactionScreen';
import { SetBudgetScreen } from '../screens/SetBudgetScreen';

export type AppStackParamList = {
  Tabs: undefined;
  CreateTransaction: { kind?: 'INCOME' | 'EXPENSE' } | undefined;
  SetBudget: undefined;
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
      <Stack.Screen
        name="SetBudget"
        component={SetBudgetScreen}
        options={{ title: 'Definir limites', presentation: 'modal' }}
      />
    </Stack.Navigator>
  );
}
