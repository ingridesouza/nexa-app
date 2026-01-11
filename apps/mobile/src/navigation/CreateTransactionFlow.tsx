import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';

import type { AppStackParamList } from './AppStack';
import { CreateTransactionFlowProvider } from '../contexts/CreateTransactionFlowContext';
import { CreateTransactionAmountScreen } from '../screens/createTransaction/CreateTransactionAmountScreen';
import { CreateTransactionCategoryScreen } from '../screens/createTransaction/CreateTransactionCategoryScreen';
import { CreateTransactionDetailsScreen } from '../screens/createTransaction/CreateTransactionDetailsScreen';

export type CreateTransactionFlowParamList = {
  CreateTransactionAmount: undefined;
  CreateTransactionCategory: undefined;
  CreateTransactionDetails: undefined;
};

type CreateTransactionFlowProps = NativeStackScreenProps<AppStackParamList, 'CreateTransaction'>;

const Stack = createNativeStackNavigator<CreateTransactionFlowParamList>();

export function CreateTransactionFlow({ route }: CreateTransactionFlowProps) {
  const initialKind = route.params?.kind ?? 'EXPENSE';

  return (
    <CreateTransactionFlowProvider initialKind={initialKind}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="CreateTransactionAmount" component={CreateTransactionAmountScreen} />
        <Stack.Screen name="CreateTransactionCategory" component={CreateTransactionCategoryScreen} />
        <Stack.Screen name="CreateTransactionDetails" component={CreateTransactionDetailsScreen} />
      </Stack.Navigator>
    </CreateTransactionFlowProvider>
  );
}
