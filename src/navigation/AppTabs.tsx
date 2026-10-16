import React, { useEffect, useRef } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { BottomTabBar } from '../components/layout/BottomTabBar';
import { HomeScreen } from '../screens/home/HomeScreen';
import { TransactionsStack } from './TransactionsStack';
import { ClientsStack } from './ClientsStack';
import { AccountStack } from './AccountStack';
import { useMesReseaux } from '../hooks/useReseaux';
import { useSessionStore } from '../store/useSessionStore';

const Tab = createBottomTabNavigator();

export function AppTabs() {
  const navigation = useNavigation();
  const agentId = useSessionStore((state) => state.agent?.id);
  const { data: reseauxActifs, isLoading, isError } = useMesReseaux();
  const checkedAgentId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!agentId || isLoading || isError || reseauxActifs === undefined) return;
    if (checkedAgentId.current === agentId) return;

    checkedAgentId.current = agentId;
    if (reseauxActifs.length === 0) {
      navigation.dispatch(
        CommonActions.navigate('AppTabs', {
          screen: 'Profil',
          params: { screen: 'MesReseaux' },
        }),
      );
    }
  }, [agentId, isError, isLoading, navigation, reseauxActifs]);

  return (
    <Tab.Navigator
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Accueil" component={HomeScreen} />
      <Tab.Screen name="Transactions" component={TransactionsStack} />
      <Tab.Screen name="Clients" component={ClientsStack} />
      <Tab.Screen name="Profil" component={AccountStack} />
    </Tab.Navigator>
  );
}
