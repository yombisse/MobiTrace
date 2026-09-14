import React from 'react';
import { View, Text, Pressable, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

interface SegmentedToggleProps {
  options: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
}

export function SegmentedToggle({
  options,
  selectedIndex,
  onChange,
}: SegmentedToggleProps) {
  const { colors, spacing, radius, typography } = useTheme();

  const containerStyle: ViewStyle = {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radius.full,
    padding: spacing.xs,
  };

  const optionStyle = (index: number): ViewStyle => ({
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: index === selectedIndex ? colors.surface : 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: index === selectedIndex ? 0.1 : 0,
    shadowRadius: index === selectedIndex ? 2 : 0,
    elevation: index === selectedIndex ? 1 : 0,
  });

  const textStyle = (index: number) => {
    const fontWeight: '600' | '400' = index === selectedIndex ? '600' : '400';
    return {
      ...typography.body,
      fontWeight,
      color: index === selectedIndex ? colors.textPrimary : colors.textSecondary,
    };
  };

  return (
    <View style={containerStyle}>
      {options.map((option, index) => (
        <Pressable
          key={index}
          style={optionStyle(index)}
          onPress={() => onChange(index)}
        >
          <Text style={textStyle(index)}>{option}</Text>
        </Pressable>
      ))}
    </View>
  );
}
