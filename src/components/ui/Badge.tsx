import React from 'react';
import { StyleSheet, Text, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'outline';

interface BadgeProps {
  variant?: BadgeVariant;
  label: string;
}

export function Badge({ variant = 'neutral', label }: BadgeProps) {
  const { colors, spacing, radius, typography } = useTheme();

  const getContainerStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: radius.full,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      alignSelf: 'flex-start',
    };

    const variantStyles: Record<BadgeVariant, ViewStyle> = {
      success: {
        backgroundColor: colors.successBg,
      },
      warning: {
        backgroundColor: colors.warningBg,
      },
      danger: {
        backgroundColor: colors.dangerBg,
      },
      neutral: {
        backgroundColor: colors.background,
      },
      outline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.border,
      },
    };

    return {
      ...baseStyle,
      ...variantStyles[variant],
    };
  };

  const getTextStyle = () => {
    const variantStyles: Record<BadgeVariant, { color: string }> = {
      success: {
        color: colors.success,
      },
      warning: {
        color: colors.warning,
      },
      danger: {
        color: colors.danger,
      },
      neutral: {
        color: colors.textSecondary,
      },
      outline: {
        color: colors.textPrimary,
      },
    };

    return {
      ...typography.micro,
      ...variantStyles[variant],
    };
  };

  return (
    <Text style={[getContainerStyle(), getTextStyle()]}>
      {label}
    </Text>
  );
}
