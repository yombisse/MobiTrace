import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, TextInput, ActivityIndicator, Alert } from 'react-native';
import { useTheme } from '../../theme';
import { Button } from './Button';
import { XCircle, X } from 'lucide-react-native';

interface CancelTransactionModalProps {
  isVisible: boolean;
  onClose: () => void;
  onConfirm: (motif: string) => void;
  isLoading?: boolean;
  transactionAmount?: number;
}

export function CancelTransactionModal({
  isVisible,
  onClose,
  onConfirm,
  isLoading = false,
  transactionAmount,
}: CancelTransactionModalProps) {
  const { colors, spacing, typography } = useTheme();
  const [motif, setMotif] = useState('');

  const formatAmount = (amount: number | string | null | undefined) => {
    if (amount === null || amount === undefined) return '0';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '0';
    return Math.abs(numAmount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const handleConfirm = () => {
    if (!motif.trim()) {
      Alert.alert('Erreur', 'Le motif de l\'annulation est requis');
      return;
    }
    onConfirm(motif.trim());
    setMotif('');
  };

  const handleClose = () => {
    setMotif('');
    onClose();
  };

  return (
    <Modal
      visible={isVisible}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: colors.surface }]}>
          <View style={[styles.header, { borderBottomColor: colors.line }]}>
            <Text style={[typography.h2, { color: colors.ink }]}>
              Annuler la transaction
            </Text>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <X size={24} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.content}>
            {transactionAmount && (
              <View style={[styles.amountContainer, { backgroundColor: colors.background, borderColor: colors.line }]}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Montant à annuler</Text>
                <Text style={[typography.h1, { color: colors.brick, fontWeight: '700', marginTop: spacing.xs }]}>
                  {formatAmount(transactionAmount)} FCFA
                </Text>
              </View>
            )}

            <View style={{ marginTop: spacing.lg }}>
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                Motif de l'annulation <Text style={{ color: colors.brick }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.line,
                    color: colors.ink,
                  },
                ]}
                placeholder="Veuillez saisir le motif de l'annulation..."
                placeholderTextColor={colors.inkFaint}
                value={motif}
                onChangeText={setMotif}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </View>

          <View style={[styles.footer, { borderTopColor: colors.line }]}>
            <Button
              variant="outline"
              label="Annuler"
              onPress={handleClose}
              disabled={isLoading}
            />
            <View style={{ marginTop: spacing.sm }}>
              <Button
                variant="destructive"
                label="Confirmer l'annulation"
                onPress={handleConfirm}
                disabled={!motif.trim() || isLoading}
                iconRight={isLoading ? <ActivityIndicator size="small" color={colors.brick} /> : undefined}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
  },
  amountContainer: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 100,
    fontSize: 16,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
  },
});
