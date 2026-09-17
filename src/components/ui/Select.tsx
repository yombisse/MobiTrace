import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTheme } from '../../theme';
import { TextField } from './TextField';
import { ChevronDown, X, Check } from 'lucide-react-native';

interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps {
  label?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  options: SelectOption[];
  searchable?: boolean;
}

export function Select({
  label,
  value,
  onValueChange,
  placeholder = 'Sélectionner...',
  helperText,
  error,
  options,
  searchable = false,
}: SelectProps) {
  const theme = useTheme();
  const colors = theme?.colors;
  const spacing = theme?.spacing;
  const typography = theme?.typography;

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  if (!colors || !spacing || !typography) {
    console.error('Theme not available in Select component');
    return null;
  }

  const selectedOption = options.find((opt) => opt.value === value);
  const displayValue = selectedOption?.label || '';

  const filteredOptions = searchable
    ? options.filter((opt) =>
        opt.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : options;

  const handleSelect = (option: SelectOption) => {
    onValueChange?.(option.value);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleClear = () => {
    onValueChange?.('');
  };

  const helperColor = error ? colors.brick : colors.inkSoft;

  return (
    <View>
      {label && (
        <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
          {label}
        </Text>
      )}
      <Pressable onPress={() => setIsOpen(true)}>
        <View pointerEvents="none">
          <TextField
            placeholder={placeholder}
            value={displayValue}
            onChangeText={() => {}}
            iconRight={<ChevronDown size={20} color={colors.inkSoft} />}
            helperText={error || helperText}
            helperVariant={error ? 'danger' : 'neutral'}
          />
        </View>
      </Pressable>

      <Modal
        visible={isOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsOpen(false)}
      >
        <View style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
        }}>
          <View style={{
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            paddingBottom: 32,
            maxHeight: '80%',
            backgroundColor: colors.surface,
          }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                Sélectionner une option
              </Text>
              <Pressable onPress={() => setIsOpen(false)} style={{ padding: 8 }}>
                <X size={24} color={colors.ink} />
              </Pressable>
            </View>

            {searchable && (
              <View style={{ marginBottom: 16 }}>
                <TextField
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
            )}

            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
              {filteredOptions.length === 0 ? (
                <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                  <Text style={[typography.body, { color: colors.inkSoft }]}>
                    Aucune option trouvée
                  </Text>
                </View>
              ) : (
                filteredOptions.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 16,
                        paddingHorizontal: 16,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.line,
                      },
                      option.value === value && { backgroundColor: colors.mint },
                    ]}
                    onPress={() => handleSelect(option)}
                  >
                    <Text
                      style={[
                        typography.body,
                        {
                          color: option.value === value ? colors.forestDeep : colors.ink,
                          flex: 1,
                        },
                      ]}
                    >
                      {option.label}
                    </Text>
                    {option.value === value && (
                      <Check size={20} color={colors.forestDeep} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}