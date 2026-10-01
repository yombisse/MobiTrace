import React, { useState, useEffect, useRef } from 'react';
import { View, ScrollView, StyleSheet, Text, Pressable, ActivityIndicator, Animated, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { SegmentedToggle } from '../../components/ui/SegmentedToggle';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { PaymentServiceSelector } from '../../components/feature/PaymentServiceSelector';
import { ClientsRecentsChips } from '../../components/ClientsRecentsChips';
import { OuvrirCaisseBottomSheet, ConsentModal } from '../../components/modals';
import { CNIBPhotoPicker } from '../../components/feature/CNIBPhotoPicker';
import { useMesReseaux } from '../../hooks/useReseaux';
import { useCaisseSession } from '../../hooks/useCaisseSession';
import { Client, Reseau } from '../../api/types';
import { Phone, User, Calendar, CreditCard, Hash, CalendarCheck, Clock, ChevronDown, ChevronUp } from 'lucide-react-native';
import { PHONE_MASK } from '../../constants/masks';
import apiClient from '../../api/client';

// Constante pour le seuil de confirmation simple
export const SEUIL_CONFIRMATION_SIMPLE = 2000;

type TypeOperation = 'depot' | 'retrait';

interface NouvelleTransactionScreenProps {
  route?: any;
}

export function NewTransactionScreen({ route }: NouvelleTransactionScreenProps) {
  const navigation = useNavigation();
  const { colors, spacing, typography } = useTheme();
  
  const { data: reseaux } = useMesReseaux();
  const { verifierSessionOuverte, getSessionDuReseau, ouvrirSession } = useCaisseSession();
  
  const [typeOperation, setTypeOperation] = useState<TypeOperation>('depot');
  const [telephone, setTelephone] = useState('');
  const [reseauId, setReseauId] = useState('');
  const [montant, setMontant] = useState('0');
  const [note, setNote] = useState('');
  
  // Identité client
  const [isIdentityExpanded, setIsIdentityExpanded] = useState(false);
  const [rectoUri, setRectoUri] = useState<string | null>(null);
  const [versoUri, setVersoUri] = useState<string | null>(null);
  const [clientData, setClientData] = useState({
    nom: '',
    prenoms: '',
    dateNaissance: '',
    nationalite: '',
    typePiece: '',
    numeroPiece: '',
    dateDelivrancePiece: '',
    dateExpirationPiece: '',
    cniRecto: '',
    cniVerso: '',
    motif: '',
  });
  
  // États UI
  const [isSearchingClient, setIsSearchingClient] = useState(false);
  const [clientFound, setClientFound] = useState(false);
  const [clientInfo, setClientInfo] = useState<Client | null>(null);
  const [showCaisseSheet, setShowCaisseSheet] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [selectedReseau, setSelectedReseau] = useState<Reseau | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Animation pour la section identité
  const identityHeight = useRef(new Animated.Value(0));
  
  const prefillClient = route?.params?.client as Client | undefined;
  
  // Pré-remplissage si client passé en param
  useEffect(() => {
    if (prefillClient) {
      setTelephone(prefillClient.telephone || '');
      setClientInfo(prefillClient);
      setClientFound(true);
      if (prefillClient.nom) {
        setClientData({
          nom: prefillClient.nom || '',
          prenoms: prefillClient.prenoms || '',
          dateNaissance: prefillClient.date_naissance || '',
          nationalite: prefillClient.nationalite || '',
          typePiece: prefillClient.type_piece || '',
          numeroPiece: prefillClient.numero_piece || '',
          dateDelivrancePiece: prefillClient.date_delivrance_piece || '',
          dateExpirationPiece: prefillClient.date_expiration_piece || '',
          cniRecto: '',
          cniVerso: '',
          motif: '',
        });
      }
    }
  }, [prefillClient]);
  
  // Pré-sélection du réseau le plus utilisé
  useEffect(() => {
    if (reseaux && reseaux.length > 0 && !reseauId) {
      setReseauId(reseaux[0].id);
      setSelectedReseau(reseaux[0]);
    }
  }, [reseaux]);
  
  // Animation de la section identité
  useEffect(() => {
    Animated.timing(identityHeight.current, {
      toValue: isIdentityExpanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isIdentityExpanded]);
  
  // Lookup client avec debounce
  useEffect(() => {
    const timer = setTimeout(async () => {
      const cleanedPhone = telephone.replace(/\D/g, '');
      if (cleanedPhone.length >= 8) {
        await lookupClient(cleanedPhone);
      }
    }, 400);
    
    return () => clearTimeout(timer);
  }, [telephone]);
  
  const lookupClient = async (phone: string) => {
    try {
      setIsSearchingClient(true);
      const response = await apiClient.get<{ data: { found: boolean; client: Client | null } }>(
        '/clients/lookup',
        { params: { telephone: phone } }
      );
      
      const { found, client } = response.data.data;
      setClientFound(found);
      setClientInfo(client);
      
      if (found && client) {
        // Récupérer les infos complètes en arrière-plan
        try {
          const fullResponse = await apiClient.get<{ data: Client }>(`/clients/${client.id}`);
          const fullClient = fullResponse.data.data;
          console.log('Client complet reçu:', fullClient);
          setClientData({
            nom: fullClient.nom || '',
            prenoms: fullClient.prenoms || '',
            dateNaissance: fullClient.date_naissance || '',
            nationalite: fullClient.nationalite || '',
            typePiece: fullClient.type_piece || '',
            numeroPiece: fullClient.numero_piece || '',
            dateDelivrancePiece: (fullClient as any).date_delivrance_piece || '',
            dateExpirationPiece: fullClient.date_expiration_piece || '',
            cniRecto: '',
            cniVerso: '',
            motif: '',
          });
        } catch (error) {
          console.error('Erreur récupération client complet:', error);
        }
      }
    } catch (error) {
      console.error('Erreur lookup client:', error);
      setClientFound(false);
      setClientInfo(null);
    } finally {
      setIsSearchingClient(false);
    }
  };
  
  const handleSelectRecentClient = (client: Client) => {
    setTelephone(client.telephone || '');
    setClientInfo(client);
    setClientFound(true);
    if (client.nom) {
      setClientData({
        nom: client.nom || '',
        prenoms: client.prenoms || '',
        dateNaissance: client.date_naissance || '',
        nationalite: client.nationalite || '',
        typePiece: client.type_piece || '',
        numeroPiece: client.numero_piece || '',
        dateDelivrancePiece: client.date_delivrance_piece || '',
        dateExpirationPiece: client.date_expiration_piece || '',
        cniRecto: '',
        cniVerso: '',
        motif: '',
      });
    }
  };
  
  const handleMontantRapide = (value: number) => {
    const current = parseInt(montant, 10);
    setMontant(String(current + value));
  };


  
  const handleContinuer = async () => {
    // Validation
    const cleanPhone = telephone.replace(/\D/g, '');
    
    if (!cleanPhone) {
      Alert.alert('Erreur', 'Le numéro de téléphone est requis');
      return;
    }
    if (!reseauId) {
      Alert.alert('Erreur', 'Le réseau est requis');
      return;
    }
    const montantNum = parseInt(montant, 10);
    if (!montantNum || montantNum <= 0) {
      Alert.alert('Erreur', 'Le montant doit être supérieur à 0');
      return;
    }
    
    // Vérifier session caisse
    const reseau = reseaux?.find(r => r.id === reseauId);
    if (!reseau) return;
    
    setSelectedReseau(reseau);
    const sessionOuverte = await verifierSessionOuverte(reseauId);
    
    if (!sessionOuverte) {
      setShowCaisseSheet(true);
    } else {
      setShowConsentModal(true);
    }
  };
  
  const handleCaisseOuverte = () => {
    setShowCaisseSheet(false);
    // Relancer la validation
    if (selectedReseau) {
      setShowConsentModal(true);
    }
  };
  
  const soumettreTransaction = async (reseau: Reseau, montantNum: number) => {
    setIsSubmitting(true);
    try {
      await apiClient.post('/transactions', {
        telephone: telephone.replace(/\D/g, ''),
        reseau_id: reseau.id,
        type_operation: typeOperation,
        montant: montantNum,
        note: note || undefined,
        client_confirme: true,
      });
      
      Alert.alert('Succès', 'Transaction réussie !');
      navigation.goBack();
    } catch (error) {
      console.error('Erreur soumission transaction:', error);
      Alert.alert('Erreur', 'Erreur lors de la transaction');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const formatAmount = (amount: string) => {
    const num = parseInt(amount, 10);
    if (isNaN(num)) return '0';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };
  
  const montantNum = parseInt(montant, 10);
  const useSimpleConfirmation = montantNum < SEUIL_CONFIRMATION_SIMPLE;
  
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Nouvelle Transaction"
        onBack={() => navigation.goBack()}
      />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Toggle Dépôt/Retrait */}
        <View style={styles.toggleContainer}>
          <SegmentedToggle
            options={['Dépôt', 'Retrait']}
            selectedIndex={typeOperation === 'depot' ? 0 : 1}
            onChange={(index) => setTypeOperation(index === 0 ? 'depot' : 'retrait')}
            selectedColors={['#0E6B4F', '#EF4444']}
          />
        </View>
        
        {/* Clients récents - ne pas afficher si c'est le même client déjà sélectionné */}
        {(!clientInfo || telephone !== clientInfo.telephone) && (
          <ClientsRecentsChips 
            onSelect={handleSelectRecentClient} 
            excludeClientId={clientInfo?.id}
          />
        )}
        
        {/* Téléphone */}
        <View style={styles.section}>
          <TextField
            label="Numéro de téléphone"
            placeholder="+226 XXX XXX XXX"
            icon={<Phone />}
            mask={PHONE_MASK}
            keyboardType="numeric"
            value={telephone}
            onChangeText={setTelephone}
            helperText={
              isSearchingClient
                ? 'Recherche en cours...'
                : clientFound
                  ? `Client trouvé: ${clientInfo?.nom} ${clientInfo?.prenoms}`
                  : 'Nouveau client'
            }
            helperVariant={clientFound ? 'success' : 'neutral'}
          />
        </View>
        
        {/* Sélecteur réseau */}
        <View style={styles.section}>
          <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
            Service de paiement
          </Text>
          <PaymentServiceSelector
            reseaux={reseaux || []}
            selectedId={reseauId}
            onSelect={setReseauId}
          />
        </View>
        
        {/* Montant */}
        <View style={styles.section}>
          <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
            Montant
          </Text>
          
          {/* Montants rapides */}
          <View style={styles.montantsRapides}>
            {[1000, 5000, 10000, 25000].map((value) => (
              <Pressable
                key={value}
                style={[styles.montantRapideBtn, { backgroundColor: colors.surface, borderColor: colors.line }]}
                onPress={() => handleMontantRapide(value)}
              >
                <Text style={[typography.caption, { color: colors.ink }]}>
                  {formatAmount(String(value))}
                </Text>
              </Pressable>
            ))}
          </View>
          
          {/* Champ montant */}
          <TextField
            label="Montant"
            placeholder="0"
            keyboardType="numeric"
            value={montant}
            onChangeText={setMontant}
            suffix="FCFA"
            textStyle={{ fontSize: 30, fontWeight: '700' }}
          />
        </View>
        
        {/* Identité complète (optionnel) */}
        <View style={styles.section}>
          <Pressable
            style={styles.identityHeader}
            onPress={() => setIsIdentityExpanded(!isIdentityExpanded)}
          >
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              Identité complète (optionnel)
            </Text>
            {isIdentityExpanded ? (
              <ChevronUp size={20} color={colors.inkSoft} />
            ) : (
              <ChevronDown size={20} color={colors.inkSoft} />
            )}
          </Pressable>
          
          <Animated.View style={[styles.identityContent, { height: identityHeight.current.interpolate({ inputRange: [0, 1], outputRange: [0, 900] }), overflow: 'hidden' }]}>
            <View style={styles.identityInner}>
              {/* Scan CNIB */}
              <CNIBPhotoPicker
                rectoUri={rectoUri}
                versoUri={versoUri}
                onRectoChange={setRectoUri}
                onVersoChange={setVersoUri}
              />
              
              {/* Champs identité */}
              <TextField
                label="Nom"
                placeholder="Nom"
                icon={<User />}
                value={clientData.nom}
                onChangeText={(text) => setClientData({ ...clientData, nom: text })}
              />
              <TextField
                label="Prénoms"
                placeholder="Prénoms"
                icon={<User />}
                value={clientData.prenoms}
                onChangeText={(text) => setClientData({ ...clientData, prenoms: text })}
              />
              <TextField
                label="Date de naissance"
                placeholder="DD/MM/YYYY"
                icon={<Calendar />}
                value={clientData.dateNaissance}
                onChangeText={(text) => setClientData({ ...clientData, dateNaissance: text })}
              />
              <TextField
                label="Nationalité"
                placeholder="Nationalité"
                icon={<User />}
                value={clientData.nationalite}
                onChangeText={(text) => setClientData({ ...clientData, nationalite: text })}
              />
              <TextField
                label="Type de pièce"
                placeholder="CNI, Passeport..."
                icon={<CreditCard />}
                value={clientData.typePiece}
                onChangeText={(text) => setClientData({ ...clientData, typePiece: text })}
              />
              <TextField
                label="Numéro de pièce"
                placeholder="Numéro"
                icon={<Hash />}
                value={clientData.numeroPiece}
                onChangeText={(text) => setClientData({ ...clientData, numeroPiece: text })}
              />
              <TextField
                label="Date de délivrance"
                placeholder="DD/MM/YYYY"
                icon={<CalendarCheck />}
                value={clientData.dateDelivrancePiece}
                onChangeText={(text) => setClientData({ ...clientData, dateDelivrancePiece: text })}
              />
              <TextField
                label="Date d'expiration"
                placeholder="DD/MM/YYYY"
                icon={<Clock />}
                value={clientData.dateExpirationPiece}
                onChangeText={(text) => setClientData({ ...clientData, dateExpirationPiece: text })}
              />
            </View>
          </Animated.View>
        </View>
        
        {/* Note */}
        <View style={styles.section}>
          <TextField
            label="Note (optionnel)"
            placeholder="Ajouter une note..."
            value={note}
            onChangeText={setNote}
          />
        </View>
        
        <View style={{ height: 100 }} />
      </ScrollView>
      
      {/* Bouton Continuer sticky */}
      <View style={[styles.stickyButton, { backgroundColor: colors.surface, borderTopColor: colors.line }]}>
        <Button
          variant="primary"
          label="Continuer"
          onPress={handleContinuer}
          disabled={isSubmitting}
          iconRight={isSubmitting ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
        />
      </View>
      
      {/* Bottom sheet ouvrir caisse */}
      {selectedReseau && (
        <OuvrirCaisseBottomSheet
          reseau={selectedReseau}
          visible={showCaisseSheet}
          onClose={() => setShowCaisseSheet(false)}
          onOuverte={handleCaisseOuverte}
        />
      )}

      {/* Modal de confirmation */}
      {selectedReseau && (
        <ConsentModal
          visible={showConsentModal}
          data={{
            typeOperation,
            montant,
            telephone,
            nom: clientData.nom,
            prenoms: clientData.prenoms,
            reseau: selectedReseau,
          }}
          onClose={() => setShowConsentModal(false)}
          onConfirm={() => {
            const montantNum = parseInt(montant, 10);
            soumettreTransaction(selectedReseau, montantNum);
          }}
        />
      )}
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
    padding: 16,
    paddingBottom: 100,
  },
  toggleContainer: {
    marginBottom: 16,
  },
  section: {
    marginBottom: 24,
  },
  montantsRapides: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  montantRapideBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  identityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  identityContent: {
    marginTop: 8,
  },
  identityInner: {
    paddingTop: 8,
  },
  stickyButton: {
    padding: 16,
    borderTopWidth: 1,
  },
});
