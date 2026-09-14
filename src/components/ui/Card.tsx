import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';

type CardVariant = 'default' | 'accent' | 'dark' | 'selectable';

interface CardProps {
  variant?: CardVariant;
  selected?: boolean;
  children: React.ReactNode;
}

export function Card({
  variant = 'default',
  selected = false,
  children,
}: CardProps) {
  const { colors, radius, spacing } = useTheme();

  const getContainerStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: radius.lg,
      padding: spacing.lg,
    };

    const variantStyles: Record<CardVariant, ViewStyle> = {
      default: {
        backgroundColor: colors.surface,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
      },
      accent: {
        backgroundColor: colors.accent,
      },
      dark: {
        backgroundColor: colors.textPrimary,
      },
      selectable: {
        backgroundColor: selected ? `${colors.primary}10` : colors.surface,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
      },
    };

    return {
      ...baseStyle,
      ...variantStyles[variant],
    };
  };

  return <View style={getContainerStyle()}>{children}</View>;
}
