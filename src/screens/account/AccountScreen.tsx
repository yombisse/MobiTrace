import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../theme';

export function AccountScreen() {
  const { colors, typography } = useTheme();

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
      <Text style={[typography.h1, { color: colors.textPrimary }]}>Account</Text>
    </View>
  );
}
