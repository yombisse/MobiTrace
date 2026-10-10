import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { useCaisseDashboard } from '../../hooks/useCaisseDashboard';
import { useQueryClient } from '@tanstack/react-query';
import apiClient from '../../api/client';
import { getDisplayErrorMessage } from '../../utils/apiError';

type AjustementType = 'global' | 'float' | 'cash' | 'correction';

export function AjusterCaisseScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors, spacing, typography } = useTheme();
  const queryClient = useQueryClient();

  const { data: caisseData, refetch: refetchCaisse } = useCaisseDashboard();
  
  const [ajustementType, setAjustementType] = useState<AjustementType>('global');
  const [reseauNom, setReseauNom] = useState('');
  const [soldeReelCash, setSoldeReelCash] = useState('');
  const [soldeReelFloat, setSoldeReelFloat] = useState('');
  const [motif, setMotif] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [soldeActuel, setSoldeActuel] = useState({ float: 0, cash: 0 });
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Récupérer les soldes actuels quand le réseau change
  useEffect(() => {
    const params = route.params as any;
    const reseauId = params?.reseauId;
    
    if (reseauId && caisseData) {
      const reseauData = caisseData.find((item) => item.reseau.id === reseauId);
      setSoldeActuel({
        float: reseauData?.solde_float || 0,
        cash: reseauData?.solde_cash || 0,
      });
    }
  }, [route.params, caisseData]);

  // Pré-remplir le type si passé en param
  useEffect(() => {
    const params = route.params as any;
    if (params?.type) {
      setAjustementType(params.type);
    }
    if (params?.reseauNom) {
      setReseauNom(params.reseauNom);
    }
  }, [route.params]);

  const getAPIType = () => {
    if (ajustementType === 'float') return 'recharge';
    return 'correction';
  };

  const handleAjuster = async () => {
    const params = route.params as any;
    const reseauId = params?.reseauId;

    if (!reseauId) {
      Alert.alert('Erreur', 'Réseau non spécifié');
      return;
    }

    // Validation selon le type
    if (ajustementType === 'cash' && !soldeReelCash.trim()) {
      Alert.alert('Erreur', 'Le solde réel cash est requis');
      return;
    }
    if (ajustementType === 'float' && !soldeReelFloat.trim()) {
      Alert.alert('Erreur', 'Le solde réel solde mobile money est requis');
      return;
    }
    if (ajustementType === 'global' && (!soldeReelCash.trim() || !soldeReelFloat.trim())) {
      Alert.alert('Erreur', 'Les soldes réels cash et solde mobile money sont requis');
      return;
    }
    if (ajustementType === 'correction' && (!soldeReelCash.trim() || !soldeReelFloat.trim())) {
      Alert.alert('Erreur', 'Les soldes réels cash et solde mobile money sont requis');
      return;
    }
    if (!motif.trim()) {
      Alert.alert('Erreur', 'Le motif est requis');
      return;
    }

    const soldeReelCashValue = parseInt(soldeReelCash.replace(/\D/g, ''), 10) || 0;
    const soldeReelFloatValue = parseInt(soldeReelFloat.replace(/\D/g, ''), 10) || 0;

    // Validation: soldes réels ne doivent pas être négatifs
    if (soldeReelCashValue < 0) {
      Alert.alert('Erreur', 'Le solde réel cash ne peut pas être négatif');
      return;
    }
    if (soldeReelFloatValue < 0) {
      Alert.alert('Erreur', 'Le solde réel solde mobile money ne peut pas être négatif');
      return;
    }

    // Calcul automatique de l'ajustement
    const ajustementCash = soldeReelCashValue - soldeActuel.cash;
    const ajustementFloat = soldeReelFloatValue - soldeActuel.float;

    if (ajustementType === 'cash' && ajustementCash === 0) {
      Alert.alert('Erreur', 'Le solde réel est identique au solde actuel, aucun ajustement nécessaire');
      return;
    }
    if (ajustementType === 'float' && ajustementFloat === 0) {
      Alert.alert('Erreur', 'Le solde réel est identique au solde actuel, aucun ajustement nécessaire');
      return;
    }
    if ((ajustementType === 'global' || ajustementType === 'correction') && ajustementCash === 0 && ajustementFloat === 0) {
      Alert.alert('Erreur', 'Les soldes réels sont identiques aux soldes actuels, aucun ajustement nécessaire');
      return;
    }

    // Pour l'ajustement global, afficher une confirmation
    if (ajustementType === 'global') {
      const cashText = ajustementCash !== 0 
        ? `${formatAmount(soldeActuel.cash)} → ${formatAmount(soldeReelCashValue)}\nAjustement : ${ajustementCash >= 0 ? '+' : ''}${formatAmount(ajustementCash)} FCFA`
        : 'Aucun changement';
      
      const floatText = ajustementFloat !== 0
        ? `${formatAmount(soldeActuel.float)} → ${formatAmount(soldeReelFloatValue)}\nAjustement : ${ajustementFloat >= 0 ? '+' : ''}${formatAmount(ajustementFloat)} FCFA`
        : 'Aucun changement';

      Alert.alert(
        'Confirmer l\'ajustement',
        `Cash\n${cashText}\n\nFloat\n${floatText}`,
        [
          { text: 'Annuler', style: 'cancel' },
          { 
            text: 'Confirmer', 
            onPress: () => envoyerAjustement(reseauId, ajustementCash, ajustementFloat)
          }
        ]
      );
    } else {
      await envoyerAjustement(reseauId, ajustementCash, ajustementFloat);
    }
  };

  const envoyerAjustement = async (reseauId: string, ajustementCash: number, ajustementFloat: number) => {
    setIsLoading(true);
    try {
      const payload: any = {
        reseau_id: reseauId,
        type: getAPIType(),
        motif: motif.trim(),
      };

      if (ajustementType === 'cash') {
        payload.montant_float = null;
        payload.montant_cash = ajustementCash;
      } else if (ajustementType === 'float') {
        payload.montant_float = ajustementFloat;
        payload.montant_cash = null;
      } else if (ajustementType === 'global') {
        // Envoi indépendant: null si pas de changement
        payload.montant_float = ajustementFloat !== 0 ? ajustementFloat : null;
        payload.montant_cash = ajustementCash !== 0 ? ajustementCash : null;
      } else {
        // Correction inchangée
        payload.montant_float = ajustementFloat;
        payload.montant_cash = ajustementCash;
      }

      const response = await apiClient.post('/caisse/ajustements', payload);

      if (response.data.success) {
        Alert.alert('Succès', 'Soldes ajustés avec succès. Le solde a été mis à jour.');
        // Rafraîchir les soldes
        await refetchCaisse();
        // Invalider les queries pour rafraîchir l'état global
        queryClient.invalidateQueries({ queryKey: ['caisse', 'solde'] });
        queryClient.invalidateQueries({ queryKey: ['caisse', 'sessions', 'aujourdhui'] });
        queryClient.invalidateQueries({ queryKey: ['mes-reseaux'] });
        // Reset form
        setSoldeReelCash('');
        setSoldeReelFloat('');
        setMotif('');
        navigation.goBack();
      }
    } catch (error: any) {
      console.error('Erreur ajustement:', error);
      Alert.alert('Erreur', getDisplayErrorMessage(error));
    } finally {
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

  const getTitre = () => {
    switch (ajustementType) {
      case 'global': return 'Ajustement global';
      case 'float': return 'Ajustement solde mobile money';
      case 'cash': return 'Ajustement cash';
      case 'correction': return 'Corriger une erreur';
      default: return 'Ajustement de caisse';
    }
  };

  const getSoustitre = () => {
    switch (ajustementType) {
      case 'global': return 'Ajuster à la fois le float et le cash';
      case 'float': return 'Ajuster uniquement le solde float';
      case 'cash': return 'Ajuster uniquement le solde cash';
      case 'correction': return 'Le solde déclaré ne correspond pas';
      default: return '';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title={getTitre()}
        onBack={() => navigation.goBack()}
      />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Réseau (lecture seule) */}
        <TextField
          label="Réseau"
          value={reseauNom}
          editable={false}
        />

        {/* Soldes actuels */}
        {(ajustementType === 'cash' || ajustementType === 'float') && (
          <View style={[styles.soldeBox, { backgroundColor: colors.background, borderColor: colors.line }]}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>
              Solde actuel
            </Text>
            <View style={styles.soldeRow}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>
                {ajustementType === 'cash' ? 'Cash' : 'Solde mobile money'}
              </Text>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                {formatAmount(ajustementType === 'cash' ? soldeActuel.cash : soldeActuel.float)} FCFA
              </Text>
            </View>
          </View>
        )}

        {/* Champs selon le type */}
        {ajustementType === 'cash' && (
          <>
            <TextField
              label="Solde réel"
              placeholder="Solde réel cash..."
              keyboardType="numeric"
              value={formatInputAmount(soldeReelCash)}
              onChangeText={(text) => setSoldeReelCash(text.replace(/\D/g, ''))}
              suffix="FCFA"
            />
            <TextField
              label="Justification"
              placeholder="Erreur de comptage cash..."
              value={motif}
              onChangeText={setMotif}
              multiline
              numberOfLines={3}
              maxLength={1000}
            />
            <View style={{ marginTop: 24 }}>
              <Button
                variant="primary"
                label="Ajuster"
                onPress={handleAjuster}
                disabled={!soldeReelCash.trim() || !motif.trim() || isLoading}
                iconRight={isLoading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
              />
            </View>
          </>
        )}

        {ajustementType === 'float' && (
          <>
            <TextField
              label="Solde réel"
              placeholder="Solde réel solde mobile money..."
              keyboardType="numeric"
              value={formatInputAmount(soldeReelFloat)}
              onChangeText={(text) => setSoldeReelFloat(text.replace(/\D/g, ''))}
              suffix="FCFA"
            />
            <TextField
              label="Justification"
              placeholder="Réception transfert Orange Money..."
              value={motif}
              onChangeText={setMotif}
              multiline
              numberOfLines={3}
              maxLength={1000}
            />
            <View style={{ marginTop: 24 }}>
              <Button
                variant="primary"
                label="Ajuster"
                onPress={handleAjuster}
                disabled={!soldeReelFloat.trim() || !motif.trim() || isLoading}
                iconRight={isLoading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
              />
            </View>
          </>
        )}

        {ajustementType === 'global' && (
          <>
            {/* Section Cash */}
            <View style={[styles.sectionBox, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <Text style={[typography.h2, { color: colors.ink, marginBottom: 12 }]}>CASH</Text>
              <View style={styles.soldeRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Solde actuel</Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {formatAmount(soldeActuel.cash)} FCFA
                </Text>
              </View>
              <TextField
                label="Solde réel Cash"
                placeholder="Solde réel cash..."
                keyboardType="numeric"
                value={formatInputAmount(soldeReelCash)}
                onChangeText={(text) => setSoldeReelCash(text.replace(/\D/g, ''))}
                suffix="FCFA"
              />
            </View>

            {/* Section Float */}
            <View style={[styles.sectionBox, { backgroundColor: colors.background, borderColor: colors.line, marginTop: 16 }]}>
              <Text style={[typography.h2, { color: colors.ink, marginBottom: 12 }]}>FLOAT</Text>
              <View style={styles.soldeRow}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Solde actuel</Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {formatAmount(soldeActuel.float)} FCFA
                </Text>
              </View>
              <TextField
                label="Solde réel Float"
                placeholder="Solde réel solde mobile money..."
                keyboardType="numeric"
                value={formatInputAmount(soldeReelFloat)}
                onChangeText={(text) => setSoldeReelFloat(text.replace(/\D/g, ''))}
                suffix="FCFA"
              />
            </View>

            <TextField
              label="Justification"
              placeholder="Correction globale après recomptage..."
              value={motif}
              onChangeText={setMotif}
              multiline
              numberOfLines={3}
              maxLength={1000}
            />
            <View style={{ marginTop: 24 }}>
              <Button
                variant="primary"
                label="Ajuster les soldes"
                onPress={handleAjuster}
                disabled={isLoading}
                iconRight={isLoading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
              />
            </View>
          </>
        )}

        {ajustementType === 'correction' && (
          <>
            <TextField
              label="Montant solde mobile money"
              placeholder="0"
              keyboardType="numeric"
              value={formatInputAmount(soldeReelFloat)}
              onChangeText={(text) => setSoldeReelFloat(text.replace(/\D/g, ''))}
              suffix="FCFA"
            />
            <TextField
              label="Montant cash"
              placeholder="0"
              keyboardType="numeric"
              value={formatInputAmount(soldeReelCash)}
              onChangeText={(text) => setSoldeReelCash(text.replace(/\D/g, ''))}
              suffix="FCFA"
            />
            <TextField
              label="Motif"
              placeholder="Erreur de comptage matinal..."
              value={motif}
              onChangeText={setMotif}
              multiline
              numberOfLines={3}
              maxLength={1000}
            />
            <View style={{ marginTop: 24 }}>
              <Button
                variant="primary"
                label="Ajuster les soldes"
                onPress={handleAjuster}
                disabled={isLoading}
                iconRight={isLoading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
              />
            </View>
          </>
        )}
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
    marginTop: 16,
  },
  soldeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  sectionBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    justifyContent: 'center',
  },
  buttonWrapper: {
    flex: 1,
  },
});
