import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TransactionsList } from '../screens/transactions/TransactionsList';
import { NewTransactionScreen } from '../screens/transactions/NewTransactionScreen';
import { SessionDetailScreen } from '../screens/transactions/SessionDetailScreen';

const Stack = createNativeStackNavigator();

export function TransactionsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="TransactionsList" component={TransactionsList} />
      <Stack.Screen name="NewTransaction" component={NewTransactionScreen} />
      <Stack.Screen name="SessionDetail" component={SessionDetailScreen} />
    </Stack.Navigator>
  );
}
