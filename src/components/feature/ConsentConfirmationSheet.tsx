import React, { useRef } from 'react';
import { View, Text, ScrollView } from 'react-native';
import BottomSheet from '@gorhom/bottom-sheet';
import { useTheme } from '../../theme';
import { Button } from '../ui';
import { ClientConsentButton } from './ClientConsentButton';
import { CheckCircle, Clock } from 'lucide-react-native';

interface ConsentConfirmationSheetProps {
  visible: boolean;
  onClose: () => void;
  amount: string;
  clientName: string;
  reseauName: string;
  typeOperation: string;
  consentConfirmed: boolean;
  onConfirmConsent: () => void;
  isConfirming: boolean;
  onViewDetail: () => void;
  onNewTransaction: () => void;
}

export function ConsentConfirmationSheet({
  visible,
  onClose,
  amount,
  clientName,
  reseauName,
  typeOperation,
  consentConfirmed,
  onConfirmConsent,
  isConfirming,
  onViewDetail,
  onNewTransaction,
}: ConsentConfirmationSheetProps) {
  const { colors, spacing, radius, typography } = useTheme();
  const bottomSheetRef = useRef<BottomSheet>(null);

  React.useEffect(() => {
    if (visible) {
      bottomSheetRef.current?.expand();
    } else {
      bottomSheetRef.current?.close();
    }
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <BottomSheet
      ref={bottomSheetRef}
      snapPoints={['70%']}
      enablePanDownToClose={!consentConfirmed}
      onClose={onClose}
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
        {!consentConfirmed ? (
          <>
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
              Confirmation requise
            </Text>

            <Text
              style={[
                typography.body,
                { color: colors.inkSoft, textAlign: 'center', marginBottom: spacing.xl },
              ]}
            >
              Le client doit confirmer cette transaction avant validation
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
                  {amount}
                </Text>
              </View>

              <View style={{ marginBottom: spacing.md }}>
                <Text style={[typography.caption, { color: colors.inkFaint, marginBottom: spacing.xs }]}>
                  Client
                </Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {clientName}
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

            <ClientConsentButton
              onConfirm={onConfirmConsent}
              disabled={isConfirming}
              isLoading={isConfirming}
            />
          </>
        ) : (
          <>
            <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.mint, justifyContent: 'center', alignItems: 'center' }}>
                <CheckCircle size={32} color={colors.forestDeep} />
              </View>
            </View>

            <Text
              style={[
                typography.h2,
                { color: colors.ink, fontWeight: '700', textAlign: 'center', marginBottom: spacing.sm },
              ]}
            >
              Consentement confirmé
            </Text>

            <Text
              style={[
                typography.body,
                { color: colors.inkSoft, textAlign: 'center', marginBottom: spacing.xl },
              ]}
            >
              {amount} enregistrée pour {clientName}
            </Text>

            <View style={{ width: '100%', gap: spacing.sm }}>
              <Button
                variant="primary"
                label="Voir le détail"
                onPress={onViewDetail}
              />
              <Button
                variant="outline"
                label="Nouvelle transaction"
                onPress={onNewTransaction}
              />
            </View>
          </>
        )}
      </ScrollView>
    </BottomSheet>
  );
}
