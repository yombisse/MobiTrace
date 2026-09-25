import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, SafeAreaView, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { Button } from '../../components/ui/Button';
import { ConsentRecapCard } from '../../components/feature/ConsentRecapCard';
import { HoldToConfirmButton } from '../../components/feature/HoldToConfirmButton';
import { useCreateTransaction } from '../../hooks/useCreateTransaction';
import { Info } from 'lucide-react-native';
import * as Keychain from 'react-native-keychain';

interface ConsentData {
  typeOperation: 'depot' | 'retrait';
  montant: string;
  telephone: string;
  nom: string;
  prenoms: string;
  dateNaissance?: string;
  nationalite?: string;
  typePiece?: string;
  numeroPiece?: string;
  dateDelivrancePiece?: string;
  dateExpirationPiece?: string;
  cniRecto?: string;
  cniVerso?: string;
  reseauId: string;
  solde?: string;
  note?: string;
  reseau?: Reseau;
}

interface Reseau {
  id: string;
  nom: string;
  code: string;
}

export function ConsentScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors, spacing, typography } = useTheme();
  const data = route.params as ConsentData & { reseau?: Reseau };
  const reseauData = data?.reseau;
  
  const { mutate: createMutate, isPending: createPending } = useCreateTransaction();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scrollLocked, setScrollLocked] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [consentTime, setConsentTime] = useState<Date | null>(null);
  
  // Formater le montant avec séparateur d'espace
  const formatAmount = (amount: string): string => {
    const numAmount = parseInt(amount.replace(/\s/g, ''), 10);
    if (isNaN(numAmount)) return '0';
    return Math.abs(numAmount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };
  
  const handleConfirmed = () => {
    setConsentGiven(true);
    setConsentTime(new Date());
  };
  
  const handleSubmit = async () => {
    if (!consentGiven || isSubmitting) return;
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      await createMutate(
        {
          telephone: data.telephone.replace(/\D/g, ''),
          nom: data.nom || undefined,
          prenoms: data.prenoms || undefined,
          date_naissance: data.dateNaissance || undefined,
          nationalite: data.nationalite || undefined,
          type_piece: data.typePiece || undefined,
          numero_piece: data.numeroPiece || undefined,
          date_delivrance_piece: data.dateDelivrancePiece || undefined,
          date_expiration_piece: data.dateExpirationPiece || undefined,
          cni_recto: data.cniRecto || undefined,
          cni_verso: data.cniVerso || undefined,
          reseau_id: data.reseauId,
          type_operation: data.typeOperation,
          montant: Number(data.montant),
          solde_apres_operation: data.solde ? Number(data.solde) : undefined,
          note: data.note || undefined,
          client_confirme: true,
        },
        {
          onSuccess: (result) => {
            console.log('Transaction créée avec succès:', result);
            Alert.alert(
              'Succès',
              'Transaction créée avec succès',
              [
                {
                  text: 'OK',
                  onPress: () => {
                    (navigation.navigate as any)('TransactionsList');
                  }
                }
              ]
            );
          },
          onError: (err: any) => {
            console.log('Transaction creation error:', err);
            setIsSubmitting(false);
            
            if (err.response?.status === 422 && err.response?.data?.errors) {
              const apiErrors = err.response.data.errors;
              const errorMessages = Object.values(apiErrors).flat();
              setError(errorMessages[0] as string || 'Erreur de validation');
            } else if (err.response?.status === 401) {
              // Même comportement que apiClient
              Keychain.resetGenericPassword();
              setError('Session expirée. Veuillez vous reconnecter.');
            } else if (err.response?.status === 500) {
              setError('Une erreur serveur est survenue. Veuillez réessayer.');
            } else if (err.code === 'ECONNABORTED' || err.code === 'NETWORK_ERROR') {
              setError('Vérifiez votre connexion internet et réessayez.');
            } else {
              setError('Une erreur inattendue est survenue.');
            }
          },
        }
      );
    } catch (error) {
      console.error('Unexpected error:', error);
      setIsSubmitting(false);
      setError('Une erreur inattendue est survenue.');
    }
  };
  
  const clientName = [data.prenoms, data.nom].filter(Boolean).join(' ') || data.telephone;
  const reseauCode = reseauData?.code || 'MV';
  const reseauNom = reseauData?.nom || 'Moov Money';
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Consentement du client"
        onBack={() => navigation.goBack()}
      />
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: spacing.md }]}
        scrollEnabled={!scrollLocked}
        keyboardShouldPersistTaps="handled"
      >
        {/* Carte récapitulatif */}
        <ConsentRecapCard
          typeOperation={data.typeOperation}
          reseauCode={reseauCode}
          reseauNom={reseauNom}
          montant={formatAmount(data.montant)}
          telephone={data.telephone}
          reseau={reseauNom}
          clientName={clientName}
        />
        
        {/* Zone centrale */}
        <View style={styles.confirmationSection}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', textAlign: 'center' }]}>
            Le client confirme
          </Text>
          <Text style={[typography.body, { color: colors.inkSoft, textAlign: 'center', marginTop: spacing.xs }]}>
            Maintenez le pouce sur l'empreinte pendant 1 seconde
          </Text>
          
          <View style={styles.shakeContainer}>
            <HoldToConfirmButton
              durationMs={1000}
              onConfirmed={handleConfirmed}
              disabled={isSubmitting}
              onHoldChange={setScrollLocked}
            />
          </View>
          
          {consentGiven && (
            <>
              <Text style={[typography.caption, { color: colors.forest, marginTop: spacing.md, textAlign: 'center' }]}>
                {`Le client a confirmé à ${consentTime ? consentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}`}
              </Text>
              <Text style={[typography.body, { color: colors.forest, fontWeight: '600', marginTop: spacing.sm, textAlign: 'center' }]}>
                Consentement enregistré
              </Text>
            </>
          )}
        </View>
        
        {/* Encadré d'information */}
        <View style={[styles.infoBox, { backgroundColor: colors.inkSoft + '10', borderColor: colors.inkSoft + '30' }]}>
          <Info size={16} color={colors.inkSoft} />
          <Text style={[typography.caption, { color: colors.inkSoft, marginLeft: spacing.sm, flex: 1 }]}>
            Ce geste enregistre l'accord du client avec l'heure exacte. Aucune donnée biométrique n'est collectée.
          </Text>
        </View>
        
        {/* Bouton de validation */}
        <Button
          variant="primary"
          label="Valider la transaction"
          onPress={handleSubmit}
          disabled={!consentGiven || isSubmitting}
          iconRight={isSubmitting ? <ActivityIndicator size="small" color="white" /> : undefined}
          style={styles.submitButton}
        />
        
        {/* Message d'erreur - affiché seulement si nécessaire */}
        {error && (
          <View style={[styles.errorCard, { backgroundColor: colors.brickSoft }]}>
            <Text style={[typography.body, { color: colors.brick }]}>{error}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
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
    paddingVertical: 16,
  },
  confirmationSection: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  shakeContainer: {
    marginTop: 16,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 12,
    marginVertical: 16,
    borderWidth: 1,
  },
  errorCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  submitButton: {
    marginBottom: 24,
  },
});