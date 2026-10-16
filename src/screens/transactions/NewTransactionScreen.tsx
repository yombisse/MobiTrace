import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Text, Pressable, ActivityIndicator, Animated, Alert, Image } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { SegmentedToggle } from '../../components/ui/SegmentedToggle';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { PaymentServiceSelector } from '../../components/feature/PaymentServiceSelector';
import { ClientsRecentsChips } from '../../components/ClientsRecentsChips';
import { OuvrirCaisseBottomSheet, ConsentModal } from '../../components/modals';
import { CNIBCameraScreen } from '../../components/feature/CNIBCameraScreen';
import { scanWithDocumentScanner } from '../../services/cnib/capture/scanWithDocumentScanner';
import { useMesReseaux } from '../../hooks/useReseaux';
import { useCaisseSession } from '../../hooks/useCaisseSession';
import { useCardScan } from '../../hooks/useCardScan';
import { Client, Reseau } from '../../api/types';
import { Smartphone, User, Calendar, CreditCard, Hash, CalendarCheck, Clock, ChevronDown, ChevronUp, Camera, X } from 'lucide-react-native';
import { PHONE_MASK, DATE_MASK } from '../../constants/masks';
import dayjs from 'dayjs';
import apiClient from '../../api/client';
import { CNIBExtractionResult, FieldStatus } from '../../services/cnib/types';
import { deleteCnibFile } from '../../utils/cnibFiles';
import { getDisplayErrorMessage, extractApiError } from '../../utils/apiError';
import { useQueryClient } from '@tanstack/react-query';

// Constante pour le seuil de confirmation simple
export const SEUIL_CONFIRMATION_SIMPLE = 2000;

type TypeOperation = 'depot' | 'retrait';

interface NouvelleTransactionScreenProps {
  route?: any;
}

interface TransactionEditData {
  mode?: 'edit';
  transaction?: any;
}

// PhotoInput component for displaying captured photos
const PhotoInput = ({ label, uri, onPress, onClear }: { label: string; uri: string | null; onPress: () => void; onClear: () => void }) => {
  const [isFocused, setIsFocused] = useState(false);
  const { colors, typography } = useTheme();

  return (
    <View style={{ marginBottom: 16, flex: 1 }}>
      <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: 4 }]}>
        {label}
      </Text>

      {uri ? (
        <View
          style={{
            borderWidth: 1,
            paddingHorizontal: 16,
            height: 120,
            borderColor: isFocused ? colors.forest : colors.line,
            borderRadius: 8,
            backgroundColor: colors.surface,
            position: 'relative',
          }}
        >
          <Image source={{ uri }} style={{ width: '100%', height: '100%', borderRadius: 6 }} resizeMode="cover" />
          <Pressable
            onPress={onClear}
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              backgroundColor: 'rgba(0,0,0,0.5)',
              borderRadius: 12,
              padding: 4,
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={20} color="white" />
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={onPress}
          onPressIn={() => setIsFocused(true)}
          onPressOut={() => setIsFocused(false)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            paddingHorizontal: 16,
            height: 120,
            borderColor: isFocused ? colors.forest : colors.line,
            borderRadius: 8,
            backgroundColor: colors.surface,
          }}
        >
          <Camera size={20} color={colors.inkSoft} />
          <Text style={[typography.body, { color: colors.inkSoft, marginLeft: 8 }]}>
            Capturer la photo
          </Text>
        </Pressable>
      )}
    </View>
  );
};

