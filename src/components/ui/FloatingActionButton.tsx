import React from 'react';
import { Pressable, StyleSheet, Text, ViewStyle, TextStyle, Platform } from 'react-native';
import { useTheme } from '../../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';

interface FloatingActionButtonProps {
  icon?: React.ReactNode;
  onPress: () => void;
  label?: string;
}

export function FloatingActionButton({ icon = <Plus size={24} color="white" />, onPress, label }: FloatingActionButtonProps) {
  const { colors, spacing, radius, typography } = useTheme();
  const insets = useSafeAreaInsets();

  const buttonStyle: ViewStyle = {
    position: 'absolute',
    bottom: spacing.xl + insets.bottom,
    right: spacing.lg,
    backgroundColor: colors.forest,
    borderRadius: radius.full,
    minHeight: 56,
    minWidth: label ? undefined : 56,
    width: label ? 'auto' : 56,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
    paddingHorizontal: label ? spacing.lg : 0,
    flexDirection: 'row',
    gap: label ? spacing.sm : 0,
  };

  const textStyle: TextStyle = {
    ...typography.body,
    color: 'white',
    fontWeight: '600',
  };

  return (
    <Pressable
      style={({ pressed }) => [
        buttonStyle,
        pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
      ]}
      onPress={onPress}
    >
      {icon}
      {label && <Text style={textStyle}>{label}</Text>}
    </Pressable>
  );
}
