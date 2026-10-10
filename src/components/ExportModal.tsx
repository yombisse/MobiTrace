import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, Modal, Alert } from 'react-native';
import { useTheme } from '../theme';
import { DatePicker } from './ui/DatePicker';
import { Select } from './ui/Select';
import { Button } from './ui/Button';
import { Calendar, Download, FileText, Info, XCircle } from 'lucide-react-native';
import { useReseaux } from '../hooks/useReseaux';
import { useExportTransactions } from '../hooks/useExportTransactions';
import { Pressable } from 'react-native';
import dayjs from 'dayjs';

interface ExportModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ExportModal({ visible, onClose }: ExportModalProps) {
  const { colors, spacing, typography } = useTheme();
  const { data: reseaux } = useReseaux();
  const { exportPdf, loading, error } = useExportTransactions();

  const [debut, setDebut] = useState<string | undefined>(undefined);
  const [fin, setFin] = useState<string | undefined>(undefined);
  const [reseau, setReseau] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const validateDates = () => {
    if (!debut || !fin) {
      setValidationError('Veuillez sélectionner les dates de début et de fin');
      return false;
    }

    const startDate = dayjs(debut);
    const endDate = dayjs(fin);
    const today = dayjs();

    if (startDate.isAfter(today) || endDate.isAfter(today)) {
      setValidationError('Les dates ne peuvent pas être dans le futur');
      return false;
    }

    if (startDate.isAfter(endDate)) {
      setValidationError('La date de début doit être antérieure ou égale à la date de fin');
      return false;
    }

    const monthsDiff = endDate.diff(startDate, 'month', true);
    if (monthsDiff > 3) {
      setValidationError('La période ne peut pas dépasser 3 mois');
      return false;
    }

    setValidationError(null);
    return true;
  };

  const isFormValid = debut && fin && !validationError;

  const handleExport = async () => {
    if (!validateDates()) return;

    try {
      await exportPdf({
        debut: debut || '',
        fin: fin || '',
        reseau: reseau || undefined,
      });
      Alert.alert('Succès', 'PDF exporté avec succès', [
        { text: 'OK', onPress: onClose }
      ]);
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  const reseauOptions = reseaux?.map(r => ({
    label: r.nom,
    value: r.id,
  })) || [];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginLeft: 100 }]}>
              Export PDF
            </Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent}>
            {/* Note d'information */}
            <View style={[styles.infoCard, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <Info size={16} color={colors.forest} />
              <Text style={[typography.caption, { color: colors.inkSoft, marginLeft: spacing.sm }]}>
                Période maximale : 3 mois · Maximum 2000 transactions
              </Text>
            </View>

            {/* Formulaire */}
            <View style={[styles.formCard, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <View style={styles.fieldRow}>
                <View style={[styles.fieldIcon, { backgroundColor: colors.forest + '15' }]}>
                  <Calendar size={20} color={colors.forest} />
                </View>
                <View style={styles.fieldContent}>
                  <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
                    Date de début
                  </Text>
                  <DatePicker
                    value={debut || undefined}
                    onChangeText={setDebut}
                    placeholder="Sélectionner"
                  />
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.fieldRow}>
                <View style={[styles.fieldIcon, { backgroundColor: colors.forest + '15' }]}>
                  <Calendar size={20} color={colors.forest} />
                </View>
                <View style={styles.fieldContent}>
                  <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
                    Date de fin
                  </Text>
                  <DatePicker
                    value={fin || undefined}
                    onChangeText={setFin}
                    placeholder="Sélectionner"
                  />
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.fieldRow}>
                <View style={[styles.fieldIcon, { backgroundColor: colors.amberSoft }]}>
                  <FileText size={20} color={colors.amber} />
                </View>
                <View style={styles.fieldContent}>
                  <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
                    Réseau (optionnel)
                  </Text>
                  <Select
                    value={reseau}
                    onValueChange={setReseau}
                    options={[
                      { label: 'Tous les réseaux', value: '' },
                      ...reseauOptions,
                    ]}
                    placeholder="Sélectionner un réseau"
                  />
                </View>
              </View>
            </View>

            {validationError && (
              <View style={[styles.errorCard, { backgroundColor: colors.brickSoft }]}>
                <Text style={[typography.body, { color: colors.brick }]}>{validationError}</Text>
              </View>
            )}

            {error && (
              <View style={[styles.errorCard, { backgroundColor: colors.brickSoft }]}>
                <Text style={[typography.body, { color: colors.brick }]}>{error}</Text>
              </View>
            )}

            <View style={[styles.buttonContainer, { marginTop: spacing.xl }]}>
              <Button
                variant="outline"
                label="Annuler"
                onPress={onClose}
                disabled={loading}
              />
              <View style={{ marginTop: spacing.sm }}>
                <Button
                  variant="primary"
                  label={loading ? 'Génération en cours...' : 'Générer le PDF'}
                  onPress={handleExport}
                  disabled={!isFormValid || loading}
                  iconRight={loading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 20,
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  formCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  fieldIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  fieldContent: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  errorCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  buttonContainer: {
    flexDirection:'row',
    justifyContent:'space-between',
    gap: 8,
    paddingBottom:50,
    marginHorizontal:16
  },
});
