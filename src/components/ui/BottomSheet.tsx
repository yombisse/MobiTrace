import React, { useRef, useCallback, useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator } from 'react-native';
import BottomSheet from '@gorhom/bottom-sheet';
import { useTheme } from '../../theme';
import { Button } from './Button';
import { XCircle } from 'lucide-react-native';

interface CancelTransactionBottomSheetProps {
  isVisible: boolean;
  onClose: () => void;
  onConfirm: (motif: string) => void;
  isLoading?: boolean;
  transactionAmount?: number;
}

export function CancelTransactionBottomSheet({
  isVisible,
  onClose,
  onConfirm,
  isLoading = false,
  transactionAmount,
}: CancelTransactionBottomSheetProps) {
  const { colors, spacing, typography } = useTheme();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const [motif, setMotif] = useState('');

  const formatAmount = (amount: number | string | null | undefined) => {
    if (amount === null || amount === undefined) return '0';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '0';
    return Math.abs(numAmount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const handleSheetChanges = useCallback((index: number) => {
    if (index === -1) {
      onClose();
      setMotif('');
    }
  }, [onClose]);

  const handleConfirm = () => {
    if (motif.trim()) {
      onConfirm(motif.trim());
    }
  };

  const handleClose = () => {
    bottomSheetRef.current?.close();
    setMotif('');
  };

  React.useEffect(() => {
    console.log('BottomSheet isVisible changed:', isVisible);
    if (isVisible) {
      console.log('Expanding bottom sheet');
      bottomSheetRef.current?.expand();
    } else {
      console.log('Closing bottom sheet');
      bottomSheetRef.current?.close();
    }
  }, [isVisible]);

  if (!isVisible) {
    return null;
  }

  return (
    <BottomSheet
      ref={bottomSheetRef}
      snapPoints={['60%']}
      onChange={handleSheetChanges}
      enablePanDownToClose
      onClose={onClose}
      backgroundStyle={{ backgroundColor: colors.surface }}
      handleStyle={{ backgroundColor: colors.line }}
      handleIndicatorStyle={{ backgroundColor: colors.inkFaint }}
    >
      <View style={[styles.container, { paddingHorizontal: spacing.xl }]}>
        <View style={styles.header}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
            Annuler la transaction
          </Text>
          <Pressable onPress={handleClose} style={styles.closeButton}>
            <XCircle size={24} color={colors.inkSoft} />
          </Pressable>
        </View>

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
              variant="destructive"
              label="Confirmer"
              onPress={handleConfirm}
              disabled={!motif.trim() || isLoading}
              iconRight={isLoading ? <ActivityIndicator size="small" color={colors.brick} /> : undefined}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  closeButton: {
    padding: 4,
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
  buttonContainer: {
    gap: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
});
