import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useSessionStore } from '../../store/useSessionStore';
import { SplashLoader } from '../../components/feature';

export function SplashScreen() {
  const status = useSessionStore((state) => state.status);
  const bootstrap = useSessionStore((state) => state.bootstrap);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  if (status === 'loading' || status === 'idle') {
    return <SplashLoader />;
  }

  return <View style={{ flex: 1 }} />;
}
