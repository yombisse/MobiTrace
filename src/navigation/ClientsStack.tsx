import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ClientsList } from '../screens/clients/ClientsList';
import { ClientDetailScreen } from '../screens/clients/ClientDetailScreen';
import { EditClientScreen } from '../screens/clients/EditClientScreen';

const Stack = createNativeStackNavigator();

export function ClientsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="ClientsList" component={ClientsList} />
      <Stack.Screen name="ClientDetail" component={ClientDetailScreen} />
      <Stack.Screen name="EditClient" component={EditClientScreen} />
    </Stack.Navigator>
  );
}