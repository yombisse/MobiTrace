import React, { useRef } from 'react';
import { View, Text, ScrollView } from 'react-native';
import BottomSheet, { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useTheme } from '../../theme';
import { Button } from '../ui';
import { ClientConsentButton } from './ClientConsentButton';
import { Clock, CheckCircle } from 'lucide-react-native';

interface TransactionSummarySheetProps {
  visible: boolean;
  onClose: () => void;
  typeOperation: 'depot' | 'retrait';
  montant: string;
  telephone: string;
  clientName: string;
  reseauName: string;
  onConfirm: () => void;
  isConfirming: boolean;
  error?: string | null;
}

export function TransactionSummarySheet({
  visible,
  onClose,
  typeOperation,
  montant,
  telephone,
  clientName,
  reseauName,
  onConfirm,
  isConfirming,
  error,
}: TransactionSummarySheetProps) {
  const { colors, spacing, radius, typography } = useTheme();
  const bottomSheetRef = useRef<BottomSheetModal>(null);

  React.useEffect(() => {
    console.log('TransactionSummarySheet visible changed:', visible);
    if (visible) {
      console.log('Expanding TransactionSummarySheet');
      setTimeout(() => {
        bottomSheetRef.current?.present();
      }, 100);
    } else {
      console.log('Closing TransactionSummarySheet');
      bottomSheetRef.current?.dismiss();
    }
  }, [visible]);

  const handleSheetChanges = (index: number) => {
    console.log('BottomSheet changed:', index);
    if (index === -1) {
      onClose();
    }
  };

  return (
    <BottomSheetModal
      ref={bottomSheetRef}
      snapPoints={['70%']}
      enablePanDownToClose={!isConfirming}
      onChange={handleSheetChanges}
      backgroundStyle={{
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.lg,
        borderTopRightRadius: radius.lg,
      }}
      handleIndicatorStyle={{
        backgroundColor: colors.border,
      }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: spacing.xl,
          paddingVertical: spacing.lg,
        }}
      >
        <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.mint, justifyContent: 'center', alignItems: 'center' }}>
            <Clock size={32} color={colors.forestDeep} />
          </View>
        </View>

        <Text
          style={[
            typography.h2,
            { color: colors.ink, fontWeight: '700', textAlign: 'center', marginBottom: spacing.sm },
          ]}
        >
          Récapitulatif de la transaction
        </Text>

        <Text
          style={[
            typography.body,
            { color: colors.inkSoft, textAlign: 'center', marginBottom: spacing.xl },
          ]}
        >
          Vérifiez les informations avant de confirmer
        </Text>

        <View style={[{ backgroundColor: colors.background, borderRadius: 16, padding: spacing.lg, marginBottom: spacing.xl }]}>
          <View style={{ marginBottom: spacing.md }}>
            <Text style={[typography.caption, { color: colors.inkFaint, marginBottom: spacing.xs }]}>
              Type d'opération
            </Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              {typeOperation === 'depot' ? 'Dépôt' : 'Retrait'}
            </Text>
          </View>

          <View style={{ marginBottom: spacing.md }}>
            <Text style={[typography.caption, { color: colors.inkFaint, marginBottom: spacing.xs }]}>
              Montant
            </Text>
            <Text style={[typography.h2, { color: colors.forestDeep, fontWeight: '700' }]}>
              {montant}
            </Text>
          </View>

          <View style={{ marginBottom: spacing.md }}>
            <Text style={[typography.caption, { color: colors.inkFaint, marginBottom: spacing.xs }]}>
              Client
            </Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              {clientName}
            </Text>
            <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 2 }]}>
              {telephone}
            </Text>
          </View>

          <View>
            <Text style={[typography.caption, { color: colors.inkFaint, marginBottom: spacing.xs }]}>
              Réseau
            </Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              {reseauName}
            </Text>
          </View>
        </View>

        {error && (
          <View style={[{ backgroundColor: colors.brickSoft, borderRadius: 12, padding: spacing.md, marginBottom: spacing.lg }]}>
            <Text style={[typography.body, { color: colors.brick }]}>{error}</Text>
          </View>
        )}

        <ClientConsentButton
          onConfirm={onConfirm}
          disabled={isConfirming}
          isLoading={isConfirming}
        />
      </ScrollView>
    </BottomSheetModal>
  );
}
