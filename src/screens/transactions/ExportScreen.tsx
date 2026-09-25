import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, SafeAreaView, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { DatePicker } from '../../components/ui/DatePicker';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { Calendar, Download, FileText, Info } from 'lucide-react-native';
import { useReseaux } from '../../hooks/useReseaux';
import { useExportTransactions } from '../../hooks/useExportTransactions';
import dayjs from 'dayjs';

interface ExportData {
  debut: string;
  fin: string;
  reseau?: string;
}

interface ExportData {
  debut: string;
  fin: string;
  reseau?: string;
}

export function ExportScreen() {
  const navigation = useNavigation();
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

    // Vérifier que les dates ne sont pas dans le futur
    if (startDate.isAfter(today) || endDate.isAfter(today)) {
      setValidationError('Les dates ne peuvent pas être dans le futur');
      return false;
    }

    // Vérifier que début <= fin
    if (startDate.isAfter(endDate)) {
      setValidationError('La date de début doit être antérieure ou égale à la date de fin');
      return false;
    }

    // Vérifier que la période ne dépasse pas 3 mois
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
      Alert.alert('Succès', 'PDF exporté avec succès');
    } catch (error) {
      // L'erreur est déjà gérée dans le hook
      console.error('Export error:', error);
    }
  };

  const reseauOptions = reseaux?.map(r => ({
    label: r.nom,
    value: r.id,
  })) || [];

  // Formatter les dates en YYYY-MM-DD à partir de la date locale
  const formatDate = (date: Date) => {
    return dayjs(date).format('YYYY-MM-DD');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Exporter les transactions"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: spacing.md }]}
      >
        {/* Header moderne */}
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: colors.forest + '15' }]}>
            <Download size={32} color={colors.forest} />
          </View>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginTop: spacing.md }]}>
            Export PDF
          </Text>
          <Text style={[typography.body, { color: colors.inkSoft, marginTop: spacing.xs }]}>
            Sélectionnez la période et le réseau pour exporter
          </Text>

          {/* Note d'information */}
          <View style={[styles.infoCard, { backgroundColor: colors.forest + '10', borderColor: colors.forest + '30' }]}>
            <Info size={16} color={colors.forest} />
            <Text style={[typography.caption, { color: colors.forestDeep, marginLeft: spacing.sm }]}>
              Période maximale : 3 mois · Maximum 2000 transactions
            </Text>
          </View>
        </View>

        {/* Formulaire */}
        <View style={[styles.formCard, { backgroundColor: colors.surface, shadowColor: colors.ink + '10' }]}>
          <View style={styles.formSection}>
            <View style={styles.fieldRow}>
              <View style={[styles.fieldIcon, { backgroundColor: colors.forest + '15' }]}>
                <Calendar size={20} color={colors.forest} />
              </View>
              <View style={styles.fieldContent}>
                <Text style={[typography.caption, { color: colors.inkFaint, marginBottom: spacing.xs }]}>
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
                <Text style={[typography.caption, { color: colors.inkFaint, marginBottom: spacing.xs }]}>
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
                <Text style={[typography.caption, { color: colors.inkFaint, marginBottom: spacing.xs }]}>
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

        <Button
          variant="primary"
          label={loading ? 'Génération en cours...' : 'Générer le PDF'}
          onPress={handleExport}
          disabled={!isFormValid || loading}
          iconRight={loading ? <ActivityIndicator size="small" color="white" /> : undefined}
          style={styles.exportButton}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
  },
  formCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  formSection: {
    gap: 8,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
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
    marginBottom: 24,
  },
  exportButton: {
    marginBottom: 24,
  },
});
