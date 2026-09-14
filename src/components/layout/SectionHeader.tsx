import React from 'react';
import { Text } from 'react-native';
import { useTheme } from '../../theme';

interface SectionHeaderProps {
  title: string;
}

export function SectionHeader({ title }: SectionHeaderProps) {
  const { colors, typography } = useTheme();

  return (
    <Text
      style={[
        typography.micro,
        {
          color: colors.textSecondary,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        },
      ]}
    >
      {title}
    </Text>
  );
}
