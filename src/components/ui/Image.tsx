import React from 'react';
import { Image, ImageStyle, ImageURISource, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

interface AppImageProps {
  source: ImageURISource | number;
  style?: ImageStyle;
  containerStyle?: ViewStyle;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'repeat' | 'center';
  width?: number;
  height?: number;
  borderRadius?: number;
}

export function AppImage({
  source,
  style,
  containerStyle,
  resizeMode = 'cover',
  width,
  height,
  borderRadius,
}: AppImageProps) {
  const { radius } = useTheme();

  const imageStyle: ImageStyle = {
    ...style,
    width: width || style?.width,
    height: height || style?.height,
    borderRadius: borderRadius || radius.md,
    resizeMode,
  };

  return <Image source={source} style={imageStyle} />;
}
