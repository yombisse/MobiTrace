import React from 'react';
import { View, Pressable, Text } from 'react-native';
import { useTheme } from '../../theme';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Home, CheckSquare, Users, UserCircle, LucideIcon } from 'lucide-react-native';

interface TabConfig {
  routeName: string;
  label: string;
  icon: LucideIcon;
}

export function BottomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors, spacing, radius, typography } = useTheme();

  const tabs: TabConfig[] = [
    { routeName: 'Accueil', label: 'Accueil', icon: Home },
    { routeName: 'Transactions', label: 'Transactions', icon: CheckSquare },
    { routeName: 'Clients', label: 'Clients', icon: Users },
    { routeName: 'Profil', label: 'Profil', icon: UserCircle },
  ];

  const getTabForRoute = (routeName: string) => {
    return tabs.find(tab => tab.routeName === routeName);
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.sm,
        paddingBottom: spacing.sm + 24,
      }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const tab = getTabForRoute(route.name);
        if (!tab) return null;

        const Icon = tab.icon as LucideIcon;

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: spacing.sm,
            }}
          >
            <Icon
              size={24}
              color={isFocused ? colors.primary : colors.textTertiary}
            />
            <Text
              style={[
                typography.micro,
                {
                  color: isFocused ? colors.primary : colors.textTertiary,
                  marginTop: 4,
                },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
