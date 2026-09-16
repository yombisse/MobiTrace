import React from 'react';
import { View, Text, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

type BannerVariant = 'info' | 'success' | 'warning';

interface BannerProps {
  variant: BannerVariant;
  text: string;
  icon?: React.ReactNode;
}

export function Banner({ variant, text, icon }: BannerProps) {
  const { colors, spacing, radius, typography } = useTheme();

  const getContainerStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: radius.md,
      padding: spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    };

    const variantStyles: Record<BannerVariant, ViewStyle> = {
      info: {
        backgroundColor: colors.background,
      },
      success: {
        backgroundColor: colors.mint,
      },
      warning: {
        backgroundColor: colors.amberSoft,
      },
    };

    return {
      ...baseStyle,
      ...variantStyles[variant],
    };
  };

  const getTextColor = () => {
    const colorMap: Record<BannerVariant, string> = {
      info: colors.ink,
      success: colors.forestDeep,
      warning: colors.amber,
    };
    return colorMap[variant];
  };

  return (
    <View style={getContainerStyle()}>
      {icon}
      <Text style={[typography.body, { color: getTextColor(), flex: 1 }]}>
        {text}
      </Text>
    </View>
  );
}
