import React from 'react';
import { Image, ImageStyle, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

interface HeroImageHeaderProps {
  source: string;
}

export function HeroImageHeader({ source }: HeroImageHeaderProps) {
  const { radius } = useTheme();

  const imageStyle: ImageStyle = {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.lg,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  };

  return <Image source={{ uri: source }} style={imageStyle} resizeMode="cover" />;
}
