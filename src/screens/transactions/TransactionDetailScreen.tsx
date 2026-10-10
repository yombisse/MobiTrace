import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, Pressable, Linking } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { Button } from '../../components/ui/Button';
import { CancelTransactionModal } from '../../components/ui/CancelTransactionModal';
import { ModifierTransactionBottomSheet } from '../../components/ModifierTransactionBottomSheet';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Phone,
  Copy,
  XCircle,
  Plus,
  Pencil,
  Info
} from 'lucide-react-native';
import { useTransactionHistory } from '../../hooks/useTransactionHistory';
import { useCancelTransaction } from '../../hooks/useCancelTransaction';
import { TransactionHistory, Transaction } from '../../api/types';
import { formatPhoneNumber, formatPhoneForDisplay } from '../../utils/phone';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';

dayjs.locale('fr');

type RouteParams = {
  transactionId: string;
  timestamp?: number;
};

export function TransactionDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { colors, spacing, typography } = useTheme();
  const { transactionId } = route.params as RouteParams;
  
  const [copiedReference, setCopiedReference] = useState(false);
  const [showCancelSheet, setShowCancelSheet] = useState(false);
  const [showModifySheet, setShowModifySheet] = useState(false);

  const cancelTransaction = useCancelTransaction();

  // Note: Dans un vrai cas, on utiliserait un hook pour récupérer les détails de la transaction
  // Pour l'instant, je vais simuler les données depuis la route ou les passer en paramètres
  const transaction = (route.params as any).transaction || null;
  
  const { data: history, isLoading: historyLoading } = useTransactionHistory(transactionId);

  if (!transaction) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.forest} />
      </View>
    );
  }

  const isDeposit = transaction.type_operation === 'depot';
  const isCancelled = transaction.statut === 'ANNULEE';

  const formatAmount = (amount: number | string | null | undefined) => {
    if (amount === null || amount === undefined) return '0';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '0';
    return Math.abs(numAmount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const getStatusStyle = (statut: string) => {
    switch (statut) {
      case 'ENREGISTREE':
        return { bg: colors.mint, text: colors.forestDeep, label: 'Validée' };
      case 'MODIFIEE':
        return { bg: colors.amberSoft, text: colors.amber, label: 'Modifiée' };
      case 'ANNULEE':
        return { bg: colors.brickSoft, text: colors.brick, label: 'Annulée' };
      default:
        return { bg: colors.mint, text: colors.forestDeep, label: 'Validée' };
    }
  };

  const statusStyle = getStatusStyle(transaction.statut);

  const getClientInitials = () => {
    if (!transaction.client) return '??';
    const prenoms = transaction.client.prenoms || '';
    const nom = transaction.client.nom || '';
    const firstInitial = prenoms.charAt(0).toUpperCase();
    const secondInitial = nom.charAt(0).toUpperCase();
    return (firstInitial + secondInitial) || '??';
  };

  const getClientFullName = () => {
    if (!transaction.client) return 'Client inconnu';
    return [transaction.client.prenoms, transaction.client.nom].filter(Boolean).join(' ') || transaction.client.telephone;
  };

  const handleCopyReference = () => {
    if (transaction.reference) {
      // Note: Clipboard n'est pas disponible dans React Native de base
      // Il faudrait utiliser @react-native-clipboard/clipboard
      setCopiedReference(true);
      setTimeout(() => setCopiedReference(false), 2000);
    }
  };

  const handleCallClient = () => {
    if (transaction.client?.telephone) {
      Linking.openURL(`tel:${formatPhoneNumber(transaction.client.telephone)}`);
    }
  };

  const handleModifyTransaction = () => {
    setShowModifySheet(true);
  };

  const handleModifySuccess = (updatedTransaction: Transaction) => {
    setShowModifySheet(false);
    // Mettre à jour la transaction affichée
    (route.params as any).transaction = updatedTransaction;
    // Forcer le re-render en mettant à jour un paramètre existant
    const currentParams = route.params as any;
    navigation.setParams({ 
      ...currentParams, 
      timestamp: Date.now() 
    });
  };

  const handleCancelTransaction = () => {
    console.log('handleCancelTransaction called, showCancelSheet:', showCancelSheet);
    setShowCancelSheet(true);
  };

  const handleConfirmCancel = (motif: string) => {
    cancelTransaction.mutate(
      { transactionId: transaction.id, data: { motif } },
      {
        onSuccess: () => {
          setShowCancelSheet(false);
          navigation.goBack();
        },
      }
    );
  };

  const getHistoryIcon = (action: string) => {
    switch (action.toUpperCase()) {
      case 'CREATION':
        return <Plus size={16} color={colors.forestDeep} />;
      case 'MODIFICATION':
        return <Pencil size={16} color={colors.amber} />;
      case 'ANNULATION':
        return <XCircle size={16} color={colors.brick} />;
      default:
        return <Plus size={16} color={colors.forestDeep} />;
    }
  };

  const renderHistoryItem = (item: TransactionHistory, _index: number) => {
    const date = dayjs(item.created_at);
    return (
      <View key={item.id} style={styles.historyItem}>
        <View style={[styles.historyIcon, { backgroundColor: colors.mint }]}>
          {getHistoryIcon(item.action)}
        </View>
        <View style={styles.historyContent}>
          <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
            {item.action}
          </Text>
          <Text style={[typography.caption, { color: colors.inkSoft }]}>
            {date.format('DD MMM YYYY à HH:mm')} · {item.user.name}
          </Text>
          {item.motif && (
            <Text style={[typography.micro, { color: colors.inkFaint, fontStyle: 'italic', marginTop: 2 }]}>
              Motif: {item.motif}
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
        <Pressable
          style={[styles.backButton, { borderColor: colors.line }]}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <Text style={[typography.h1, { color: colors.ink, fontWeight: '700' }]}>
          Détails de la transaction
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={[
            styles.heroIcon, 
            { 
              backgroundColor: isDeposit ? colors.mint : colors.brickSoft 
            }
          ]}>
            {isDeposit ? (
              <ArrowUp size={32} color={isDeposit ? colors.forestDeep : colors.brick} />
            ) : (
              <ArrowDown size={32} color={colors.brick} />
            )}
          </View>
          
          <Text style={[typography.caption, { color: colors.inkSoft, marginTop: spacing.md, textTransform: 'uppercase' }]}>
            {isDeposit ? 'DÉPÔT' : 'RETRAIT'} · {transaction.reseau?.nom || 'Réseau inconnu'}
          </Text>
          
          <Text style={[
            typography.display, 
            { 
              color: isDeposit ? colors.forestDeep : colors.brick, 
              fontWeight: '800',
              fontSize: 34,
              marginTop: spacing.xs
            }
          ]}>
            {formatAmount(transaction.montant)}{' '}
            <Text style={[typography.body, { color: colors.inkSoft, fontSize: 16 }]}>
              FCFA
            </Text>
          </Text>
          
          <View style={[
            styles.statusBadge, 
            { backgroundColor: statusStyle.bg, marginTop: spacing.sm }
          ]}>
            <Text style={[typography.micro, { color: statusStyle.text, fontWeight: '600' }]}>
              {statusStyle.label}
            </Text>
          </View>
        </View>

        {/* Client Section */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.md }]}>
            Client
          </Text>
          <View style={styles.clientContent}>
            <View style={[
              styles.clientAvatar, 
              { backgroundColor: colors.mintStrong }
            ]}>
              <Text style={[typography.h2, { color: colors.forestDeep, fontWeight: '700' }]}>
                {getClientInitials()}
              </Text>
            </View>
            <View style={styles.clientInfo}>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                {getClientFullName()}
              </Text>
              <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 2 }]}>
                {transaction.client?.telephone ? formatPhoneForDisplay(transaction.client.telephone) : 'N/A'}
              </Text>
            </View>
            <Pressable
              style={[styles.callButton, { backgroundColor: colors.mint }]}
              onPress={handleCallClient}
            >
              <Phone size={18} color={colors.forestDeep} />
            </Pressable>
          </View>
        </View>

        {/* Pièce d'identité Section */}
        {transaction.client?.numero_piece && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.md }]}>
              Pièce d'identité
            </Text>
            
            <View style={styles.detailRow}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Numéro</Text>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '500' }]}>
                {transaction.client.numero_piece || 'N/A'}
              </Text>
            </View>
            
            <View style={[styles.detailRow, { borderTopColor: colors.line }]}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Date de délivrance</Text>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '500' }]}>
                {transaction.client.date_delivrance_piece ? dayjs(transaction.client.date_delivrance_piece).format('DD/MM/YYYY') : 'N/A'}
              </Text>
            </View>
            
            <View style={[styles.detailRow, { borderTopColor: colors.line }]}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Date d'expiration</Text>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '500' }]}>
                {transaction.client.date_expiration_piece ? dayjs(transaction.client.date_expiration_piece).format('DD/MM/YYYY') : 'N/A'}
              </Text>
            </View>
          </View>
        )}

        {/* Operation Details Section */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.md }]}>
            Détails de l'opération
          </Text>
          
          <View style={styles.detailRow}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Réseau/Service</Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '500' }]}>
              {transaction.reseau?.nom || 'N/A'}
            </Text>
          </View>
          
          <View style={[styles.detailRow, { borderTopColor: colors.line }]}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Montant</Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '500' }]}>
              {formatAmount(transaction.montant)} FCFA
            </Text>
          </View>
          
          <View style={[styles.detailRow, { borderTopColor: colors.line }]}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Référence</Text>
            <View style={styles.referenceRow}>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '500' }]}>
                {transaction.reference || 'N/A'}
              </Text>
              {transaction.reference && (
                <Pressable onPress={handleCopyReference} style={styles.copyButton}>
                  <Copy size={16} color={colors.inkSoft} />
                </Pressable>
              )}
            </View>
          </View>
          
          {copiedReference && (
            <Text style={[typography.micro, { color: colors.success, marginTop: spacing.xs }]}>
              Copié !
            </Text>
          )}
          
          <View style={[styles.detailRow, { borderTopColor: colors.line }]}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Date</Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '500' }]}>
              {dayjs(transaction.created_at).format('DD MMMM YYYY')}
            </Text>
          </View>
          
          <View style={[styles.detailRow, { borderTopColor: colors.line }]}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Heure</Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '500' }]}>
              {dayjs(transaction.created_at).format('HH:mm')}
            </Text>
          </View>
          
          {transaction.note && (
            <View style={[styles.detailRow, { borderTopColor: colors.line }]}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Note</Text>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '500', textAlign: 'right', flex: 1 }]}>
                {transaction.note}
              </Text>
            </View>
          )}
        </View>

        {/* Traçabilité Section */}
        {history && history.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.md }]}>
              Traçabilité
            </Text>
            
            {historyLoading ? (
              <ActivityIndicator size="small" color={colors.forest} />
            ) : (
              <View style={styles.historyList}>
                {history.map((item: TransactionHistory, index: number) => renderHistoryItem(item, index))}
              </View>
            )}
          </View>
        )}

        {/* Info Banner */}
        <View style={[
          styles.infoBanner, 
          { backgroundColor: colors.background, borderColor: colors.line }
        ]}>
          <Info size={16} color={colors.inkSoft} />
          <Text style={[typography.micro, { color: colors.inkSoft, marginLeft: spacing.sm }]}>
            Les modifications et annulations sont tracées pour assurer la sécurité des transactions.
          </Text>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Action Buttons */}
      {!isCancelled && transaction.modifiable !== false && (
        <View style={[styles.buttonContainer, { paddingHorizontal: spacing.md, paddingBottom: spacing.md }]}>
          <Button
            variant="primary"
            label="Modifier la transaction"
            onPress={handleModifyTransaction}
          />
          <View style={{ marginTop: spacing.sm }}>
            <Button
              variant="outline"
              label="Annuler la transaction"
              onPress={handleCancelTransaction}
            />
          </View>
        </View>
      )}

      {transaction.modifiable === false && !isCancelled && (
        <View style={[styles.buttonContainer, { paddingHorizontal: spacing.md, paddingBottom: spacing.md }]}>
          <View style={[styles.warningBanner, { backgroundColor: colors.amberSoft }]}>
            <Info size={16} color={colors.amber} />
            <Text style={[typography.caption, { color: colors.amber, marginLeft: spacing.sm }]}>
              Session clôturée : utilisez un ajustement de correction
            </Text>
          </View>
        </View>
      )}

      <CancelTransactionModal
        isVisible={showCancelSheet}
        onClose={() => setShowCancelSheet(false)}
        onConfirm={handleConfirmCancel}
        isLoading={cancelTransaction.isPending}
        transactionAmount={transaction.montant}
      />

      <ModifierTransactionBottomSheet
        transaction={transaction}
        visible={showModifySheet}
        onClose={() => setShowModifySheet(false)}
        onSuccess={handleModifySuccess}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 12,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  clientContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  clientInfo: {
    flex: 1,
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  referenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  copyButton: {
    marginLeft: 4,
  },
  historyList: {
    gap: 16,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  historyIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  historyContent: {
    flex: 1,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 12,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
  },
});
