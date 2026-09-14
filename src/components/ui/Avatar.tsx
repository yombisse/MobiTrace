import React from 'react';
import { View, Text, Image, ImageStyle, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

interface AvatarProps {
  source?: string;
  initials?: string;
  size?: number;
  verifiedBadge?: boolean;
}

export function Avatar({
  source,
  initials,
  size = 44,
  verifiedBadge = false,
}: AvatarProps) {
  const { colors, radius, typography } = useTheme();

  const avatarStyle: ViewStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: source ? 'transparent' : colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  };

  const imageStyle: ImageStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
  };

  const initialsStyle = {
    ...typography.body,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    fontSize: size * 0.4,
  };

  const badgeSize = size * 0.3;
  const badgeStyle: ViewStyle = {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: badgeSize,
    height: badgeSize,
    borderRadius: badgeSize / 2,
    backgroundColor: colors.success,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  };

  const checkIconStyle = {
    color: colors.surface,
    fontSize: badgeSize * 0.6,
    fontWeight: 'bold' as const,
  };

  return (
    <View style={avatarStyle}>
      {source ? (
        <Image source={{ uri: source }} style={imageStyle} />
      ) : (
        <Text style={initialsStyle}>{initials}</Text>
      )}
      {verifiedBadge && (
        <View style={badgeStyle}>
          <Text style={checkIconStyle}>✓</Text>
        </View>
      )}
    </View>
  );
}
