import React from 'react';
import { View, Pressable, Text } from 'react-native';
import { useTheme } from '../../theme';
import { TextField } from './TextField';

interface SearchHeaderProps {
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  onFilterPress?: () => void;
}

export function SearchHeader({
  placeholder = 'Rechercher...',
  value,
  onChangeText,
  onFilterPress,
}: SearchHeaderProps) {
  const { colors, spacing } = useTheme();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ flex: 1 }}>
        <TextField
          placeholder={placeholder}
          value={value}
          onChangeText={onChangeText}
          icon={<Text style={{ fontSize: 16 }}>🔍</Text>}
        />
      </View>
      {onFilterPress && (
        <Pressable
          onPress={onFilterPress}
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 16 }}>⚙️</Text>
        </Pressable>
      )}
    </View>
  );
}
