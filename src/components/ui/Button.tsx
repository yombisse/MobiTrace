import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useTheme } from '../../theme';

type ButtonVariant = 'primary' | 'outline' | 'destructive' | 'text';
type ButtonSize = 'md' | 'sm';

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  label,
  onPress,
  disabled = false,
  iconLeft,
  iconRight,
}: ButtonProps) {
  const { colors, spacing, radius, typography } = useTheme();

  const getContainerStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: radius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      opacity: disabled ? 0.5 : 1,
    };

    const sizeStyles: Record<ButtonSize, ViewStyle> = {
      md: {
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
      },
      sm: {
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
      },
    };

    const variantStyles: Record<ButtonVariant, ViewStyle> = {
      primary: {
        backgroundColor: colors.primary,
      },
      outline: {
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: 'transparent',
      },
      destructive: {
        borderWidth: 1,
        borderColor: colors.danger,
        backgroundColor: 'transparent',
      },
      text: {
        backgroundColor: 'transparent',
        paddingHorizontal: spacing.sm,
      },
    };

    return {
      ...baseStyle,
      ...sizeStyles[size],
      ...variantStyles[variant],
    };
  };

  const getTextStyle = (): TextStyle => {
    const baseStyle: TextStyle = {
      ...typography.body,
      fontWeight: '500' as const,
    };

    const variantStyles: Record<ButtonVariant, TextStyle> = {
      primary: {
        color: colors.surface,
      },
      outline: {
        color: colors.textPrimary,
      },
      destructive: {
        color: colors.danger,
      },
      text: {
        color: colors.primary,
        textDecorationLine: 'underline',
      },
    };

    return {
      ...baseStyle,
      ...variantStyles[variant],
    };
  };

  return (
    <Pressable
      style={({ pressed }) => [
        getContainerStyle(),
        pressed && variant === 'text' && { opacity: 0.7 },
      ]}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
    >
      {iconLeft}
      <Text style={getTextStyle()}>{label}</Text>
      {iconRight}
    </Pressable>
  );
}
