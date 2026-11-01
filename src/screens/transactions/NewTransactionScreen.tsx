import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Text, Pressable, ActivityIndicator, Animated, Alert, Image, Platform } from 'react-native';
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
import { createCnibScanId } from '../../services/cnib/diagnostics';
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
import { launchImageLibrary } from 'react-native-image-picker';

// Constante pour le seuil de confirmation simple
export const SEUIL_CONFIRMATION_SIMPLE = 2000;

type TypeOperation = 'depot' | 'retrait';
type ScanFace = 'recto' | 'verso';
type ScanFeedback = {
  face: ScanFace;
  kind: 'success' | 'error';
  message: string;
  showCameraFallback?: boolean;
  showScannerFallback?: boolean;
};

interface NouvelleTransactionScreenProps {
  route?: any;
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
            onPress={onPress}
            style={{ position: 'absolute', left: 8, bottom: 8, backgroundColor: 'rgba(0,0,0,0.58)', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 }}
          >
            <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>Remplacer</Text>
          </Pressable>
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
  const [cameraScanId, setCameraScanId] = useState('');
  const [selectingFace, setSelectingFace] = useState<ScanFace | null>(null);
  const selectingFaceRef = useRef(false);
  const scannerBusyRef = useRef(false);
  const sourceAlertOpenRef = useRef(false);
  const captureSource = useRef<Record<ScanFace, 'scanner' | 'gallery'>>({ recto: 'scanner', verso: 'scanner' });
  const activeFaceRef = useRef<Record<ScanFace, number>>({ recto: 0, verso: 0 });
  const screenMountedRef = useRef(true);
  const [scanFeedbacks, setScanFeedbacks] = useState<Record<ScanFace, ScanFeedback | null>>({
    recto: null,
    verso: null,
  });
  const [analysingFaces, setAnalysingFaces] = useState<Record<ScanFace, boolean>>({ recto: false, verso: false });
  const [extractionResults, setExtractionResults] = useState<Record<ScanFace, CNIBExtractionResult | null>>({
    recto: null,
    verso: null,
  });
  const [fieldStatuses, setFieldStatuses] = useState<Record<ScanFace, Record<string, FieldStatus>>>({
    recto: {},
    verso: {},
  });
  const [modifiedFields, setModifiedFields] = useState<Set<string>>(new Set());
  const analysisQueue = useRef<Promise<void>>(Promise.resolve());
  const pendingAnalysisCounts = useRef<Record<ScanFace, number>>({ recto: 0, verso: 0 });
  const cardScan = useCardScan();

  useEffect(() => {
    screenMountedRef.current = true;
    const activeFaces = activeFaceRef.current;
    return () => {
      screenMountedRef.current = false;
      activeFaces.recto += 1;
      activeFaces.verso += 1;
    };
  }, []);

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
  const updateClientData = (face: ScanFace, newData: Partial<typeof clientData>, newStatus: Record<string, FieldStatus>) => {
    setClientData((prev) => {
      const updated = { ...prev };
      for (const [key, value] of Object.entries(newData)) {
        if (!modifiedFields.has(key)) {
          (updated as any)[key] = value;
        }
      }
      return updated;
    });
    setFieldStatuses((prev) => ({ ...prev, [face]: newStatus }));
  };

  const updateScanFeedback = (face: ScanFace, feedback: ScanFeedback | null) => {
    setScanFeedbacks((prev) => ({ ...prev, [face]: feedback }));
  };

  const storeCapture = async (face: ScanFace, uri: string, scanId = createCnibScanId()) => {
    // Delete old file before setting new one
    if (face === 'recto') {
      await deleteCnibFile(rectoUri);
      setRectoUri(null);
    } else {
      await deleteCnibFile(versoUri);
      setVersoUri(null);
    }
    setExtractionResults((prev) => ({ ...prev, [face]: null }));
    setFieldStatuses((prev) => ({ ...prev, [face]: {} }));
    updateScanFeedback(face, null);
    setCameraVisible(false);

    // Auto-launch OCR on this face
    await analyzeFace(face, uri, scanId);
  };

