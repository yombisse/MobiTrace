import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BottomTabBar } from '../components/layout/BottomTabBar';
import { HomeScreen } from '../screens/home/HomeScreen';
import { TransactionsList } from '../screens/transactions/TransactionsList';
import { ClientsList } from '../screens/clients/ClientsList';
import { AccountScreen } from '../screens/account/AccountScreen';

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
      <Tab.Screen name="Transactions" component={TransactionsList} />
      <Tab.Screen name="Clients" component={ClientsList} />
      <Tab.Screen name="Profil" component={AccountScreen} />
    </Tab.Navigator>
  );
}
