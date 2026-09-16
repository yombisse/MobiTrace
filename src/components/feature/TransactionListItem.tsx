import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { useTheme } from '../../theme';
import { Transaction } from '../../api/types';
import dayjs from 'dayjs';

interface TransactionListItemProps {
  transaction: Transaction;
  onPress?: () => void;
  showBalance?: boolean;
}

export function TransactionListItem({ transaction, onPress, showBalance = false }: TransactionListItemProps) {
  const theme = useTheme();
  const { colors, spacing, radius, typography } = theme;

  const isDeposit = transaction.type_operation === 'depot';

  const iconColors = isDeposit
    ? { bg: colors.mint, icon: colors.forestDeep, arrow: colors.forestDeep }
    : { bg: colors.brickSoft, icon: colors.brick, arrow: colors.brick };

  const amountColor = isDeposit ? colors.forestDeep : colors.brick;
  const amountPrefix = isDeposit ? '+' : '-';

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

  const formatAmount = (amount: number) => {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const clientName = `${transaction.client?.prenoms ?? ''} ${transaction.client?.nom ?? ''}`.trim();
  const displayName = clientName || transaction.client?.telephone || 'Client inconnu';
  const operationLabel = isDeposit ? 'Dépôt' : 'Retrait';
  const time = dayjs(transaction.created_at).format('HH:mm');
  const networkName = transaction.reseau?.nom || 'Réseau inconnu';

  return (
    <View style={styles.container}>
      <View style={[styles.iconContainer, { backgroundColor: iconColors.bg }]}>
        {isDeposit ? (
          <Text style={{ fontSize: 18, color: iconColors.arrow, fontWeight: '700' }}>↑</Text>
        ) : (
          <Text style={{ fontSize: 18, color: iconColors.arrow, fontWeight: '700' }}>↓</Text>
        )}
      </View>
      <View style={styles.infoContainer}>
        <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
          {displayName}
        </Text>
        <Text style={[typography.caption, { color: colors.inkSoft }]}>
          {operationLabel} · {time} · {networkName}
        </Text>
      </View>
      <View style={styles.rightContainer}>
        <Text style={[typography.body, { color: amountColor, fontWeight: '600' }]}>
          {amountPrefix}{formatAmount(transaction.montant)} FCFA
        </Text>
        {showBalance && transaction.solde_apres_operation !== null && transaction.solde_apres_operation !== undefined && (
          <Text style={[typography.micro, { color: colors.inkSoft, marginTop: 2 }]}>
            Solde: {formatAmount(transaction.solde_apres_operation)} FCFA
          </Text>
        )}
        <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
          <Text style={[typography.caption, { color: statusStyle.text, fontWeight: '600' }]}>
            {statusStyle.label}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoContainer: {
    flex: 1,
  },
  rightContainer: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 4,
  },
});