  const analyzeFace = async (face: ScanFace, uri: string, scanId = createCnibScanId()) => {
    if (!uri) return;
    const requestId = ++activeFaceRef.current[face];
    pendingAnalysisCounts.current[face] += 1;
    setAnalysingFaces((prev) => ({ ...prev, [face]: true }));
    const analysis = analysisQueue.current.then(async () => {
      try {
        const outcome = await cardScan.processImage(uri, face, scanId);
        if (activeFaceRef.current[face] !== requestId) {
          await deleteCnibFile(outcome.thumbnailUri);
          return;
        }
        const previewUri = outcome.thumbnailUri || (Platform.OS === 'android' ? null : uri);
        if (face === 'recto') setRectoUri(previewUri);
        else setVersoUri(previewUri);
        const result = outcome.result;
        if (!result) {
          const galleryHint = captureSource.current[face] === 'gallery' ? ' Réessayez avec le scanner pour recadrer la carte.' : '';
          updateScanFeedback(face, { face, kind: 'error', message: `${outcome.error || `Échec de l’analyse du ${face}.`}${galleryHint}`, showScannerFallback: captureSource.current[face] === 'gallery' });
          return;
        }

        setExtractionResults((prev) => ({ ...prev, [face]: result }));

        const newStatus: Record<string, FieldStatus> = {
          nom: result.nom.status,
          prenoms: result.prenoms.status,
          dateNaissance: result.dateNaissance.status,
          nationalite: result.nationalite.status,
          numeroPiece: result.numeroPiece.status,
          dateDelivrancePiece: result.dateDelivrance.status,
          dateExpirationPiece: result.dateExpiration.status,
        };

        const extractedData: Partial<typeof clientData> = {};
        if (result.nom.value) extractedData.nom = result.nom.value;
        if (result.prenoms.value) extractedData.prenoms = result.prenoms.value;
        if (result.dateNaissance.value) extractedData.dateNaissance = isoToDisplayDate(result.dateNaissance.value);
        if (result.nationalite.value) extractedData.nationalite = result.nationalite.value;
        if (result.typePiece) extractedData.typePiece = result.typePiece;
        if (result.numeroPiece.value) extractedData.numeroPiece = result.numeroPiece.value;
        if (result.dateDelivrance.value) extractedData.dateDelivrancePiece = isoToDisplayDate(result.dateDelivrance.value);
        if (result.dateExpiration.value) extractedData.dateExpirationPiece = isoToDisplayDate(result.dateExpiration.value);
        updateClientData(face, extractedData, newStatus);
        updateScanFeedback(face, {
          face,
          kind: 'success',
          message: `Scan du ${face} terminé. Vérifiez les informations préremplies.`,
        });
      } finally {
        pendingAnalysisCounts.current[face] -= 1;
        setAnalysingFaces((prev) => ({ ...prev, [face]: pendingAnalysisCounts.current[face] > 0 }));
        // Files will be purged automatically after 24h on next app startup
      }
    });
    analysisQueue.current = analysis.then(() => undefined, () => undefined);
    await analysis;
  };

  const openCapture = async (face: ScanFace) => {
    if (scannerBusyRef.current) return;
    scannerBusyRef.current = true;
    captureSource.current[face] = 'scanner';
    updateScanFeedback(face, null);
    const scanId = createCnibScanId();
    setCameraScanId(scanId);

    try {
      const result = await scanWithDocumentScanner(scanId);
      if (!screenMountedRef.current) {
        await deleteCnibFile(result.uri);
        return;
      }
      if (result.cancelled) {
        updateScanFeedback(face, { face, kind: 'error', message: 'Scan annulé. Vous pouvez réessayer ou saisir les informations manuellement.' });
        return;
      }
      if (result.error) {
        updateScanFeedback(face, {
          face,
          kind: 'error',
          message: 'Le scanner documentaire est indisponible.',
          showCameraFallback: true,
        });
        return;
      }
      if (result.uri) {
        await storeCapture(face, result.uri, scanId);
      }
    } catch {
      updateScanFeedback(face, {
        face,
        kind: 'error',
        message: 'Le scanner documentaire est indisponible.',
        showCameraFallback: true,
      });
    } finally {
      scannerBusyRef.current = false;
    }
  };

