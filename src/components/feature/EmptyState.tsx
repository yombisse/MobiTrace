import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../theme';

interface EmptyStateProps {
  icon?: React.ReactNode;
  message: string;
}

export function EmptyState({ icon, message }: EmptyStateProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.xxl * 2,
      }}
    >
      {icon && (
        <View style={{ marginBottom: spacing.lg, opacity: 0.5 }}>
          {icon}
        </View>
      )}
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, textAlign: 'center' },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}
