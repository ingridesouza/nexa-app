import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';

import { AssistantScreen } from '../screens/AssistantScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { MovementsScreen } from '../screens/MovementsScreen';
import { PlanScreen } from '../screens/PlanScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { MainTabBar } from '../components/navigation/MainTabBar';

export type AppTabsParamList = {
  Home: undefined;
  Plan: undefined;
  /** A question to leave ready in the message box. */
  Assistant: { prompt?: string } | undefined;
  Movements: { month?: string; category?: string } | undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<AppTabsParamList>();

export function AppTabs() {
  return (
    <Tab.Navigator
      // The conversation is the heart of the app, so it opens first.
      initialRouteName="Assistant"
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <MainTabBar {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Início' }} />
      <Tab.Screen
        name="Movements"
        component={MovementsScreen}
        options={{ title: 'Movimentações' }}
      />
      <Tab.Screen name="Assistant" component={AssistantScreen} options={{ title: 'Nilo' }} />
      <Tab.Screen name="Plan" component={PlanScreen} options={{ title: 'Planejar' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  );
}