  const chooseGalleryImage = async (face: ScanFace) => {
    if (selectingFaceRef.current || analysingFaces[face]) return;
    selectingFaceRef.current = true;
    setSelectingFace(face);
    updateScanFeedback(face, null);
    try {
      const response = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        includeBase64: false,
        includeExtra: false,
        quality: 1,
        assetRepresentationMode: 'current',
      });
      if (response.didCancel) {
        updateScanFeedback(face, { face, kind: 'error', message: 'Sélection annulée. Vous pouvez saisir les informations manuellement.' });
        return;
      }
      const asset = response.assets?.[0];
      if (!screenMountedRef.current) {
        await deleteCnibFile(asset?.uri);
        return;
      }
      if (response.errorCode || !asset?.uri) {
        updateScanFeedback(face, { face, kind: 'error', message: 'Image illisible ou format non géré. Essayez une autre image ou utilisez le scanner.' , showCameraFallback: true });
        return;
      }
      if (!asset.type?.startsWith('image/')) {
        await deleteCnibFile(asset.uri);
        updateScanFeedback(face, { face, kind: 'error', message: 'Ce format d’image n’est pas pris en charge. Choisissez une autre image ou utilisez le scanner.', showCameraFallback: true });
        return;
      }
      captureSource.current[face] = 'gallery';
      await storeCapture(face, asset.uri);
    } catch {
      updateScanFeedback(face, { face, kind: 'error', message: 'Impossible de lire cette image. Réessayez ou utilisez le scanner.', showCameraFallback: true });
    } finally {
      selectingFaceRef.current = false;
      setSelectingFace(null);
    }
  };

  const openFaceSourceChoice = (face: ScanFace) => {
    if (analysingFaces[face] || selectingFaceRef.current || scannerBusyRef.current || sourceAlertOpenRef.current) return;
    sourceAlertOpenRef.current = true;
    Alert.alert(`CNI ${face}`, 'Choisissez une source pour cette face.', [
      { text: 'Scanner', onPress: () => { sourceAlertOpenRef.current = false; openCapture(face); } },
      { text: 'Choisir dans la galerie', onPress: () => { sourceAlertOpenRef.current = false; chooseGalleryImage(face); } },
      { text: 'Annuler', style: 'cancel', onPress: () => { sourceAlertOpenRef.current = false; } },
    ], { cancelable: true, onDismiss: () => { sourceAlertOpenRef.current = false; } });
  };

  // Track when user manually modifies a field
  const handleFieldChange = (field: string, value: string) => {
    setModifiedFields((prev) => new Set([...prev, field]));
    setClientData((prev) => ({ ...prev, [field]: value }));
  };

  const getCurrentFieldStatus = (field: string): FieldStatus => {
    const rectoStatus = fieldStatuses.recto[field];
    const versoStatus = fieldStatuses.verso[field];
    if (rectoStatus && rectoStatus !== 'missing') return rectoStatus;
    return versoStatus || rectoStatus || 'missing';
  };

  const numeroResult = extractionResults.recto?.numeroPiece.value
    ? extractionResults.recto
    : extractionResults.verso?.numeroPiece.value
      ? extractionResults.verso
      : extractionResults.recto || extractionResults.verso;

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
          if (__DEV__) console.info('[CNIB] Client profile lookup completed');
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
          if (__DEV__) console.error('[CNIB] Client profile lookup failed:', error instanceof Error ? error.name : 'UnknownError');
        }
      }
    } catch (error) {
      if (__DEV__) console.error('[CNIB] Client lookup failed:', error instanceof Error ? error.name : 'UnknownError');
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
      if (__DEV__) console.error('Transaction submission failed:', error instanceof Error ? error.name : 'UnknownError');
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
      setRectoUri(null);
      setVersoUri(null);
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
                  onPress={() => openFaceSourceChoice('recto')}
                  onClear={async () => {
                    activeFaceRef.current.recto += 1;
                    await deleteCnibFile(rectoUri);
                    setRectoUri(null);
                    setExtractionResults((prev) => ({ ...prev, recto: null }));
                    setFieldStatuses((prev) => ({ ...prev, recto: {} }));
                    updateScanFeedback('recto', null);
                  }}
                />

                <PhotoInput
                  label="CNI Verso"
                  uri={versoUri}
                  onPress={() => openFaceSourceChoice('verso')}
                  onClear={async () => {
                    activeFaceRef.current.verso += 1;
                    await deleteCnibFile(versoUri);
                    setVersoUri(null);
                    setExtractionResults((prev) => ({ ...prev, verso: null }));
                    setFieldStatuses((prev) => ({ ...prev, verso: {} }));
                    updateScanFeedback('verso', null);
                  }}
                />
              </View>

              {(['recto', 'verso'] as const).map((face) => {
                const feedback = scanFeedbacks[face];
                if (!feedback) return null;
                return (
                  <View
                    key={face}
                    accessibilityRole="alert"
                    style={{
                      marginTop: 8,
                      padding: 12,
                      borderRadius: 10,
                      backgroundColor: feedback.kind === 'success' ? colors.mint : colors.brickSoft,
                    }}
                  >
                    <Text
                      style={[
                        typography.caption,
                        { color: feedback.kind === 'success' ? colors.forest : colors.brick },
                      ]}
                    >
                      {feedback.message}
                    </Text>
                    {feedback.showCameraFallback && (
                      <Pressable
                        onPress={() => {
                          setCameraFace(face);
                          setCameraVisible(true);
                        }}
                        style={{ marginTop: 8, alignSelf: 'flex-start' }}
                      >
                        <Text style={[typography.caption, { color: colors.forest, fontWeight: '600' }]}>
                          Utiliser la caméra
                        </Text>
                      </Pressable>
                    )}
                    {feedback.showScannerFallback && (
                      <Pressable onPress={() => openCapture(face)} style={{ marginTop: 8, alignSelf: 'flex-start' }}>
                        <Text style={[typography.caption, { color: colors.forest, fontWeight: '600' }]}>Réessayer avec le scanner</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}

              {(analysingFaces.recto || analysingFaces.verso) && (
                <Text style={[typography.caption, { color: colors.inkSoft, textAlign: 'center', marginTop: 8 }]}>
                  Analyse du {analysingFaces.recto && analysingFaces.verso ? 'recto et du verso' : analysingFaces.recto ? 'recto' : 'verso'} en cours...
                </Text>
              )}

              {selectingFace && (
                <Text style={[typography.caption, { color: colors.inkSoft, textAlign: 'center', marginTop: 8 }]}>
                  Ouverture de la galerie pour le {selectingFace}...
                </Text>
              )}

              {/* Champs identité */}
              <TextField
                label="Nom"
                placeholder="Nom"
                icon={<User />}
                value={clientData.nom}
                onChangeText={(text) => handleFieldChange('nom', text)}
                helperText={getFieldHelper('nom', getCurrentFieldStatus('nom'))?.text}
                helperVariant={getFieldHelper('nom', getCurrentFieldStatus('nom'))?.variant}
              />
              <TextField
                label="Prénoms"
                placeholder="Prénoms"
                icon={<User />}
                value={clientData.prenoms}
                onChangeText={(text) => handleFieldChange('prenoms', text)}
                helperText={getFieldHelper('prenoms', getCurrentFieldStatus('prenoms'))?.text}
                helperVariant={getFieldHelper('prenoms', getCurrentFieldStatus('prenoms'))?.variant}
              />
              <TextField
                label="Date de naissance"
                placeholder="DD/MM/YYYY"
                icon={<Calendar />}
                mask={DATE_MASK}
                value={clientData.dateNaissance}
                onChangeText={(text) => handleFieldChange('dateNaissance', text)}
                helperText={getFieldHelper('dateNaissance', getCurrentFieldStatus('dateNaissance'))?.text}
                helperVariant={getFieldHelper('dateNaissance', getCurrentFieldStatus('dateNaissance'))?.variant}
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
                helperText={getFieldHelper('numeroPiece', getCurrentFieldStatus('numeroPiece'), numeroResult?.numeroPiece.alternatives)?.text}
                helperVariant={getFieldHelper('numeroPiece', getCurrentFieldStatus('numeroPiece'), numeroResult?.numeroPiece.alternatives)?.variant}
              />
              <TextField
                label="Date de délivrance"
                placeholder="DD/MM/YYYY"
                icon={<CalendarCheck />}
                mask={DATE_MASK}
                value={clientData.dateDelivrancePiece}
                onChangeText={(text) => handleFieldChange('dateDelivrancePiece', text)}
                helperText={getFieldHelper('dateDelivrancePiece', getCurrentFieldStatus('dateDelivrancePiece'))?.text}
                helperVariant={getFieldHelper('dateDelivrancePiece', getCurrentFieldStatus('dateDelivrancePiece'))?.variant}
              />
              <TextField
                label="Date d'expiration"
                placeholder="DD/MM/YYYY"
                icon={<Clock />}
                mask={DATE_MASK}
                value={clientData.dateExpirationPiece}
                onChangeText={(text) => handleFieldChange('dateExpirationPiece', text)}
                helperText={getFieldHelper('dateExpirationPiece', getCurrentFieldStatus('dateExpirationPiece'))?.text}
                helperVariant={getFieldHelper('dateExpirationPiece', getCurrentFieldStatus('dateExpirationPiece'))?.variant}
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
        onCapture={(uri, face) => storeCapture(face, uri, cameraScanId)}
        onError={(message) => updateScanFeedback(cameraFace, { face: cameraFace, kind: 'error', message })}
        face={cameraFace}
        diagnosticScanId={cameraScanId}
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
