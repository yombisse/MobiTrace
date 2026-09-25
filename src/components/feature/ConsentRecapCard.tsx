import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { useTheme } from '../../theme';
import { Lock } from 'lucide-react-native';

interface ConsentRecapCardProps {
  typeOperation: 'depot' | 'retrait';
  reseauCode: string;
  reseauNom: string;
  montant: string;
  telephone: string;
  reseau: string;
  clientName?: string;
}

export function ConsentRecapCard({
  typeOperation,
  reseauCode,
  reseauNom,
  montant,
  telephone,
  reseau,
  clientName,
}: ConsentRecapCardProps) {
  const { colors, spacing, typography } = useTheme();
  
  const getNetworkColor = (code: string) => {
    switch (code) {
      case 'OM':
        return '#FF6600';
      case 'MM':
        return '#00A651';
      case 'CM':
        return '#FFCC00';
      case 'WA':
        return '#00BFFF';
      default:
        return colors.forest;
    }
  };
  
  const networkColor = getNetworkColor(reseauCode);
  
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {/* Ligne du haut */}
      <View style={styles.headerRow}>
        <View style={styles.leftSection}>
          <View style={[styles.networkBadge, { backgroundColor: networkColor }]}>
            <Text style={[styles.networkCode, { color: '#FFFFFF' }]}>{reseauCode}</Text>
          </View>
          <View style={styles.titleSection}>
            <Text style={[styles.typeText, { color: colors.inkSoft }]}>
              {typeOperation === 'depot' ? 'Dépôt' : 'Retrait'} {reseauNom}
            </Text>
            <Text style={[styles.amountText, { color: colors.ink, fontWeight: '700' }]}>
              {montant} FCFA
            </Text>
          </View>
        </View>
        <View style={[styles.lockBadge, { backgroundColor: colors.mint }]}>
          <Lock size={14} color={colors.forestDeep} />
          <Text style={[styles.lockText, { color: colors.forestDeep }]}>Figé</Text>
        </View>
      </View>
      
      {/* Séparateur */}
      <View style={[styles.divider, { backgroundColor: colors.line }]} />
      
      {/* Détails */}
      <View style={styles.detailsSection}>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.inkFaint }]}>Numéro client</Text>
          <Text style={[styles.detailValue, { color: colors.ink, fontWeight: '600', fontFamily: 'monospace' }]}>
            {telephone}
          </Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.inkFaint }]}>Réseau</Text>
          <Text style={[styles.detailValue, { color: colors.ink, fontWeight: '600' }]}>
            {reseau}
          </Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.inkFaint }]}>Type</Text>
          <Text style={[styles.detailValue, { color: colors.ink, fontWeight: '600' }]}>
            {typeOperation === 'depot' ? 'Dépôt' : 'Retrait'}
          </Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.inkFaint }]}>Montant</Text>
          <Text style={[styles.detailValue, { color: colors.ink, fontWeight: '600' }]}>
            {montant} FCFA
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  networkBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  networkCode: {
    fontSize: 12,
    fontWeight: '700',
  },
  titleSection: {
    flex: 1,
  },
  typeText: {
    fontSize: 13,
  },
  amountText: {
    fontSize: 16,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  lockText: {
    fontSize: 11,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  detailsSection: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 13,
  },
  detailValue: {
    fontSize: 14,
  },
});