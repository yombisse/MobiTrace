import React from 'react';
import { View, ViewStyle, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../../theme';

type CardVariant = 'default' | 'accent' | 'dark' | 'selectable';

interface CardProps {
  variant?: CardVariant;
  selected?: boolean;
  children: React.ReactNode;
  onPress?: () => void;
}

export function Card({
  variant = 'default',
  selected = false,
  children,
  onPress,
}: CardProps) {
  const { colors, radius, spacing } = useTheme();

  const containerStyle: ViewStyle = {
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...(variant === 'default' && {
      backgroundColor: colors.surface,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    }),
    ...(variant === 'accent' && {
      backgroundColor: colors.brick,
    }),
    ...(variant === 'dark' && {
      backgroundColor: colors.ink,
    }),
    ...(variant === 'selectable' && {
      backgroundColor: selected ? `${colors.forest}10` : colors.surface,
      borderWidth: 1,
      borderColor: selected ? colors.forest : colors.line,
    }),
  };

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [containerStyle, pressed && { opacity: 0.8 }]}>
        {children}
      </Pressable>
    );
  }

  return <View style={containerStyle}>{children}</View>;
}
