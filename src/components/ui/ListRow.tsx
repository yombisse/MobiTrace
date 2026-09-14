import React from 'react';
import { View, Text, Pressable, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

interface ListRowProps {
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  onPress?: () => void;
}

export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  onPress,
}: ListRowProps) {
  const { colors, spacing, typography } = useTheme();

  const containerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
  };

  const content = (
    <>
      {leading && <View style={{ marginRight: spacing.md }}>{leading}</View>}
      <View style={{ flex: 1 }}>
        <Text style={[typography.body, { fontWeight: '600' as const, color: colors.textPrimary }]}>
          {title}
        </Text>
        {subtitle && (
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailing && <View style={{ marginLeft: spacing.md }}>{trailing}</View>}
    </>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={containerStyle}>
        {content}
      </Pressable>
    );
  }

  return <View style={containerStyle}>{content}</View>;
}
