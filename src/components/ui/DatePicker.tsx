import React, { useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../theme';
import { TextField } from './TextField';
import { Calendar, X } from 'lucide-react-native';

interface DatePickerProps {
  label?: string;
  value?: string;
  onChangeText?: (date: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  yearRange?: { min: number; max: number };
}

export function DatePicker({
  label,
  value,
  onChangeText,
  placeholder = 'YYYY-MM-DD',
  helperText,
  error,
  minimumDate,
  maximumDate,
  yearRange,
}: DatePickerProps) {
  const { colors, spacing, typography } = useTheme();
  const [show, setShow] = useState(false);

  const selectedDate = value ? new Date(value) : null;

  const formatDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShow(false);
    }

    if (selectedDate) {
      const formattedDate = formatDate(selectedDate);
      onChangeText?.(formattedDate);
    }
  };

  const handleClear = () => {
    onChangeText?.('');
  };

  const getMinDate = () => {
    if (minimumDate) return minimumDate;
    if (yearRange?.min) {
      return new Date(yearRange.min, 0, 1);
    }
    return undefined;
  };

  const getMaxDate = () => {
    if (maximumDate) return maximumDate;
    if (yearRange?.max) {
      return new Date(yearRange.max, 11, 31);
    }
    return undefined;
  };

  return (
    <View>
      {label && (
        <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
          {label}
        </Text>
      )}
      <Pressable onPress={() => setShow(true)}>
        <View pointerEvents="none">
          <TextField
            placeholder={placeholder}
            value={value}
            onChangeText={() => {}}
            icon={<Calendar size={20} color={colors.inkSoft} />}
            iconRight={value ? <X size={20} color={colors.inkSoft} onPress={handleClear} /> : undefined}
            helperText={error || helperText}
            helperVariant={error ? 'danger' : 'neutral'}
          />
        </View>
      </Pressable>

      {show && (
        <DateTimePicker
          value={selectedDate || new Date()}
          mode="date"
          display="calendar"
          onChange={handleDateChange}
          minimumDate={getMinDate()}
          maximumDate={getMaxDate()}
        />
      )}
    </View>
  );
}