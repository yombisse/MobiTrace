import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStack } from './AuthStack';
import { AppTabs } from './AppTabs';
import { CaisseStack } from './CaisseStack';
import { SplashScreen } from '../screens/auth/SplashScreen';
import { useSessionStore } from '../store/useSessionStore';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const status = useSessionStore((state) => state.status);

  if (status === 'idle' || status === 'loading') {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      {status === 'authenticated' ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="AppTabs" component={AppTabs} />
          <Stack.Screen 
            name="CaisseStack" 
            component={CaisseStack}
            options={{ presentation: 'modal' }}
          />
        </Stack.Navigator>
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
}
