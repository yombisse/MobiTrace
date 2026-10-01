import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AccountScreen } from '../screens/account/AccountScreen';
import { HelpCenterScreen } from '../screens/account/HelpCenterScreen';
import { MesReseauxScreen } from '../screens/account/MesReseauxScreen';
import { CloturesEnAttenteScreen } from '../screens/account/CloturesEnAttenteScreen';

const Stack = createNativeStackNavigator();

export function AccountStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Account" component={AccountScreen} />
      <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
      <Stack.Screen name="MesReseaux" component={MesReseauxScreen} />
      <Stack.Screen name="CloturesEnAttente" component={CloturesEnAttenteScreen} />
    </Stack.Navigator>
  );
}