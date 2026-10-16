import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import BottomSheet from '@gorhom/bottom-sheet';
import { useTheme } from '../../theme';
import { Button } from '../ui';
import { DatePicker } from '../ui/DatePicker';
import { Select } from '../ui/Select';
import { useReseaux } from '../../hooks/useReseaux';
import dayjs from 'dayjs';

interface ExportModalProps {
  visible: boolean;
  onClose: () => void;
  onExport: (params: { debut: string; fin: string; reseau_id?: string }) => void;
  isLoading?: boolean;
}

export function ExportModal({
  visible,
  onClose,
  onExport,
  isLoading = false,
}: ExportModalProps) {
  console.log('ExportModal component rendering, visible:', visible);
  const { colors, spacing, typography } = useTheme();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const { data: reseaux } = useReseaux();

  const [dateDebut, setDateDebut] = useState<string>('');
  const [dateFin, setDateFin] = useState<string>('');
  const [reseauId, setReseauId] = useState<string>('');

  React.useEffect(() => {
    console.log('ExportModal visible prop changed:', visible);
    if (visible) {
      console.log('Expanding bottom sheet');
      bottomSheetRef.current?.expand();
    } else {
      console.log('Closing bottom sheet');
      bottomSheetRef.current?.close();
    }
  }, [visible]);

  const handleExport = () => {
    if (!dateDebut || !dateFin) {
      Alert.alert('Erreur', 'Veuillez sélectionner une date de début et de fin');
      return;
    }

    if (dayjs(dateFin).isBefore(dayjs(dateDebut))) {
      Alert.alert('Erreur', 'La date de fin doit être après la date de début');
      return;
    }

    onExport({
      debut: dateDebut,
      fin: dateFin,
      reseau_id: reseauId || undefined,
    });
    
    // Fermer la modal après l'appel à onExport
    handleClose();
  };

  const resetForm = () => {
    setDateDebut('');
    setDateFin('');
    setReseauId('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!visible) {
    return null;
  }

  const reseauOptions = [
    { label: 'Tous les réseaux', value: '' },
    ...(reseaux?.map((r) => ({ label: r.nom, value: r.id })) || []),
  ];

  return (
    <BottomSheet
      ref={bottomSheetRef}
      snapPoints={['70%']}
      enablePanDownToClose
      onClose={handleClose}
      backgroundStyle={{
        backgroundColor: colors.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
      }}
      handleIndicatorStyle={{
        backgroundColor: colors.border,
      }}
    >
      <View
        style={{
          flex: 1,
          paddingHorizontal: spacing.xl,
          paddingVertical: spacing.lg,
          paddingBottom: spacing.xl + 20,
        }}
      >
        <Text
          style={[
            typography.h2,
            { color: colors.ink, fontWeight: '700', marginBottom: spacing.lg },
          ]}
        >
          Exporter les transactions
        </Text>

        <View style={{ marginBottom: spacing.md }}>
          <Text
            style={[
              typography.caption,
              { color: colors.inkSoft, marginBottom: spacing.sm },
            ]}
          >
            Date de début
          </Text>
          <DatePicker
            value={dateDebut}
            onChangeText={setDateDebut}
            placeholder="Sélectionner la date de début"
          />
        </View>

        <View style={{ marginBottom: spacing.md }}>
          <Text
            style={[
              typography.caption,
              { color: colors.inkSoft, marginBottom: spacing.sm },
            ]}
          >
            Date de fin
          </Text>
          <DatePicker
            value={dateFin}
            onChangeText={setDateFin}
            placeholder="Sélectionner la date de fin"
          />
        </View>

        <View style={{ marginBottom: spacing.xl }}>
          <Text
            style={[
              typography.caption,
              { color: colors.inkSoft, marginBottom: spacing.sm },
            ]}
          >
            Réseau (optionnel)
          </Text>
          <Select
            value={reseauId}
            onValueChange={setReseauId}
            options={reseauOptions}
            placeholder="Tous les réseaux"
          />
        </View>

        <View style={styles.buttonContainer}>
          <Button
            variant="primary"
            label={isLoading ? 'Génération...' : 'Générer'}
            onPress={handleExport}
            disabled={isLoading || !dateDebut || !dateFin}
            iconRight={isLoading ? <ActivityIndicator size="small" color="white" /> : undefined}
            style={{ flex: 1 }}
          />
          <Button
            variant="outline"
            label="Annuler"
            onPress={handleClose}
            disabled={isLoading}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 50,
  },
});
