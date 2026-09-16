import React from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

export function Chip({ label, selected = false, onPress }: ChipProps) {
  const { colors, spacing, radius, typography } = useTheme();

  const getContainerStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: radius.full,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      alignSelf: 'flex-start',
    };

    if (selected) {
      return {
        ...baseStyle,
        backgroundColor: colors.primary,
      };
    }

    return {
      ...baseStyle,
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: colors.border,
    };
  };

  const getTextStyle = () => {
    return {
      ...typography.micro,
      color: selected ? colors.surface : colors.textPrimary,
    };
  };

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [getContainerStyle(), pressed && { opacity: 0.8 }]}>
      <Text style={getTextStyle()}>
        {label}
      </Text>
    </Pressable>
  );
}
