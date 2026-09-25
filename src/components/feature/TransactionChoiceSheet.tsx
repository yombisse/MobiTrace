import React, { useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import BottomSheet from '@gorhom/bottom-sheet';
import { useTheme } from '../../theme';
import { Button } from '../ui/Button';
import { Camera, FileText, XCircle } from 'lucide-react-native';

interface TransactionChoiceSheetProps {
  isVisible: boolean;
  onClose: () => void;
  onScanCNIB: () => void;
  onManualEntry: () => void;
}

export function TransactionChoiceSheet({
  isVisible,
  onClose,
  onScanCNIB,
  onManualEntry,
}: TransactionChoiceSheetProps) {
  const { colors, spacing, typography } = useTheme();
  const bottomSheetRef = useRef<BottomSheet>(null);

  const handleSheetChanges = useCallback((index: number) => {
    if (index === -1) {
      onClose();
    }
  }, [onClose]);

  const handleClose = () => {
    bottomSheetRef.current?.close();
  };

  const handleScanCNIB = () => {
    handleClose();
    onScanCNIB();
  };

  const handleManualEntry = () => {
    handleClose();
    onManualEntry();
  };

  React.useEffect(() => {
    if (isVisible) {
      bottomSheetRef.current?.expand();
    } else {
      bottomSheetRef.current?.close();
    }
  }, [isVisible]);

  if (!isVisible) {
    return null;
  }

  return (
    <BottomSheet
      ref={bottomSheetRef}
      snapPoints={['50%']}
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
            Mode de saisie
          </Text>
          <Pressable onPress={handleClose} style={styles.closeButton}>
            <XCircle size={24} color={colors.inkSoft} />
          </Pressable>
        </View>

        <View style={styles.choicesContainer}>
          <View style={styles.choiceCard}>
            <View style={[styles.choiceIcon, { backgroundColor: colors.mint }]}>
              <Camera size={24} color={colors.forestDeep} />
            </View>
            <View style={styles.choiceContent}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '600' }]}>
                Scanner la CNIB
              </Text>
              <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 4 }]}>
                Extraction automatique via caméra et OCR
              </Text>
            </View>
          </View>

          <Button
            label="Scanner la CNIB"
            onPress={handleScanCNIB}
            variant="primary"
            style={{ marginTop: spacing.md }}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.choicesContainer}>
          <View style={styles.choiceCard}>
            <View style={[styles.choiceIcon, { backgroundColor: colors.brickSoft }]}>
              <FileText size={24} color={colors.brick} />
            </View>
            <View style={styles.choiceContent}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '600' }]}>
                Saisie manuelle
              </Text>
              <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 4 }]}>
                Saisir les informations manuellement
              </Text>
            </View>
          </View>

          <Button
            label="Saisie manuelle"
            onPress={handleManualEntry}
            variant="outline"
            style={{ marginTop: spacing.md }}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  closeButton: {
    padding: 4,
  },
  choicesContainer: {
    marginBottom: 24,
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  choiceIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  choiceContent: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 16,
  },
});
