import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, TextInput, Text } from 'react-native';
import { useTheme } from '../../theme';
import { Chip } from '../ui/Chip';

interface AmountInputProps {
  value: string;
  onChangeText: (v: string) => void;
  quickAmounts?: number[];
}

export function AmountInput({ value, onChangeText, quickAmounts = [1000, 2000, 5000, 10000, 25000] }: AmountInputProps) {
  const { colors, spacing, radius, typography } = useTheme();
  const [displayValue, setDisplayValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  // Format number with thousands separator
  const formatAmount = (amount: string): string => {
    const numericValue = amount.replace(/\D/g, '');
    if (!numericValue) return '';
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  // Update display value when external value changes
  useEffect(() => {
    setDisplayValue(formatAmount(value));
  }, [value]);

  const handleTextChange = (text: string) => {
    // Remove spaces and non-numeric characters for internal value
    const numericValue = text.replace(/\D/g, '');
    onChangeText(numericValue);
  };

  const handleQuickAmount = (amount: number) => {
    onChangeText(amount.toString());
  };

  const isQuickAmountSelected = (amount: number): boolean => {
    return value === amount.toString();
  };

  return (
    <View>
      <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
        Montant (FCFA)
      </Text>
      
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: 1,
          paddingHorizontal: spacing.md,
          height: 48,
          borderColor: isFocused ? colors.primary : colors.border,
          borderRadius: radius.md,
          backgroundColor: colors.surface,
          marginBottom: spacing.md,
        }}
      >
        <TextInput
          style={[
            {
              flex: 1,
            },
            typography.body,
            { color: colors.textPrimary },
          ]}
          placeholder="0"
          placeholderTextColor={colors.textTertiary}
          keyboardType="numeric"
          value={displayValue}
          onChangeText={handleTextChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />
        <Text style={[typography.body, { color: colors.textSecondary, marginLeft: spacing.sm }]}>
          FCFA
        </Text>
      </View>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={AmountInputStyles.chipsContainer}
        contentContainerStyle={AmountInputStyles.chipsContent}
      >
        {quickAmounts.map((amount) => (
          <View key={amount} style={{ marginRight: spacing.sm }}>
            <Chip
              label={formatAmount(amount.toString())}
              selected={isQuickAmountSelected(amount)}
              onPress={() => handleQuickAmount(amount)}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const AmountInputStyles = StyleSheet.create({
  chipsContainer: {
    marginTop: 8,
  },
  chipsContent: {
    paddingRight: 16,
  },
});
