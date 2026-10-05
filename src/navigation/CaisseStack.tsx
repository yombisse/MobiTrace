import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AjusterCaisseScreen } from '../screens/caisse/AjusterCaisseScreen';

const Stack = createNativeStackNavigator();

export function CaisseStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="AjusterCaisse" component={AjusterCaisseScreen} />
    </Stack.Navigator>
  );
}
