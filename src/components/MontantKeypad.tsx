import React from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import { useTheme } from '../theme';
import { X } from 'lucide-react-native';

interface MontantKeypadProps {
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;

export function MontantKeypad({ value, onChange, onClose }: MontantKeypadProps) {
  const { colors, spacing, typography } = useTheme();

  const handlePress = (digit: string) => {
    if (value === '0') {
      onChange(digit);
    } else if (value.length < 10) {
      onChange(value + digit);
    }
  };

  const handleBackspace = () => {
    if (value.length > 1) {
      onChange(value.slice(0, -1));
    } else {
      onChange('0');
    }
  };

  const formatAmount = (amount: string) => {
    const num = parseInt(amount, 10);
    if (isNaN(num)) return '0';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const buttons = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['1000', '0', '⌫'],
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      {/* Header avec montant */}
      <View style={[styles.header, { borderBottomColor: colors.line }]}>
        <Pressable onPress={onClose} style={styles.closeButton}>
          <X size={24} color={colors.ink} />
        </Pressable>
        <Text style={[typography.h1, { color: colors.ink, fontWeight: '700' }]}>
          {formatAmount(value)} FCFA
        </Text>
        <View style={styles.closeButton} />
      </View>

      {/* Clavier */}
      <View style={styles.keypad}>
        {buttons.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((btn) => (
              <Pressable
                key={btn}
                style={[
                  styles.key,
                  {
                    backgroundColor: btn === '1000' ? colors.mint : colors.background,
                  },
                ]}
                onPress={() => {
                  if (btn === '⌫') {
                    handleBackspace();
                  } else if (btn === '1000') {
                    const current = parseInt(value, 10);
                    onChange(String(current + 1000));
                  } else {
                    handlePress(btn);
                  }
                }}
              >
                <Text
                  style={[
                    typography.h2,
                    {
                      color: btn === '1000' ? colors.forest : colors.ink,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {btn}
                </Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 40,
    height: 40,
  },
  keypad: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  key: {
    width: '31%',
    aspectRatio: 1.5,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
