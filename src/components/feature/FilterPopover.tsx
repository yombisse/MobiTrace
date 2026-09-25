import React, { useState, useRef, useEffect } from 'react';
import { Modal, View, Text, Pressable, StyleSheet, Animated, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { useTheme } from '../../theme';
import { X, ChevronDown } from 'lucide-react-native';
import { FilterDraft, FilterType, FilterPeriod, FilterStatus, FilterSort } from '../../hooks/useTransactionFilters';
import { TextField } from '../ui/TextField';
import { useReseaux } from '../../hooks/useReseaux';
import dayjs from 'dayjs';

interface FilterPopoverProps {
  visible: boolean;
  onClose: () => void;
  draftFilters: FilterDraft;
  onDraftChange: (filters: FilterDraft) => void;
  onApply: () => void;
  onReset: () => void;
}

const TYPE_OPTIONS = [
  { label: 'Tous', value: 'all' as FilterType },
  { label: 'Dépôts', value: 'depot' as FilterType },
  { label: 'Retraits', value: 'retrait' as FilterType },
];

const PERIOD_OPTIONS = [
  { label: 'Toutes', value: 'all' as FilterPeriod },
  { label: "Aujourd'hui", value: 'today' as FilterPeriod },
  { label: '7 derniers jours', value: 'last7days' as FilterPeriod },
  { label: 'Ce mois', value: 'thisMonth' as FilterPeriod },
  { label: 'Personnalisée', value: 'custom' as FilterPeriod },
];

const STATUS_OPTIONS = [
  { label: 'Tous', value: 'all' as FilterStatus },
  { label: 'Enregistrée', value: 'ENREGISTREE' as FilterStatus },
  { label: 'Modifiée', value: 'MODIFIEE' as FilterStatus },
  { label: 'Annulée', value: 'ANNULEE' as FilterStatus },
];

const SORT_OPTIONS = [
  { label: 'Plus récentes', value: 'date_desc' as FilterSort },
  { label: 'Plus anciennes', value: 'date_asc' as FilterSort },
  { label: 'Montant décroissant', value: 'amount_desc' as FilterSort },
  { label: 'Montant croissant', value: 'amount_asc' as FilterSort },
];

export function FilterPopover({
  visible,
  onClose,
  draftFilters,
  onDraftChange,
  onApply,
  onReset,
}: FilterPopoverProps) {
  const { colors, spacing, typography } = useTheme();
  const { data: reseaux } = useReseaux();
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.4)).current;
  
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.4,
          duration: 120,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.4,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const updateFilter = (key: keyof FilterDraft, value: any) => {
    onDraftChange({ ...draftFilters, [key]: value });
  };

  const reseauOptions = [
    { label: 'Tous', value: '' },
    ...(reseaux?.map(r => ({ label: r.nom, value: r.id })) || []),
  ];

  const renderDropdown = (
    label: string,
    value: string,
    options: { label: string; value: string | FilterType | FilterPeriod | FilterStatus }[],
    key: keyof FilterDraft
  ) => {
    const selectedOption = options.find(opt => opt.value === value);
    const isExpanded = expandedSection === key;

    return (
      <View style={styles.dropdownSection}>
        <Pressable
          onPress={() => toggleSection(key)}
          style={[styles.dropdownHeader, { borderBottomColor: isExpanded ? colors.line : 'transparent' }]}
        >
          <Text style={[typography.caption, { color: colors.inkFaint }]}>{label}</Text>
          <View style={styles.dropdownValue}>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '500' }]}>
              {selectedOption?.label || 'Sélectionner'}
            </Text>
            <ChevronDown size={16} color={colors.inkSoft} style={{ marginLeft: spacing.xs }} />
          </View>
        </Pressable>
        {isExpanded && (
          <View style={styles.dropdownOptions}>
            {options.map((option) => (
              <Pressable
                key={option.value as string}
                onPress={() => {
                  updateFilter(key, option.value);
                  setExpandedSection(null);
                }}
                style={[
                  styles.dropdownOption,
                  { backgroundColor: value === option.value ? colors.mint : 'transparent' },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    { color: value === option.value ? colors.forestDeep : colors.ink },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
    >
      <Pressable style={styles.overlay} onPress={handleClose}>
        <Animated.View
          style={[
            styles.popover,
            {
              backgroundColor: colors.surface,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 8,
            },
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
          onStartShouldSetResponder={() => true}
        >
          <ScrollView style={styles.content} nestedScrollEnabled>
            {renderDropdown('Type', draftFilters.type_operation, TYPE_OPTIONS, 'type_operation')}
            {renderDropdown('Période', draftFilters.periode, PERIOD_OPTIONS, 'periode')}
            
            {draftFilters.periode === 'custom' && (
              <View style={styles.customDateSection}>
                <TextField
                  label="Date de début"
                  placeholder="YYYY-MM-DD"
                  value={draftFilters.date_debut || ''}
                  onChangeText={(text) => updateFilter('date_debut', text)}
                />
                <TextField
                  label="Date de fin"
                  placeholder="YYYY-MM-DD"
                  value={draftFilters.date_fin || ''}
                  onChangeText={(text) => updateFilter('date_fin', text)}
                />
              </View>
            )}
            
            {renderDropdown('Réseau', draftFilters.reseau_id, reseauOptions, 'reseau_id')}
            {renderDropdown('Statut', draftFilters.statut, STATUS_OPTIONS, 'statut')}
            {renderDropdown('Tri', draftFilters.sort_by, SORT_OPTIONS, 'sort_by')}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.line }]}>
            <TouchableOpacity
              onPress={onReset}
              style={[styles.footerButton, { borderColor: colors.line }]}
            >
              <Text style={[typography.body, { color: colors.inkSoft }]}>Réinitialiser</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onApply}
              style={[styles.footerButton, styles.applyButton, { backgroundColor: colors.forest }]}
            >
              <Text style={[typography.body, { color: 'white', fontWeight: '600' }]}>Appliquer</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    padding: 16,
    paddingTop: 80,
  },
  popover: {
    width: '60%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  content: {
    maxHeight: 400,
    padding: 16,
  },
  dropdownSection: {
    marginBottom: 16,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  dropdownValue: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownOptions: {
    marginTop: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  dropdownOption: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  customDateSection: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    borderTopWidth: 1,
    padding: 16,
    gap: 12,
  },
  footerButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  applyButton: {
    borderWidth: 0,
  },
});