import { NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { AppTabs, type AppTabsParamList } from './AppTabs';
import { BankScreen } from '../screens/BankScreen';
import { InvestmentScreen } from '../screens/InvestmentScreen';
import { ReserveScreen } from '../screens/ReserveScreen';
import { SavingsScreen } from '../screens/SavingsScreen';
import { CreateTransactionFlow } from './CreateTransactionFlow';
import { EducationArticleScreen } from '../screens/education/EducationArticleScreen';
import { EducationTopicsScreen } from '../screens/education/EducationTopicsScreen';
import { DecisionScreen } from '../screens/DecisionScreen';
import { ImportReviewScreen } from '../screens/ImportReviewScreen';
import { ImportScreen } from '../screens/ImportScreen';
import { SetBudgetScreen } from '../screens/SetBudgetScreen';

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<AppTabsParamList> | undefined;
  CreateTransaction: { kind?: 'INCOME' | 'EXPENSE' } | undefined;
  SetBudget: undefined;
  Decision: undefined;
  Savings: { add?: boolean } | undefined;
  Reserve: { add?: boolean } | undefined;
  Investment: { id: string };
  Bank: { name: string; accountId?: string; month?: string };
  EducationTopics: { trackId: 'apertado' | 'organizar' | 'futuro' };
  EducationArticle: { topicId: string };
  Import: undefined;
  ImportReview: { importId: string };
};

const Stack = createNativeStackNavigator<AppStackParamList>();

export function AppStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={AppTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="CreateTransaction"
        component={CreateTransactionFlow}
        options={{ title: 'Registrar movimentação', headerShown: false, presentation: 'modal' }}
      />
      <Stack.Screen
        name="SetBudget"
        component={SetBudgetScreen}
        options={{ title: 'Definir limites', headerShown: false, presentation: 'modal' }}
      />
      <Stack.Screen name="Savings" component={SavingsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Reserve" component={ReserveScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="Investment"
        component={InvestmentScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="Bank" component={BankScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Decision" component={DecisionScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="EducationTopics"
        component={EducationTopicsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="EducationArticle"
        component={EducationArticleScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Import"
        component={ImportScreen}
        options={{ title: 'Importar extrato', headerShown: false }}
      />
      <Stack.Screen
        name="ImportReview"
        component={ImportReviewScreen}
        options={{ title: 'Revisar importação', headerShown: false }}
      />
    </Stack.Navigator>
  );
}
