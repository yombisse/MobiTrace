import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Modal, ScrollView } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './ui/Button';
import { XCircle, ArrowUp, ArrowDown, Phone } from 'lucide-react-native';
import { ClientConsentButton } from './feature/ClientConsentButton';

interface ConsentData {
  typeOperation: 'depot' | 'retrait';
  montant: string;
  telephone: string;
  nom: string;
  prenoms: string;
  reseau?: {
    id: string;
    nom: string;
    code: string;
  };
}

interface ConsentModalProps {
  visible: boolean;
  data: ConsentData;
  onClose: () => void;
  onConfirm: () => void;
}

const SEUIL_CONFIRMATION_SIMPLE = 2000;

export function ConsentModal({
  visible,
  data,
  onClose,
  onConfirm,
}: ConsentModalProps) {
  const { colors, spacing, typography } = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const montantNum = parseInt(data.montant, 10);
  const useSimpleConfirmation = montantNum < SEUIL_CONFIRMATION_SIMPLE;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm();
      setIsSubmitting(false);
      onClose();
    } catch (error) {
      console.error('Erreur confirmation:', error);
      setIsSubmitting(false);
    }
  };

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
              Confirmation
            </Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent}>
            {/* Récapitulatif */}
            <View style={[styles.recapCard, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <View style={styles.recapRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Type d'opération</Text>
                <View style={[styles.operationBadge, { backgroundColor: data.typeOperation === 'depot' ? colors.mint : colors.brickSoft }]}>
                  {data.typeOperation === 'depot' ? (
                    <ArrowDown size={16} color={colors.forestDeep} />
                  ) : (
                    <ArrowUp size={16} color={colors.brick} />
                  )}
                  <Text style={[typography.caption, { color: data.typeOperation === 'depot' ? colors.forestDeep : colors.brick, marginLeft: spacing.xs, fontWeight: '600' }]}>
                    {data.typeOperation === 'depot' ? 'Dépôt' : 'Retrait'}
                  </Text>
                </View>
              </View>

              <View style={styles.recapRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Montant</Text>
                <Text style={[typography.h2, { color: colors.forest, fontWeight: '700' }]}>
                  {data.montant} FCFA
                </Text>
              </View>

              <View style={styles.recapRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Réseau</Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {data.reseau?.nom}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.recapRow}>
                <View style={styles.clientInfo}>
                  <Phone size={16} color={colors.inkSoft} />
                  <Text style={[typography.caption, { color: colors.inkSoft, marginLeft: spacing.xs }]}>
                    {data.telephone}
                  </Text>
                </View>
              </View>

              <View style={styles.recapRow}>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {data.prenoms} {data.nom}
                </Text>
              </View>
            </View>

            {/* Info seuil */}
            <View style={[styles.infoBox, { backgroundColor: colors.mint }]}>
              <Text style={[typography.caption, { color: colors.forestDeep }]}>
                {useSimpleConfirmation 
                  ? 'Montant < 2000 FCFA : appui simple pour confirmer'
                  : 'Montant ≥ 2000 FCFA : maintenez l\'appui pour confirmer'
                }
              </Text>
            </View>

            <View style={[styles.buttonContainer, { marginTop: spacing.xl }]}>
              <Button
                variant="outline"
                label="Annuler"
                onPress={onClose}
                disabled={isSubmitting}
              />
              <View style={{ marginTop: spacing.sm }}>
                {useSimpleConfirmation ? (
                  <Button
                    variant="primary"
                    label="Confirmer"
                    onPress={handleConfirm}
                    disabled={isSubmitting}
                    iconRight={isSubmitting ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
                  />
                ) : (
                  <ClientConsentButton
                    onConfirm={handleConfirm}
                    disabled={isSubmitting}
                    isLoading={isSubmitting}
                  />
                )}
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
    maxHeight: '70%',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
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
  recapCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  recapRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  operationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#E7EBE6',
    marginVertical: 12,
  },
  clientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoBox: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  buttonContainer: {
    gap: 8,
  },
});
