import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Modal,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Button } from './ui/Button';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Phone,
  ShieldCheck,
  UserRound,
  Wallet,
  X,
} from 'lucide-react-native';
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
  onConfirm: () => void | Promise<void>;
}

const SEUIL_CONFIRMATION_SIMPLE = 2000;

export function ConsentModal({
  visible,
  data,
  onClose,
  onConfirm,
}: ConsentModalProps) {
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const montantNum = parseInt(data.montant, 10);
  const useSimpleConfirmation = montantNum < SEUIL_CONFIRMATION_SIMPLE;
  const operationLabel = data.typeOperation === 'depot' ? 'Dépôt' : 'Retrait';
  const operationColor = data.typeOperation === 'depot' ? colors.forestDeep : colors.brick;
  const operationBackground = data.typeOperation === 'depot' ? colors.mint : colors.brickSoft;
  const fullName = `${data.prenoms} ${data.nom}`.trim() || 'Client';
  const formattedAmount = Number.isFinite(montantNum)
    ? new Intl.NumberFormat('fr-FR').format(montantNum)
    : data.montant;

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Erreur confirmation:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer la confirmation"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          disabled={isSubmitting}
        />
        <View
          style={[
            styles.modalContent,
            {
              backgroundColor: colors.surface,
              paddingBottom: Math.max(insets.bottom, spacing.lg),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.line }]} />

          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[typography.h1, styles.title, { color: colors.ink }]}>
                Vérifiez l’opération
              </Text>
              <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 4 }]}>
                Confirmez les informations avec le client.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              onPress={onClose}
              disabled={isSubmitting}
              style={[styles.closeButton, { backgroundColor: colors.background }]}
            >
              <X size={20} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollContent}
            contentContainerStyle={styles.scrollContentContainer}
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.amountCard, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <View style={styles.amountTopRow}>
                <View style={[styles.operationBadge, { backgroundColor: operationBackground }]}>
                  {data.typeOperation === 'depot' ? (
                    <ArrowDownLeft size={16} color={operationColor} />
                  ) : (
                    <ArrowUpRight size={16} color={operationColor} />
                  )}
                  <Text style={[typography.caption, styles.operationLabel, { color: operationColor }]}>
                    {operationLabel}
                  </Text>
                </View>
                <View style={[styles.verifiedBadge, { backgroundColor: colors.mint }]}>
                  <ShieldCheck size={14} color={colors.forestDeep} />
                  <Text style={[typography.micro, { color: colors.forestDeep, fontWeight: '600' }]}>
                    À vérifier
                  </Text>
                </View>
              </View>

              <Text style={[typography.display, styles.amount, { color: colors.ink }]}>
                {formattedAmount}
                <Text style={[typography.body, { color: colors.inkSoft, fontWeight: '500' }]}> FCFA</Text>
              </Text>
            </View>

            <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              <View style={styles.clientRow}>
                <View style={[styles.avatar, { backgroundColor: colors.mint }]}>
                  <UserRound size={20} color={colors.forestDeep} />
                </View>
                <View style={styles.clientText}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>Client</Text>
                  <Text style={[typography.body, styles.clientName, { color: colors.ink }]} numberOfLines={1}>
                    {fullName}
                  </Text>
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: colors.line }]} />

              <View style={styles.detailRow}>
                <View style={styles.detailLabel}>
                  <Phone size={16} color={colors.inkSoft} />
                  <Text style={[typography.caption, { color: colors.inkSoft, marginLeft: spacing.sm }]}>
                    Téléphone
                  </Text>
                </View>
                <Text style={[typography.body, styles.detailValue, { color: colors.ink }]}>
                  {data.telephone}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <View style={styles.detailLabel}>
                  <Wallet size={16} color={colors.inkSoft} />
                  <Text style={[typography.caption, { color: colors.inkSoft, marginLeft: spacing.sm }]}>
                    Réseau
                  </Text>
                </View>
                <Text style={[typography.body, styles.detailValue, { color: colors.ink }]} numberOfLines={1}>
                  {data.reseau?.nom || 'Non renseigné'}
                </Text>
              </View>
            </View>

            <View style={[styles.guidance, { backgroundColor: colors.mint }]}>
              <CheckCircle2 size={18} color={colors.forestDeep} />
              <Text style={[typography.caption, styles.guidanceText, { color: colors.forestDeep }]}>
                {useSimpleConfirmation
                  ? 'Demandez au client de vérifier les informations, puis confirmez.'
                  : 'Demandez au client de vérifier les informations et de maintenir le bouton pour donner son accord.'}
              </Text>
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.line }]}>
            {useSimpleConfirmation ? (
              <Button
                variant="primary"
                label={isSubmitting ? 'Enregistrement...' : 'Confirmer l’opération'}
                onPress={handleConfirm}
                disabled={isSubmitting}
                iconLeft={isSubmitting ? undefined : <CheckCircle2 size={18} color={colors.surface} />}
                iconRight={isSubmitting ? <ActivityIndicator size="small" color={colors.surface} /> : undefined}
                style={styles.primaryButton}
              />
            ) : (
              <ClientConsentButton
                onConfirm={handleConfirm}
                disabled={isSubmitting}
                isLoading={isSubmitting}
              />
            )}
            <Button
              variant="outline"
              label="Modifier l’opération"
              onPress={onClose}
              disabled={isSubmitting}
              style={styles.secondaryButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
  },
  modalContent: {
    maxHeight: '92%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    marginBottom: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingBottom: 18,
  },
  headerText: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontWeight: '700',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexShrink: 1,
  },
  scrollContentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  amountCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
  },
  amountTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  operationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  operationLabel: {
    marginLeft: 6,
    fontWeight: '700',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
  },
  amount: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  detailsCard: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  clientRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clientText: {
    flex: 1,
  },
  clientName: {
    fontWeight: '700',
    marginTop: 3,
  },
  divider: {
    height: 1,
  },
  detailRow: {
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  detailLabel: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailValue: {
    flexShrink: 1,
    fontWeight: '600',
    textAlign: 'right',
  },
  guidance: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 16,
  },
  guidanceText: {
    flex: 1,
    lineHeight: 19,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 10,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 14,
  },
  secondaryButton: {
    minHeight: 46,
    borderRadius: 14,
  },
});
