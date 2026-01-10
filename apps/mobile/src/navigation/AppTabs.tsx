import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';

import { HomeScreen } from '../screens/HomeScreen';
import { LearnScreen } from '../screens/LearnScreen';
import { MovementsScreen } from '../screens/MovementsScreen';
import { PlanScreen } from '../screens/PlanScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

export type AppTabsParamList = {
  Home: undefined;
  Movements: undefined;
  Plan: undefined;
  Learn: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<AppTabsParamList>();

export function AppTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Inicio' }} />
      <Tab.Screen name="Movements" component={MovementsScreen} options={{ title: 'Movimentacoes' }} />
      <Tab.Screen name="Plan" component={PlanScreen} options={{ title: 'Planejar' }} />
      <Tab.Screen name="Learn" component={LearnScreen} options={{ title: 'Entender melhor' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  );
}
