import React from 'react';
import { Pressable, View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { useTheme } from '../../theme';

interface SwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedView = Animated.createAnimatedComponent(View);

export function Switch({ value, onValueChange, disabled = false, size = 'medium' }: SwitchProps) {
  const { colors } = useTheme();

  const trackWidth = size === 'small' ? 36 : size === 'medium' ? 44 : 52;
  const trackHeight = size === 'small' ? 20 : size === 'medium' ? 24 : 28;
  const thumbSize = size === 'small' ? 16 : size === 'medium' ? 20 : 24;
  const thumbTranslate = trackWidth - thumbSize - 4;

  const trackAnimatedStyle = useAnimatedStyle(() => {
    return {
      backgroundColor: withTiming(value ? colors.forest : colors.inkFaint, { duration: 200 }),
    };
  });

  const thumbAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateX: withTiming(value ? thumbTranslate : 4, { duration: 200 }),
        },
      ],
    };
  });

  return (
    <AnimatedPressable
      style={[
        styles.track,
        {
          width: trackWidth,
          height: trackHeight,
          opacity: disabled ? 0.5 : 1,
        },
        trackAnimatedStyle,
      ]}
      onPress={() => !disabled && onValueChange(!value)}
      disabled={disabled}
    >
      <AnimatedView
        style={[
          styles.thumb,
          {
            width: thumbSize,
            height: thumbSize,
          },
          thumbAnimatedStyle,
        ]}
      />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: 999,
    justifyContent: 'center',
    padding: 2,
  },
  thumb: {
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
});
