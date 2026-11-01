import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Text, Pressable, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { SegmentedToggle } from '../../components/ui/SegmentedToggle';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { ArrowUp, ArrowDown } from 'lucide-react-native';

type RechargeType = 'recharger_float' | 'recharger_cash';

export function RechargerCaisseScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors, spacing, typography } = useTheme();
  
  const { reseauId, reseauNom, type: initialType } = route.params as {
    reseauId: string;
    reseauNom: string;
    type?: RechargeType;
  };
  
  const [rechargeType, setRechargeType] = useState<RechargeType>(initialType || 'recharger_float');
  const [montantRecu, setMontantRecu] = useState('');
  const [montantDonne, setMontantDonne] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const isRechargerFloat = rechargeType === 'recharger_float';
  
  const getLabelRecu = () => isRechargerFloat ? 'Montant reçu en Float' : 'Montant reçu en Cash';
  const getLabelDonne = () => isRechargerFloat ? 'Montant donné en Cash' : 'Montant donné en Float';
  
  const getVariationFloat = () => {
    const montant = parseInt(montantRecu.replace(/\D/g, ''), 10) || 0;
    return isRechargerFloat ? `+${montant.toLocaleString('fr-FR')} FCFA` : `-${montant.toLocaleString('fr-FR')} FCFA`;
  };
  
  const getVariationCash = () => {
    const montant = parseInt(montantDonne.replace(/\D/g, ''), 10) || 0;
    return isRechargerFloat ? `-${montant.toLocaleString('fr-FR')} FCFA` : `+${montant.toLocaleString('fr-FR')} FCFA`;
  };

  const handleConfirmer = async () => {
    if (!montantRecu.trim() || !montantDonne.trim()) {
      return;
    }

    setIsLoading(true);
    try {
      // TODO: Appeler l'API d'ajustement
      const montantFloat = parseInt(montantRecu.replace(/\D/g, ''), 10);
      const montantCash = parseInt(montantDonne.replace(/\D/g, ''), 10);
      
      console.log('Recharger caisse:', {
        reseau_id: reseauId,
        type: 'recharge',
        montant_float: isRechargerFloat ? montantFloat : -montantFloat,
        montant_cash: isRechargerFloat ? -montantCash : montantCash,
        motif: isRechargerFloat ? 'Recharge float' : 'Recharge cash',
      });
      
      setIsLoading(false);
      navigation.goBack();
    } catch (error) {
      console.error('Erreur recharge caisse:', error);
      setIsLoading(false);
    }
  };

  const formatAmount = (amount: string): string => {
    const numericValue = amount.replace(/\D/g, '');
    if (!numericValue) return '';
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Recharger ma caisse"
        onBack={() => navigation.goBack()}
      />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
          Réseau
        </Text>
        <Text style={[typography.h2, { color: colors.forest, fontWeight: '700', marginBottom: spacing.lg }]}>
          {reseauNom}
        </Text>

        <SegmentedToggle
          options={['Recharger Float', 'Recharger Cash']}
          selectedIndex={isRechargerFloat ? 0 : 1}
          onChange={(index) => setRechargeType(index === 0 ? 'recharger_float' : 'recharger_cash')}
          selectedColors={[colors.forest, colors.amber]}
        />

        <View style={[styles.instructionBox, { backgroundColor: colors.surface, marginTop: spacing.lg }]}>
          <Text style={[typography.body, { color: colors.ink }]}>
            Indiquez ce que vous avez réellement reçu et donné — pas de signe à calculer, l'application gère cela.
          </Text>
        </View>

        <TextField
          label={getLabelRecu()}
          placeholder="0"
          keyboardType="numeric"
          value={formatAmount(montantRecu)}
          onChangeText={(text) => setMontantRecu(text.replace(/\D/g, ''))}
          suffix="FCFA"
        />

        <TextField
          label={getLabelDonne()}
          placeholder="0"
          keyboardType="numeric"
          value={formatAmount(montantDonne)}
          onChangeText={(text) => setMontantDonne(text.replace(/\D/g, ''))}
          suffix="FCFA"
        />

        <View style={[styles.summaryBox, { backgroundColor: colors.background, borderColor: colors.line, marginTop: spacing.lg }]}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <View style={[styles.summaryIcon, { backgroundColor: colors.mint }]}>
                <ArrowUp size={20} color={colors.forestDeep} />
              </View>
              <View style={styles.summaryText}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Float</Text>
                <Text style={[typography.h2, { color: colors.forestDeep, fontWeight: '700' }]}>
                  {getVariationFloat()}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <View style={[styles.summaryIcon, { backgroundColor: colors.brickSoft }]}>
                <ArrowDown size={20} color={colors.brick} />
              </View>
              <View style={styles.summaryText}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Cash</Text>
                <Text style={[typography.h2, { color: colors.brick, fontWeight: '700' }]}>
                  {getVariationCash()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={{ marginTop: spacing.xl }}>
          <Button
            variant="primary"
            label="Confirmer la recharge"
            onPress={handleConfirmer}
            disabled={!montantRecu.trim() || !montantDonne.trim() || isLoading}
            iconRight={isLoading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  instructionBox: {
    padding: 16,
    borderRadius: 12,
  },
  summaryBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  summaryRow: {
    flexDirection: 'row',
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryText: {
    marginLeft: 12,
  },
  summaryDivider: {
    height: 1,
    marginVertical: 12,
  },
});
