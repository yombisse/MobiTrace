import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AccountScreen } from '../screens/account/AccountScreen';
import { HelpCenterScreen } from '../screens/account/HelpCenterScreen';
import { ChangePasswordScreen } from '../screens/account/ChangePasswordScreen';
import { MesReseauxScreen } from '../screens/account/MesReseauxScreen';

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
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="MesReseaux" component={MesReseauxScreen} />
    </Stack.Navigator>
  );
}