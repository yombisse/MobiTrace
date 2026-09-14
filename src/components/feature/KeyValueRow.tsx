import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../theme';

interface KeyValueRowProps {
  label: string;
  value: string;
}

export function KeyValueRow({ label, value }: KeyValueRowProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.sm,
      }}
    >
      <Text style={[typography.body, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text
        style={[
          typography.body,
          { color: colors.textPrimary, fontWeight: '600' as const },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}
