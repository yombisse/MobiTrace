import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthStack } from './AuthStack';
import { AppTabs } from './AppTabs';
import { SplashScreen } from '../screens/auth/SplashScreen';
import { useSessionStore } from '../store/useSessionStore';

export function RootNavigator() {
  const status = useSessionStore((state) => state.status);

  if (status === 'idle' || status === 'loading') {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      {status === 'authenticated' ? <AppTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}
