import React from 'react';
import { View, Text, Pressable, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

interface SegmentedToggleProps {
  options: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
  selectedColors?: string[]; // Couleurs personnalisées pour chaque option sélectionnée
  variant?: 'filled' | 'outline'; // Style du toggle
}

export function SegmentedToggle({
  options,
  selectedIndex,
  onChange,
  selectedColors,
  variant = 'filled',
}: SegmentedToggleProps) {
  const { colors, spacing, radius, typography } = useTheme();

  const containerStyle: ViewStyle = {
    flexDirection: 'row',
    backgroundColor: variant === 'outline' ? 'transparent' : colors.background,
    borderRadius: radius.full,
    padding: variant === 'outline' ? spacing.xs : spacing.xs,
    gap: 8,
  };

  const optionStyle = (index: number): ViewStyle => ({
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: variant === 'outline' 
      ? (index === selectedIndex ? colors.forest : colors.surface)
      : (index === selectedIndex 
        ? (selectedColors?.[index] || colors.surface)
        : 'transparent'),
    borderWidth: variant === 'outline' && index === selectedIndex ? 1 : 0,
    borderColor: variant === 'outline' && index === selectedIndex ? colors.forest : 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: index === selectedIndex ? 0.1 : 0,
    shadowRadius: index === selectedIndex ? 2 : 0,
    elevation: index === selectedIndex ? 1 : 0,
  });

  const textStyle = (index: number) => {
    const fontWeight: '600' | '400' = index === selectedIndex ? '600' : '400';
    const selectedColor = selectedColors?.[index];
    return {
      ...typography.body,
      fontWeight,
      color: variant === 'outline'
        ? (index === selectedIndex ? colors.surface : colors.textSecondary)
        : (index === selectedIndex 
          ? (selectedColor ? '#FFFFFF' : colors.textPrimary)
          : colors.textSecondary),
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
