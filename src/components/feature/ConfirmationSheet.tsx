import React, { useRef } from 'react';
import { View, Text } from 'react-native';
import BottomSheet from '@gorhom/bottom-sheet';
import { useTheme } from '../../theme';
import { Button } from '../ui';
import { CheckCircle } from 'lucide-react-native';

interface ConfirmationSheetProps {
  visible: boolean;
  onClose: () => void;
  amount: string;
  clientName: string;
  onViewDetail: () => void;
  onNewTransaction: () => void;
}

export function ConfirmationSheet({
  visible,
  onClose,
  amount,
  clientName,
  onViewDetail,
  onNewTransaction,
}: ConfirmationSheetProps) {
  const { colors, spacing, radius, typography } = useTheme();
  const bottomSheetRef = useRef<BottomSheet>(null);

  React.useEffect(() => {
    if (visible) {
      console.log('Opening confirmation sheet');
      bottomSheetRef.current?.expand();
    } else {
      console.log('Closing confirmation sheet');
      bottomSheetRef.current?.close();
    }
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <BottomSheet
      ref={bottomSheetRef}
      snapPoints={['50%']}
      enablePanDownToClose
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
      <View
        style={{
          flex: 1,
          paddingHorizontal: spacing.xl,
          paddingVertical: spacing.lg,
          alignItems: 'center',
        }}
      >
        <View style={{ marginBottom: spacing.lg }}>
          <CheckCircle size={64} color={colors.success} />
        </View>

        <Text
          style={[
            typography.display,
            { color: colors.textPrimary, marginBottom: spacing.sm },
          ]}
        >
          {amount}
        </Text>

        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, marginBottom: spacing.xl },
          ]}
        >
          Transaction enregistrée pour {clientName}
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
      </View>
    </BottomSheet>
  );
}
