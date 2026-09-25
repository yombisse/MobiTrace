import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { TransactionFilters } from '../../hooks/useTransactionFilters';

interface ActiveFilterChipsProps {
  filters: TransactionFilters;
  onRemoveFilter: (filterKey: keyof TransactionFilters) => void;
  getFilterLabel: (filterKey: keyof TransactionFilters, reseaux?: any[]) => string | null;
  reseaux?: any[];
}

export function ActiveFilterChips({ filters, onRemoveFilter, getFilterLabel, reseaux }: ActiveFilterChipsProps) {
  const { colors, spacing, typography } = useTheme();

  const filterKeys: (keyof TransactionFilters)[] = ['type_operation', 'periode', 'reseau_id', 'statut'];
  
  const activeFilters = filterKeys
    .map(key => ({ key, label: getFilterLabel(key, reseaux) }))
    .filter(({ label }) => label !== null);

  if (activeFilters.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipsContainer}
    >
      {activeFilters.map(({ key, label }) => (
        <Pressable
          key={key}
          onPress={() => onRemoveFilter(key)}
          style={[styles.chip, { backgroundColor: colors.mint, borderColor: colors.forest }]}
        >
          <Text style={[typography.caption, { color: colors.forestDeep || colors.forest, fontWeight: '500' }]}>
            {label}
          </Text>
          <X size={14} color={colors.forestDeep || colors.forest} style={styles.chipIcon} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chipsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipIcon: {
    marginLeft: 6,
  },
});