import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator, Modal, ScrollView, Alert } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './ui/Button';
import { TextField } from './ui/TextField';
import { XCircle, AlertTriangle, Info, ArrowUp, ArrowDown, Phone, Calendar, Hash } from 'lucide-react-native';
import { Transaction } from '../api/types';
import { useUpdateTransaction } from '../hooks/useUpdateTransaction';
import { getDisplayErrorMessage } from '../utils/apiError';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';

dayjs.locale('fr');

interface ModifierTransactionBottomSheetProps {
  transaction: Transaction;
  visible: boolean;
  onClose: () => void;
  onSuccess: (updatedTransaction: Transaction) => void;
}

export function ModifierTransactionBottomSheet({
  transaction,
  visible,
  onClose,
  onSuccess,
}: ModifierTransactionBottomSheetProps) {
  const { colors, spacing, typography } = useTheme();
  const updateTransaction = useUpdateTransaction();
  const queryClient = useQueryClient();

  const [montant, setMontant] = useState('');
  const [note, setNote] = useState('');
  const [motif, setMotif] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [montantError, setMontantError] = useState('');
  const [motifError, setMotifError] = useState('');

  // Valeurs originales pour comparaison
  const originalMontant = typeof transaction.montant === 'string' 
    ? parseFloat(transaction.montant) 
    : transaction.montant;
  const originalNote = transaction.note || '';

  // Pré-remplissage à l'ouverture
  useEffect(() => {
    if (visible) {
      setMontant(originalMontant.toString());
      setNote(originalNote);
      setMotif('');
      setErrorMessage('');
      setMontantError('');
      setMotifError('');
    }
  }, [visible, originalMontant, originalNote]);

  // Détection de changements
  const currentMontant = parseFloat(montant) || 0;
  const montantChanged = currentMontant !== originalMontant;
  const noteChanged = note !== originalNote;
  const hasChanges = montantChanged || noteChanged;
  const motifRequired = montantChanged;

  // Validation
  const isValid = currentMontant > 0 && (!motifRequired || motif.trim().length > 0);

  const handleClose = () => {
    if (hasChanges) {
      Alert.alert(
        'Abandonner les modifications',
        'Vous avez des modifications non enregistrées. Voulez-vous vraiment fermer ?',
        [
          { text: 'Annuler', style: 'cancel' },
          { 
            text: 'Fermer', 
            style: 'destructive',
            onPress: () => {
              setMontant(originalMontant.toString());
              setNote(originalNote);
              setMotif('');
              setErrorMessage('');
              setMontantError('');
              setMotifError('');
              onClose();
            }
          }
        ]
      );
    } else {
      onClose();
    }
  };

  const handleSave = async () => {
    if (!isValid) {
      if (currentMontant <= 0) {
        setMontantError('Le montant doit être positif');
      }
      if (motifRequired && !motif.trim()) {
        setMotifError('Le motif est obligatoire quand le montant change');
      }
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setMontantError('');
    setMotifError('');

    const payload: any = {};
    if (montantChanged) {
      payload.montant = currentMontant;
    }
    if (noteChanged) {
      payload.note = note.trim() || null;
    }
    if (motif.trim()) {
      payload.motif = motif.trim();
    }

    try {
      const updated = await updateTransaction.mutateAsync({
        transactionId: transaction.id,
        data: payload,
      });

      // Invalidation étendue
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transaction'] });
      queryClient.invalidateQueries({ queryKey: ['transactionHistory'] });
      queryClient.invalidateQueries({ queryKey: ['caisse', 'solde'] });
      queryClient.invalidateQueries({ queryKey: ['caisse', 'sessions', 'aujourdhui'] });
      queryClient.invalidateQueries({ queryKey: ['mes-reseaux'] });

      setIsLoading(false);
      onSuccess(updated);
      onClose();
    } catch (error: any) {
      setIsLoading(false);
      const errorMsg = getDisplayErrorMessage(error);
      
      // Session clôturée
      if (errorMsg.includes('Session clôturée')) {
        setErrorMessage(errorMsg);
        // Rafraîchir la transaction pour mettre à jour modifiable
        queryClient.invalidateQueries({ queryKey: ['transaction'] });
      } else {
        setErrorMessage(errorMsg);
      }
    }
  };

  const formatAmount = (amount: number): string => {
    return Math.abs(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const formatDate = (dateString: string): string => {
    return dayjs(dateString).format('DD MMM YYYY à HH:mm');
  };

  const isDeposit = transaction.type_operation === 'depot';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginLeft: 100 }]}>
              Modifier la transaction
            </Text>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent}>
            {errorMessage && (
              <View style={[styles.errorBanner, { backgroundColor: colors.brickSoft }]}>
                <AlertTriangle size={16} color={colors.brick} />
                <Text style={[typography.caption, { color: colors.brick, marginLeft: spacing.sm }]}>
                  {errorMessage}
                </Text>
              </View>
            )}

            {/* Zone 1: Informations non modifiables */}
            <View style={[styles.section, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: spacing.md }]}>
                Informations de la transaction
              </Text>
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.lg }]}>
                (non modifiables)
              </Text>

              {transaction.client && (
                <View style={styles.infoRow}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>Client</Text>
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {transaction.client.nom} {transaction.client.prenoms}
                  </Text>
                </View>
              )}

              {transaction.client?.telephone && (
                <View style={styles.infoRow}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>Téléphone</Text>
                  <View style={styles.infoValue}>
                    <Phone size={14} color={colors.inkSoft} />
                    <Text style={[typography.body, { color: colors.ink, fontWeight: '600', marginLeft: 4 }]}>
                      {transaction.client.telephone}
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.infoRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Réseau</Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {transaction.reseau?.nom}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Type</Text>
                <View style={[
                  styles.badge,
                  { 
                    backgroundColor: isDeposit ? colors.mint : colors.brickSoft,
                  }
                ]}>
                  {isDeposit ? (
                    <ArrowDown size={14} color={isDeposit ? colors.forestDeep : colors.brick} />
                  ) : (
                    <ArrowUp size={14} color={isDeposit ? colors.forestDeep : colors.brick} />
                  )}
                  <Text style={[
                    typography.caption,
                    { 
                      color: isDeposit ? colors.forestDeep : colors.brick,
                      fontWeight: '600',
                      marginLeft: 4
                    }
                  ]}>
                    {isDeposit ? 'Dépôt' : 'Retrait'}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Date</Text>
                <View style={styles.infoValue}>
                  <Calendar size={14} color={colors.inkSoft} />
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600', marginLeft: 4 }]}>
                    {formatDate(transaction.created_at)}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Référence</Text>
                <View style={styles.infoValue}>
                  <Hash size={14} color={colors.inkSoft} />
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600', marginLeft: 4 }]}>
                    {transaction.reference}
                  </Text>
                </View>
              </View>

              <View style={[styles.helpBanner, { backgroundColor: colors.amberSoft, marginTop: spacing.md }]}>
                <Info size={14} color={colors.amber} />
                <Text style={[typography.micro, { color: colors.amber, marginLeft: spacing.sm }]}>
                  Pour corriger le téléphone, le réseau ou le type, annulez la transaction puis créez-en une nouvelle.
                </Text>
              </View>
            </View>

            {/* Zone 2: À modifier */}
            <View style={[styles.section, { backgroundColor: colors.background, borderColor: colors.line, marginTop: spacing.lg }]}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: spacing.md }]}>
                À modifier
              </Text>

              <TextField
                label="Montant (FCFA)"
                placeholder="0"
                keyboardType="numeric"
                value={montant}
                onChangeText={setMontant}
                error={montantError}
                helperText={montantError ? undefined : 'Montant strictement positif'}
              />

              <TextField
                label="Note (visible sur la fiche de la transaction)"
                placeholder="Ajoutez une note..."
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={3}
                helperText="Optionnel"
              />
            </View>

            {/* Aperçu du changement de montant */}
            {montantChanged && (
              <View style={[styles.previewBanner, { backgroundColor: colors.mint, marginTop: spacing.lg }]}>
                <Text style={[typography.caption, { color: colors.forestDeep, fontWeight: '600' }]}>
                  Aperçu du changement
                </Text>
                <Text style={[typography.body, { color: colors.ink, marginTop: 4 }]}>
                  {formatAmount(originalMontant)} → {formatAmount(currentMontant)} FCFA
                  {' '}
                  {currentMontant > originalMontant ? (
                    <Text style={{ color: colors.forest }}> (+{formatAmount(currentMontant - originalMontant)})</Text>
                  ) : (
                    <Text style={{ color: colors.brick }}> ({formatAmount(currentMontant - originalMontant)})</Text>
                  )}
                </Text>
              </View>
            )}

            {/* Zone 3: Motif de modification */}
            <View style={[styles.section, { backgroundColor: colors.background, borderColor: colors.line, marginTop: spacing.lg }]}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: spacing.md }]}>
                Motif de la modification
              </Text>

              <TextField
                label={motifRequired ? 'Pourquoi modifiez-vous cette transaction ? (obligatoire)' : 'Pourquoi modifiez-vous cette transaction ? (optionnel)'}
                placeholder="Expliquez la raison de cette modification..."
                value={motif}
                onChangeText={setMotif}
                multiline
                numberOfLines={3}
                error={motifError}
                helperText={motifRequired ? 'Conservé dans l\'historique' : 'Optionnel si seule la note change'}
              />
            </View>

            <View style={[styles.buttonContainer, { marginTop: spacing.xl }]}>
              <View style={styles.buttonRow}>
                <Button
                  variant="outline"
                  label="Annuler"
                  onPress={handleClose}
                  disabled={isLoading}
                  style={{ flex: 1 }}
                />
                <Button
                  variant="primary"
                  label="Enregistrer"
                  onPress={handleSave}
                  disabled={!hasChanges || !isValid || isLoading}
                  iconRight={isLoading ? <ActivityIndicator size="small" color={colors.surface} /> : undefined}
                  style={{ flex: 1 }}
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
    maxHeight: '85%',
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
    paddingBottom: 50,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 12,
    marginBottom: 30,
  },
  section: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
    
  },
  infoValue: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  helpBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 8,
    padding: 12,
  },
  previewBanner: {
    borderRadius: 8,
    padding: 12,
  },
  buttonContainer: {
    gap: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 50,
  },
});
