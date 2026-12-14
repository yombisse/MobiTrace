/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { StatusBar, useColorScheme } from 'react-native';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './src/theme';
import { RootNavigator } from './src/navigation/RootNavigator';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { purgeCnibCache } from './src/utils/cnibFiles';
import { queryClient } from './src/api/queryClient';
import { useStatusBarStore } from './src/store/useStatusBarStore';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const statusBarBackground = useStatusBarStore((state) => state.backgroundColor);
  const statusBarStyle = useStatusBarStore((state) => state.barStyle);

  useEffect(() => {
    purgeCnibCache();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <SafeAreaProvider>
              <SafeAreaView
                style={{
                  flex: 1,
                  backgroundColor:
                    statusBarBackground ?? (isDarkMode ? '#141B18' : '#F6F7F4'),
                }}
                edges={['top', 'bottom']}
              >
                <StatusBar
                  barStyle={statusBarStyle ?? (isDarkMode ? 'light-content' : 'dark-content')}
                />
                <RootNavigator />
              </SafeAreaView>
            </SafeAreaProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}

export default App;
