import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Text, Pressable, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { SegmentedToggle } from '../../components/ui/SegmentedToggle';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { useCaisseDashboard } from '../../hooks/useCaisseDashboard';

type SoldeType = 'float' | 'cash' | 'les_deux';

export function CorrigerErreurScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors, spacing, typography } = useTheme();
  
  const { reseauId, reseauNom } = route.params as {
    reseauId: string;
    reseauNom: string;
  };
  
  const { data: caisseData } = useCaisseDashboard();
  const [soldeType, setSoldeType] = useState<SoldeType>('float');
  const [montantReel, setMontantReel] = useState('');
  const [motif, setMotif] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Trouver les soldes actuels du réseau
  const reseauData = caisseData?.find((item) => item.reseau.id === reseauId);
  const soldeFloatActuel = reseauData?.solde_float || 0;
  const soldeCashActuel = reseauData?.solde_cash || 0;

  const getEcart = () => {
    const reel = parseInt(montantReel.replace(/\D/g, ''), 10) || 0;
    
    if (soldeType === 'float') {
      return reel - soldeFloatActuel;
    } else if (soldeType === 'cash') {
      return reel - soldeCashActuel;
    } else {
      // Pour "les deux", on ne calcule pas l'écart global ici
      return 0;
    }
  };

  const getSoldeActuel = () => {
    if (soldeType === 'float') {
      return soldeFloatActuel;
    } else if (soldeType === 'cash') {
      return soldeCashActuel;
    } else {
      return 0; // Pour "les deux", on affichera les deux séparément
    }
  };

  const getLabelSolde = () => {
    if (soldeType === 'float') return 'Solde Float actuel';
    if (soldeType === 'cash') return 'Solde Cash actuel';
    return 'Soldes actuels';
  };

  const handleConfirmer = async () => {
    if (!montantReel.trim() || !motif.trim()) {
      return;
    }

    setIsLoading(true);
    try {
      const reel = parseInt(montantReel.replace(/\D/g, ''), 10);
      const ecart = getEcart();
      
      // TODO: Appeler l'API d'ajustement
      console.log('Corriger erreur:', {
        reseau_id: reseauId,
        type: 'correction',
        montant_float: soldeType === 'float' || soldeType === 'les_deux' ? ecart : 0,
        montant_cash: soldeType === 'cash' || soldeType === 'les_deux' ? ecart : 0,
        motif: motif,
      });
      
      setIsLoading(false);
      navigation.goBack();
    } catch (error) {
      console.error('Erreur correction:', error);
      setIsLoading(false);
    }
  };

  const formatAmount = (amount: number): string => {
    return amount.toLocaleString('fr-FR');
  };

  const formatInputAmount = (amount: string): string => {
    const numericValue = amount.replace(/\D/g, '');
    if (!numericValue) return '';
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Corriger une erreur"
        onBack={() => navigation.goBack()}
      />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
          Réseau
        </Text>
        <Text style={[typography.h2, { color: colors.forest, fontWeight: '700', marginBottom: spacing.lg }]}>
          {reseauNom}
        </Text>

        <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: spacing.md }]}>
          Quel solde corriger ?
        </Text>

        <SegmentedToggle
          options={['Float', 'Cash', 'Les deux']}
          selectedIndex={soldeType === 'float' ? 0 : soldeType === 'cash' ? 1 : 2}
          onChange={(index) => setSoldeType(index === 0 ? 'float' : index === 1 ? 'cash' : 'les_deux')}
          selectedColors={[colors.forest, colors.amber, colors.inkFaint]}
        />

        <View style={[styles.soldeBox, { backgroundColor: colors.background, borderColor: colors.line, marginTop: spacing.lg }]}>
          <Text style={[typography.caption, { color: colors.inkSoft }]}>
            {getLabelSolde()} (Système)
          </Text>
          {soldeType === 'les_deux' ? (
            <>
              <View style={styles.soldeRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Float</Text>
                <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                  {formatAmount(soldeFloatActuel)} FCFA
                </Text>
              </View>
              <View style={styles.soldeRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Cash</Text>
                <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                  {formatAmount(soldeCashActuel)} FCFA
                </Text>
              </View>
            </>
          ) : (
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
              {formatAmount(getSoldeActuel())} FCFA
            </Text>
          )}
        </View>

        <TextField
          label="Montant réellement constaté"
          placeholder="0"
          keyboardType="numeric"
          value={formatInputAmount(montantReel)}
          onChangeText={(text) => setMontantReel(text.replace(/\D/g, ''))}
          suffix="FCFA"
        />

        {soldeType !== 'les_deux' && (
          <View style={[styles.ecartBox, { backgroundColor: colors.surface, marginTop: spacing.md }]}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>
              Écart appliqué
            </Text>
            <Text style={[
              typography.h2, 
              { 
                color: getEcart() >= 0 ? colors.forestDeep : colors.brick,
                fontWeight: '700' 
              }
            ]}>
              {getEcart() >= 0 ? '+' : ''}{formatAmount(getEcart())} FCFA
            </Text>
          </View>
        )}

        <TextField
          label="Motif"
          placeholder="Erreur de comptage matinal..."
          value={motif}
          onChangeText={setMotif}
          multiline
          numberOfLines={3}
        />

        <View style={{ marginTop: spacing.xl }}>
          <Button
            variant="primary"
            label="Confirmer la correction"
            onPress={handleConfirmer}
            disabled={!montantReel.trim() || !motif.trim() || isLoading}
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
  soldeBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  soldeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  ecartBox: {
    padding: 16,
    borderRadius: 12,
  },
});
