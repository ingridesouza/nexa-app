import { NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { AppTabs, type AppTabsParamList } from './AppTabs';
import { CreateTransactionFlow } from './CreateTransactionFlow';
import { EducationArticleScreen } from '../screens/education/EducationArticleScreen';
import { EducationTopicsScreen } from '../screens/education/EducationTopicsScreen';
import { DecisionScreen } from '../screens/DecisionScreen';
import { SetBudgetScreen } from '../screens/SetBudgetScreen';

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<AppTabsParamList> | undefined;
  CreateTransaction: { kind?: 'INCOME' | 'EXPENSE' } | undefined;
  SetBudget: undefined;
  Decision: undefined;
  EducationTopics: { trackId: 'apertado' | 'organizar' | 'futuro' };
  EducationArticle: { topicId: string };
};

const Stack = createNativeStackNavigator<AppStackParamList>();

export function AppStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={AppTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="CreateTransaction"
        component={CreateTransactionFlow}
        options={{ title: 'Registrar movimentacao', headerTitle: '', presentation: 'modal' }}
      />
      <Stack.Screen
        name="SetBudget"
        component={SetBudgetScreen}
        options={{ title: 'Definir limites', headerTitle: '', presentation: 'modal' }}
      />
      <Stack.Screen
        name="Decision"
        component={DecisionScreen}
        options={{ headerShown: false }}
      />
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
    </Stack.Navigator>
  );
}