export function NewTransactionScreen({ route }: NouvelleTransactionScreenProps) {
  const navigation = useNavigation();
  const { colors, spacing, typography } = useTheme();

  const {
    data: reseaux,
    isLoading: reseauxLoading,
    isError: reseauxError,
    error: reseauxErrorDetails,
  } = useMesReseaux();
  const queryClient = useQueryClient();
  const { verifierSessionOuverte } = useCaisseSession();

  const [typeOperation, setTypeOperation] = useState<TypeOperation>('depot');
  const [telephone, setTelephone] = useState('');
  const [reseauId, setReseauId] = useState('');
  const [montant, setMontant] = useState('0');
  const [note, setNote] = useState('');
  
  // Identité client
  const [isIdentityExpanded, setIsIdentityExpanded] = useState(false);
  const [rectoUri, setRectoUri] = useState<string | null>(null);
  const [versoUri, setVersoUri] = useState<string | null>(null);
  const [cameraVisible, setCameraVisible] = useState(false);
  const [cameraFace, setCameraFace] = useState<'recto' | 'verso'>('recto');
  const [extractionResult, setExtractionResult] = useState<CNIBExtractionResult | null>(null);
  const [fieldStatus, setFieldStatus] = useState<Record<string, FieldStatus>>({});
  const [modifiedFields, setModifiedFields] = useState<Set<string>>(new Set());
  const analysisInProgress = useRef(false);
  const cardScan = useCardScan();

  // Convert ISO date (YYYY-MM-DD) to DD/MM/YYYY format
  const isoToDisplayDate = useCallback((isoDate: string | null): string => {
    if (!isoDate) return '';
    const parsed = dayjs(isoDate);
    if (!parsed.isValid()) return '';
    return parsed.format('DD/MM/YYYY');
  }, []);

  // Convert DD/MM/YYYY display format to API format (YYYY-MM-DD)
  const displayDateToApi = useCallback((displayDate: string): string | undefined => {
    if (!displayDate) return undefined;
    const parsed = dayjs(displayDate, 'DD/MM/YYYY', true);
    if (!parsed.isValid()) return undefined;
    return parsed.format('YYYY-MM-DD');
  }, []);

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

  // Helper text based on field status
  const getFieldHelper = (fieldName: string, status: FieldStatus, alternatives?: string[]): { text: string; variant: 'success' | 'neutral' | 'danger' } | null => {
    if (status === 'doubtful') {
      if (alternatives && alternatives.length > 0) {
        return {
          text: `À vérifier (autres: ${alternatives.join(', ')})`,
          variant: 'danger',
        };
      }
      return { text: 'À vérifier', variant: 'danger' };
    }
    if (status === 'derived') {
      return { text: 'Calculée (délivrance + 10 ans)', variant: 'neutral' };
    }
    if (status === 'missing') {
      return null;
    }
    return null;
  };

  // Update client data without overwriting manually modified fields
  const updateClientData = (newData: Partial<typeof clientData>, newStatus: Record<string, FieldStatus>) => {
    setClientData((prev) => {
      const updated = { ...prev };
      for (const [key, value] of Object.entries(newData)) {
        if (!modifiedFields.has(key)) {
          (updated as any)[key] = value;
        }
      }
      return updated;
    });
    setFieldStatus((prev) => ({ ...prev, ...newStatus }));
  };

  const storeCapture = async (face: 'recto' | 'verso', uri: string) => {
    // Delete old file before setting new one
    if (face === 'recto') {
      await deleteCnibFile(rectoUri);
      setRectoUri(uri);
    } else {
      await deleteCnibFile(versoUri);
      setVersoUri(uri);
    }
    setExtractionResult(null);
    setFieldStatus({});
    setCameraVisible(false);

    // Auto-launch OCR on this face
    await analyzeFace(face, uri);
  };

  const analyzeFace = async (face: 'recto' | 'verso', uri: string) => {
    if (!uri || analysisInProgress.current) return;

    analysisInProgress.current = true;
    try {
      const result = await cardScan.processImage(uri);
      if (!result) return;

      setExtractionResult(result);

      const newStatus: Record<string, FieldStatus> = {
        nom: result.nom.status,
        prenoms: result.prenoms.status,
        dateNaissance: result.dateNaissance.status,
        nationalite: result.nationalite.status,
        numeroPiece: result.numeroPiece.status,
        dateDelivrancePiece: result.dateDelivrance.status,
        dateExpirationPiece: result.dateExpiration.status,
      };

      updateClientData(
        {
          nom: result.nom.value || '',
          prenoms: result.prenoms.value || '',
          dateNaissance: isoToDisplayDate(result.dateNaissance.value),
          nationalite: result.nationalite.value || clientData.nationalite || '',
          typePiece: result.typePiece || '',
          numeroPiece: result.numeroPiece.value || '',
          dateDelivrancePiece: isoToDisplayDate(result.dateDelivrance.value),
          dateExpirationPiece: isoToDisplayDate(result.dateExpiration.value),
        },
        newStatus
      );

      Alert.alert(
        'Analyse terminée',
        'Analyse terminée. Vérifiez les informations pré-remplies.',
        [{ text: 'OK' }]
      );
    } finally {
      analysisInProgress.current = false;
      // Files will be purged automatically after 24h on next app startup
    }
  };

  const openCapture = async (face: 'recto' | 'verso') => {
    const openClassicCamera = () => {
      setCameraFace(face);
      setCameraVisible(true);
    };

    try {
      const result = await scanWithDocumentScanner();
      if (result.cancelled) {
        // Delete any existing file for this face
        if (face === 'recto') {
          await deleteCnibFile(rectoUri);
        } else {
          await deleteCnibFile(versoUri);
        }
        return;
      }
      if (result.error) {
        Alert.alert(
          'Erreur du scanner',
          result.error,
          [
            { text: 'Caméra classique', onPress: openClassicCamera },
            { text: 'Annuler', style: 'cancel' },
          ]
        );
        return;
      }
      if (result.uri) {
        await storeCapture(face, result.uri);
      }
    } catch {
      Alert.alert(
        'Erreur',
        'Le scanner de document n\'est pas disponible. Utilisation de la caméra classique.',
        [{ text: 'OK', onPress: openClassicCamera }]
      );
    }
  };

  const handleAnalyseCard = async () => {
    if (!rectoUri || analysisInProgress.current) return;

    analysisInProgress.current = true;
    try {
      const result = await cardScan.processImage(rectoUri);
      if (!result) return;

      setExtractionResult(result);

      const newStatus: Record<string, FieldStatus> = {
        nom: result.nom.status,
        prenoms: result.prenoms.status,
        dateNaissance: result.dateNaissance.status,
        nationalite: result.nationalite.status,
        numeroPiece: result.numeroPiece.status,
        dateDelivrancePiece: result.dateDelivrance.status,
        dateExpirationPiece: result.dateExpiration.status,
      };

      updateClientData(
        {
          nom: result.nom.value || '',
          prenoms: result.prenoms.value || '',
          dateNaissance: isoToDisplayDate(result.dateNaissance.value),
          nationalite: result.nationalite.value || clientData.nationalite || '',
          typePiece: result.typePiece || '',
          numeroPiece: result.numeroPiece.value || '',
          dateDelivrancePiece: isoToDisplayDate(result.dateDelivrance.value),
          dateExpirationPiece: isoToDisplayDate(result.dateExpiration.value),
        },
        newStatus
      );

      Alert.alert(
        'Analyse terminée',
        'Analyse terminée. Vérifiez les informations pré-remplies.',
        [{ text: 'OK' }]
      );
    } finally {
      analysisInProgress.current = false;
      // Delete CNIB files after extraction (success or failure)
      await deleteCnibFile(rectoUri);
      await deleteCnibFile(versoUri);
    }
  };

  const handleOpenCameraRecto = () => openCapture('recto');
  const handleOpenCameraVerso = () => openCapture('verso');

  // Track when user manually modifies a field
  const handleFieldChange = (field: string, value: string) => {
    setModifiedFields((prev) => new Set([...prev, field]));
    setClientData((prev) => ({ ...prev, [field]: value }));
  };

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
          dateNaissance: isoToDisplayDate(prefillClient.date_naissance),
          nationalite: prefillClient.nationalite || '',
          typePiece: prefillClient.type_piece || '',
          numeroPiece: prefillClient.numero_piece || '',
          dateDelivrancePiece: isoToDisplayDate(prefillClient.date_delivrance_piece),
          dateExpirationPiece: isoToDisplayDate(prefillClient.date_expiration_piece),
          cniRecto: '',
          cniVerso: '',
          motif: '',
        });
      }
    }
  }, [prefillClient, isoToDisplayDate]);

  // Pré-sélectionner un réseau disponible et oublier toute sélection devenue invalide.
  useEffect(() => {
    if (reseaux) {
      if (!reseaux.some((reseau) => reseau.id === reseauId)) {
        const firstReseau = reseaux[0];
        setReseauId(firstReseau?.id ?? '');
        setSelectedReseau(firstReseau ?? null);
      } else {
        setSelectedReseau(reseaux.find((reseau) => reseau.id === reseauId) ?? null);
      }
    }
  }, [reseaux, reseauId]);
  
  // Animation de la section identité
  useEffect(() => {
    Animated.timing(identityHeight.current, {
      toValue: isIdentityExpanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isIdentityExpanded]);

  // Cleanup CNIB files on unmount
  useEffect(() => {
    return () => {
      // Delete CNIB files when leaving the screen
      deleteCnibFile(rectoUri);
      deleteCnibFile(versoUri);
    };
  }, [rectoUri, versoUri]);

  // Lookup client avec debounce
  useEffect(() => {
    const timer = setTimeout(async () => {
      const cleanedPhone = telephone.replace(/\D/g, '');
      if (cleanedPhone.length >= 8) {
        await lookupClient(cleanedPhone);
      }
    }, 400);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [telephone]);
  
  const lookupClient = useCallback(async (phone: string) => {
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
          setClientData((prev) => ({
            ...prev,
            nom: fullClient.nom || '',
            prenoms: fullClient.prenoms || '',
            dateNaissance: isoToDisplayDate(fullClient.date_naissance),
            nationalite: fullClient.nationalite || '',
            typePiece: fullClient.type_piece || '',
            numeroPiece: fullClient.numero_piece || '',
            dateDelivrancePiece: isoToDisplayDate(fullClient.date_delivrance_piece),
            dateExpirationPiece: isoToDisplayDate(fullClient.date_expiration_piece),
          }));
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
  }, [isoToDisplayDate]);
  
  const handleSelectRecentClient = (client: Client) => {
    setTelephone(client.telephone || '');
    setClientInfo(client);
    setClientFound(true);
    if (client.nom) {
      setClientData({
        nom: client.nom || '',
        prenoms: client.prenoms || '',
        dateNaissance: isoToDisplayDate(client.date_naissance),
        nationalite: client.nationalite || '',
        typePiece: client.type_piece || '',
        numeroPiece: client.numero_piece || '',
        dateDelivrancePiece: isoToDisplayDate(client.date_delivrance_piece),
        dateExpirationPiece: isoToDisplayDate(client.date_expiration_piece),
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
    if (reseauxLoading) return;
    if (!reseaux?.length) {
      Alert.alert(
        'Aucun réseau actif',
        'Activez un réseau dans « Mes réseaux » avant de créer une transaction.'
      );
      return;
    }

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
    if (!reseau || !reseau.actif) {
      Alert.alert('Réseau indisponible', 'Sélectionnez un réseau actif de votre compte.');
      return;
    }
    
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
    if (!reseaux?.some((item) => item.id === reseau.id && item.actif)) {
      Alert.alert('Réseau indisponible', 'Ce réseau n’est plus actif ou accessible avec ce compte.');
      return;
    }
    setIsSubmitting(true);
    try {
      await apiClient.post('/transactions', {
        telephone: telephone.replace(/\D/g, ''),
        reseau_id: reseau.id,
        type_operation: typeOperation,
        montant: montantNum,
        note: note || undefined,
        client_confirme: true,
        // Identity fields in snake_case format
        nom: clientData.nom || undefined,
        prenoms: clientData.prenoms || undefined,
        date_naissance: displayDateToApi(clientData.dateNaissance),
        nationalite: clientData.nationalite || undefined,
        type_piece: clientData.typePiece || undefined,
        numero_piece: clientData.numeroPiece || undefined,
        date_delivrance_piece: displayDateToApi(clientData.dateDelivrancePiece),
        date_expiration_piece: displayDateToApi(clientData.dateExpirationPiece),
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['caisse'] }),
        queryClient.invalidateQueries({ queryKey: ['mes-reseaux'] }),
      ]);
      Alert.alert('Succès', 'Transaction réussie !');
      navigation.goBack();
    } catch (error) {
      console.error('Erreur soumission transaction:', error);
      const { status } = extractApiError(error);
      const message = status === 404
        ? 'Le réseau sélectionné est introuvable ou n’est plus actif pour votre compte.'
        : getDisplayErrorMessage(error);
      Alert.alert('Erreur', message);
    } finally {
      setIsSubmitting(false);
      // Delete CNIB files after transaction submission
      await deleteCnibFile(rectoUri);
      await deleteCnibFile(versoUri);
    }
  };
  
  const formatAmount = (amount: string) => {
    const num = parseInt(amount, 10);
    if (isNaN(num)) return '0';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const returnToTransactionsList = () => {
    navigation.dispatch(StackActions.popTo('TransactionsList'));
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Nouvelle Transaction"
        onBack={returnToTransactionsList}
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
            icon={<Smartphone />}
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
            loading={reseauxLoading}
          />
          {reseauxError ? (
            <Text style={[typography.caption, { color: colors.brick, marginTop: spacing.sm }]}>
              {getDisplayErrorMessage(reseauxErrorDetails)}
            </Text>
          ) : !reseauxLoading && !reseaux?.length ? (
            <Text style={[typography.caption, { color: colors.inkSoft, marginTop: spacing.sm }]}>
              Aucun réseau actif. Activez-en un dans « Mes réseaux » pour continuer.
            </Text>
          ) : null}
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
              <View style={styles.photosRow}>
                <PhotoInput
                  label="CNI Recto"
                  uri={rectoUri}
                  onPress={handleOpenCameraRecto}
                  onClear={async () => {
                    await deleteCnibFile(rectoUri);
                    setRectoUri(null);
                    setExtractionResult(null);
                    setFieldStatus({});
                  }}
                />

                <PhotoInput
                  label="CNI Verso"
                  uri={versoUri}
                  onPress={handleOpenCameraVerso}
                  onClear={async () => {
                    await deleteCnibFile(versoUri);
                    setVersoUri(null);
                    setExtractionResult(null);
                    setFieldStatus({});
                  }}
                />
              </View>

              {cardScan.state === 'analysing' && (
                <Text style={[typography.caption, { color: colors.inkSoft, textAlign: 'center', marginTop: 8 }]}>
                  Analyse de la pièce en cours...
                </Text>
              )}

              {!rectoUri && versoUri && (
                <Text style={[typography.caption, { color: colors.inkSoft, textAlign: 'center', marginTop: 8 }]}>
                  Scannez d'abord le recto
                </Text>
              )}


              
              {/* Champs identité */}
              <TextField
                label="Nom"
                placeholder="Nom"
                icon={<User />}
                value={clientData.nom}
                onChangeText={(text) => handleFieldChange('nom', text)}
                helperText={getFieldHelper('nom', fieldStatus.nom || 'missing')?.text}
                helperVariant={getFieldHelper('nom', fieldStatus.nom || 'missing')?.variant}
              />
              <TextField
                label="Prénoms"
                placeholder="Prénoms"
                icon={<User />}
                value={clientData.prenoms}
                onChangeText={(text) => handleFieldChange('prenoms', text)}
                helperText={getFieldHelper('prenoms', fieldStatus.prenoms || 'missing')?.text}
                helperVariant={getFieldHelper('prenoms', fieldStatus.prenoms || 'missing')?.variant}
              />
              <TextField
                label="Date de naissance"
                placeholder="DD/MM/YYYY"
                icon={<Calendar />}
                mask={DATE_MASK}
                value={clientData.dateNaissance}
                onChangeText={(text) => handleFieldChange('dateNaissance', text)}
                helperText={getFieldHelper('dateNaissance', fieldStatus.dateNaissance || 'missing')?.text}
                helperVariant={getFieldHelper('dateNaissance', fieldStatus.dateNaissance || 'missing')?.variant}
              />
              <TextField
                label="Nationalité"
                placeholder="Nationalité"
                icon={<User />}
                value={clientData.nationalite}
                onChangeText={(text) => handleFieldChange('nationalite', text)}
              />
              <TextField
                label="Type de pièce"
                placeholder="CNI, Passeport..."
                icon={<CreditCard />}
                value={clientData.typePiece}
                onChangeText={(text) => handleFieldChange('typePiece', text)}
              />
              <TextField
                label="Numéro de pièce"
                placeholder="Numéro"
                icon={<Hash />}
                value={clientData.numeroPiece}
                onChangeText={(text) => handleFieldChange('numeroPiece', text)}
                helperText={getFieldHelper('numeroPiece', fieldStatus.numeroPiece || 'missing', extractionResult?.numeroPiece.alternatives)?.text}
                helperVariant={getFieldHelper('numeroPiece', fieldStatus.numeroPiece || 'missing', extractionResult?.numeroPiece.alternatives)?.variant}
              />
              <TextField
                label="Date de délivrance"
                placeholder="DD/MM/YYYY"
                icon={<CalendarCheck />}
                mask={DATE_MASK}
                value={clientData.dateDelivrancePiece}
                onChangeText={(text) => handleFieldChange('dateDelivrancePiece', text)}
                helperText={getFieldHelper('dateDelivrancePiece', fieldStatus.dateDelivrancePiece || 'missing')?.text}
                helperVariant={getFieldHelper('dateDelivrancePiece', fieldStatus.dateDelivrancePiece || 'missing')?.variant}
              />
              <TextField
                label="Date d'expiration"
                placeholder="DD/MM/YYYY"
                icon={<Clock />}
                mask={DATE_MASK}
                value={clientData.dateExpirationPiece}
                onChangeText={(text) => handleFieldChange('dateExpirationPiece', text)}
                helperText={getFieldHelper('dateExpirationPiece', fieldStatus.dateExpirationPiece || 'missing')?.text}
                helperVariant={getFieldHelper('dateExpirationPiece', fieldStatus.dateExpirationPiece || 'missing')?.variant}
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
          disabled={isSubmitting || reseauxLoading || !reseaux?.length}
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
            const finalMontantNum = parseInt(montant, 10);
            soumettreTransaction(selectedReseau, finalMontantNum);
          }}
        />
      )}

      {/* Camera modal for CNIB capture */}
      <CNIBCameraScreen
        isVisible={cameraVisible}
        onClose={() => setCameraVisible(false)}
        onCapture={(uri, face) => storeCapture(face, uri)}
        face={cameraFace}
      />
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
  photosRow: {
    flexDirection: 'row',
    gap: 12,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  stickyButton: {
    padding: 16,
    borderTopWidth: 1,
  },
});
