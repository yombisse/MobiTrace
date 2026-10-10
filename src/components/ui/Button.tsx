import React from 'react';
import {
  Pressable,
  Text,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useTheme } from '../../theme';

type ButtonVariant = 'primary' | 'outline' | 'destructive' | 'danger' | 'text' | 'amber';
type ButtonSize = 'md' | 'sm';

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  style?: ViewStyle;
}

export function Button({
  variant = 'primary',
  size = 'md',
  label,
  onPress,
  disabled = false,
  iconLeft,
  iconRight,
  style,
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
        backgroundColor: colors.forest,
      },
      outline: {
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: 'transparent',
      },
      destructive: {
        backgroundColor: colors.brick,
      },
      danger: {
        backgroundColor: colors.brick,
      },
      text: {
        backgroundColor: 'transparent',
        paddingHorizontal: spacing.sm,
      },
      amber: {
        backgroundColor: colors.amber,
      },
    };

    return {
      ...baseStyle,
      ...sizeStyles[size],
      ...variantStyles[variant],
      ...style,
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
        color: colors.ink,
      },
      destructive: {
        color: colors.surface,
      },
      danger: {
        color: colors.surface,
      },
      text: {
        color: colors.forest,
      },
      amber: {
        color: colors.surface,
      },
    };

    return {
      ...baseStyle,
      ...variantStyles[variant],
    };
  };

  const getDisabledTextStyle = (): TextStyle => {
    return {
      ...getTextStyle(),
      opacity: 0.5,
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
      <Text style={disabled ? getDisabledTextStyle() : getTextStyle()}>{label}</Text>
      {iconRight}
    </Pressable>
  );
}
