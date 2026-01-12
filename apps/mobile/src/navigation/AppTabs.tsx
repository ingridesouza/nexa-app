import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';

import { HomeScreen } from '../screens/HomeScreen';
import { PlanScreen } from '../screens/PlanScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { DecisionScreen } from '../screens/DecisionScreen';
import { MainTabBar } from '../components/navigation/MainTabBar';

export type AppTabsParamList = {
  Home: undefined;
  Plan: undefined;
  Decision: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<AppTabsParamList>();

export function AppTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(props) => <MainTabBar {...props} />}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Inicio' }} />
      <Tab.Screen name="Plan" component={PlanScreen} options={{ title: 'Planejar' }} />
      <Tab.Screen name="Decision" component={DecisionScreen} options={{ title: 'Decisao' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  );
}
