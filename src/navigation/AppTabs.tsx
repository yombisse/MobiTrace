import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BottomTabBar } from '../components/layout/BottomTabBar';
import { HomeScreen } from '../screens/home/HomeScreen';
import { TransactionsStack } from './TransactionsStack';
import { ClientsStack } from './ClientsStack';
import { AccountStack } from './AccountStack';

const Tab = createBottomTabNavigator();

export function AppTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Accueil" component={HomeScreen} />
      <Tab.Screen name="Transactions" component={TransactionsStack} />
      <Tab.Screen name="Clients" component={ClientsStack} />
      <Tab.Screen name="Profil" component={AccountStack} />
    </Tab.Navigator>
  );
}
