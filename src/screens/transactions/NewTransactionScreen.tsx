import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Text, Pressable, ActivityIndicator, Alert, Image } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { SegmentedToggle } from '../../components/ui/SegmentedToggle';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { PaymentServiceSelector } from '../../components/feature/PaymentServiceSelector';
import { ClientsRecentsChips } from '../../components/ClientsRecentsChips';
import { OuvrirCaisseBottomSheet, ConsentModal } from '../../components/modals';
import { scanWithDocumentScanner } from '../../services/cnib/capture/scanWithDocumentScanner';
import { createCnibScanId } from '../../services/cnib/diagnostics';
import { useMesReseaux } from '../../hooks/useReseaux';
import { useCaisseSession } from '../../hooks/useCaisseSession';
import { useCardScan } from '../../hooks/useCardScan';
import { Client, Reseau } from '../../api/types';
import { Smartphone, User, Calendar, CreditCard, CalendarCheck, Clock, ChevronDown, ChevronUp } from 'lucide-react-native';
import { PHONE_MASK, DATE_MASK } from '../../constants/masks';
import dayjs from 'dayjs';
import apiClient from '../../api/client';
import { CNIBExtractionResult, FieldStatus } from '../../services/cnib/types';
import { deleteCnibFile } from '../../utils/cnibFiles';
import { getDisplayErrorMessage, extractApiError } from '../../utils/apiError';
import { useQueryClient } from '@tanstack/react-query';
import { launchImageLibrary } from 'react-native-image-picker';
import type { TransactionEntryMode } from '../../components/feature/TransactionChoiceModal';

// Constante pour le seuil de confirmation simple
export const SEUIL_CONFIRMATION_SIMPLE = 2000;

type TypeOperation = 'depot' | 'retrait';
type ScanFace = 'recto' | 'verso';
type ScanFeedback = {
  face: ScanFace;
  kind: 'success' | 'error';
  message: string;
};

interface NouvelleTransactionScreenProps {
  route?: {
    params?: {
      mode?: TransactionEntryMode;
      client?: Client;
    };
  };
}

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
  const entryMode: TransactionEntryMode = route?.params?.mode === 'scan' || route?.params?.mode === 'gallery'
    ? route.params.mode
    : 'manual';

  const [typeOperation, setTypeOperation] = useState<TypeOperation>('depot');
  const [telephone, setTelephone] = useState('');
  const [reseauId, setReseauId] = useState('');
  const [montant, setMontant] = useState('');
  const [note, setNote] = useState('');
  
  // Identité client
  const [isIdentityExpanded, setIsIdentityExpanded] = useState(false);
  const [rectoUri, setRectoUri] = useState<string | null>(null);
  const [versoUri, setVersoUri] = useState<string | null>(null);
  const captureUrisRef = useRef<{ recto: string | null; verso: string | null }>({
    recto: null,
    verso: null,
  });
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const selectingFaceRef = useRef(false);
  const scannerBusyRef = useRef(false);
  const initialFlowStartedRef = useRef(false);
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
  const returnToTransactionsList = useCallback(() => {
    navigation.dispatch(StackActions.popTo('TransactionsList'));
  }, [navigation]);

  useEffect(() => {
    screenMountedRef.current = true;
    const activeFaces = activeFaceRef.current;
    return () => {
      screenMountedRef.current = false;
      activeFaces.recto += 1;
      activeFaces.verso += 1;
    };
  }, []);

  useEffect(() => {
    captureUrisRef.current = { recto: rectoUri, verso: versoUri };
  }, [rectoUri, versoUri]);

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
  const scanContextRef = useRef<{
    clientType: string;
    rectoType: CNIBExtractionResult['typePiece'];
  }>({ clientType: '', rectoType: null });
  scanContextRef.current = {
    clientType: clientData.typePiece,
    rectoType: extractionResults.recto?.typePiece ?? null,
  };
  
  // États UI
  const [isSearchingClient, setIsSearchingClient] = useState(false);
  const [clientFound, setClientFound] = useState(false);
  const [clientInfo, setClientInfo] = useState<Client | null>(null);
  const selectedClientPhoneRef = useRef<string | null>(null);
  const clientLookupRequestRef = useRef(0);
  const clientLookupPhoneRef = useRef<string | null>(null);
  const [showCaisseSheet, setShowCaisseSheet] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [selectedReseau, setSelectedReseau] = useState<Reseau | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Animation pour la section identité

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
      await deleteCnibFile(rectoUri, 'storeCapture: replacing old recto');
      setRectoUri(null);
    } else {
      await deleteCnibFile(versoUri, 'storeCapture: replacing old verso');
      setVersoUri(null);
    }
    setExtractionResults((prev) => ({ ...prev, [face]: null }));
    setFieldStatuses((prev) => ({ ...prev, [face]: {} }));
    updateScanFeedback(face, null);
    // Auto-launch OCR on this face
    await analyzeFace(face, uri, scanId);
  };

  const analyzeFace = async (face: ScanFace, uri: string, scanId = createCnibScanId()) => {
    if (!uri) return;
    const requestId = ++activeFaceRef.current[face];
    pendingAnalysisCounts.current[face] += 1;
    setIsAnalyzingImage(true);
    setAnalysingFaces((prev) => ({ ...prev, [face]: true }));
    const analysis = analysisQueue.current.then(async () => {
      try {
        const enteredCardType = scanContextRef.current.clientType.trim().toUpperCase();
        const enteredTypeHint = enteredCardType === 'CNIB'
          ? 'CNIB'
          : enteredCardType.includes('AES')
            ? 'CIB-AES'
            : undefined;
        const typeHint = face === 'verso'
          ? scanContextRef.current.rectoType ?? enteredTypeHint
          : undefined;
        const outcome = await cardScan.processImage(uri, face, scanId, typeHint);
        if (activeFaceRef.current[face] !== requestId) {
          await deleteCnibFile(outcome.thumbnailUri, 'analyzeFace: cancelled request');
          return;
        }
        const previewUri = outcome.thumbnailUri || uri;
        if (face === 'recto') setRectoUri(previewUri);
        else setVersoUri(previewUri);
        const result = outcome.result;
        if (!result) {
            updateScanFeedback(face, { face, kind: 'error', message: outcome.error || `Échec de l’analyse du ${face}.` });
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
        const isPartial = (!result.nom.value && !result.prenoms.value) || !result.numeroPiece.value;
        updateScanFeedback(face, {
          face,
          kind: isPartial ? 'error' : 'success',
          message: isPartial
            ? `Lecture partielle du ${face}. Vérifiez les champs remplis ou refaites la photo.`
            : `Scan du ${face} terminé. Vérifiez les informations préremplies.`,
        });
      } finally {
        pendingAnalysisCounts.current[face] -= 1;
        setIsAnalyzingImage(false);
        setAnalysingFaces((prev) => ({ ...prev, [face]: pendingAnalysisCounts.current[face] > 0 }));
        // Files will be purged automatically after 24h on next app startup
      }
    });
    analysisQueue.current = analysis.then(() => undefined, () => undefined);
    await analysis;
  };

  const openCapture = async (face: ScanFace): Promise<boolean> => {
    if (scannerBusyRef.current) return false;
    scannerBusyRef.current = true;
    updateScanFeedback(face, null);
    const scanId = createCnibScanId();

    try {
      const result = await scanWithDocumentScanner(scanId);
      if (!screenMountedRef.current) {
        await deleteCnibFile(result.uri);
        return false;
      }
      if (result.cancelled) {
        returnToTransactionsList();
        return false;
      }
      if (result.error) {
        updateScanFeedback(face, {
          face,
          kind: 'error',
          message: 'Le scanner documentaire est indisponible.',
        });
        return false;
      }
      if (result.uri) {
        await storeCapture(face, result.uri, scanId);
        return true;
      }
      return false;
    } catch {
      updateScanFeedback(face, {
        face,
        kind: 'error',
        message: 'Le scanner documentaire est indisponible.',
      });
      return false;
    } finally {
      scannerBusyRef.current = false;
    }
  };

  const chooseGalleryImage = async (face: ScanFace): Promise<boolean> => {
    if (selectingFaceRef.current || analysingFaces[face]) return false;
    selectingFaceRef.current = true;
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
        returnToTransactionsList();
        return false;
      }
      const asset = response.assets?.[0];
      if (!screenMountedRef.current) {
        await deleteCnibFile(asset?.uri);
        return false;
      }
      if (response.errorCode || !asset?.uri) {
        updateScanFeedback(face, { face, kind: 'error', message: 'Image illisible ou format non géré. Essayez une autre image.' });
        return false;
      }
      if (asset.type && !asset.type.startsWith('image/')) {
        await deleteCnibFile(asset.uri);
        updateScanFeedback(face, { face, kind: 'error', message: 'Ce format d’image n’est pas pris en charge. Choisissez une autre image.' });
        return false;
      }
      await storeCapture(face, asset.uri);
      return true;
    } catch {
      updateScanFeedback(face, { face, kind: 'error', message: 'Impossible de lire cette image. Réessayez.' });
      return false;
    } finally {
      selectingFaceRef.current = false;
    }
  };

  const captureHandlersRef = useRef({ openCapture, chooseGalleryImage });
  captureHandlersRef.current = { openCapture, chooseGalleryImage };
  const captureFlowRef = useRef<() => Promise<void>>(async () => {});
  captureFlowRef.current = async () => {
    const captureFace = entryMode === 'scan'
      ? captureHandlersRef.current.openCapture
      : captureHandlersRef.current.chooseGalleryImage;
    const rectoCaptured = await captureFace('recto');
    if (!rectoCaptured || !screenMountedRef.current) return;
    await captureFace('verso');
  };

  useEffect(() => {
    if (entryMode === 'manual' || initialFlowStartedRef.current) return;

    const timer = setTimeout(() => {
      if (initialFlowStartedRef.current) return;
      initialFlowStartedRef.current = true;
      captureFlowRef.current();
    }, 350);

    return () => clearTimeout(timer);
  }, [entryMode]);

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

  const fullName = [clientData.prenoms, clientData.nom].filter(Boolean).join(' ').trim();
  const nameWasExtracted = entryMode !== 'manual' && Boolean(
    extractionResults.recto?.nom.value
      || extractionResults.recto?.prenoms.value
      || extractionResults.verso?.nom.value
      || extractionResults.verso?.prenoms.value,
  );
  const documentNumberWasExtracted = entryMode !== 'manual' && Boolean(
    extractionResults.recto?.numeroPiece.value || extractionResults.verso?.numeroPiece.value,
  );

  const handleFullNameChange = (value: string) => {
    setModifiedFields((previous) => new Set([...previous, 'nom', 'prenoms']));
    setClientData((previous) => ({ ...previous, nom: value, prenoms: '' }));
  };

  const prefillClient = route?.params?.client as Client | undefined;

  const selectClient = useCallback((client: Client) => {
    const phone = client.telephone || '';
    const cleanedPhone = phone.replace(/\D/g, '');
    clientLookupRequestRef.current += 1;
    clientLookupPhoneRef.current = cleanedPhone;
    selectedClientPhoneRef.current = cleanedPhone;
    setTelephone(phone);
    setClientInfo(client);
    setClientFound(true);
    setClientData((previous) => ({
      ...previous,
      nom: client.nom || '',
      prenoms: client.prenoms || '',
      dateNaissance: isoToDisplayDate(client.date_naissance),
      nationalite: client.nationalite || '',
      typePiece: client.type_piece || '',
      numeroPiece: client.numero_piece || '',
      dateDelivrancePiece: isoToDisplayDate(client.date_delivrance_piece),
      dateExpirationPiece: isoToDisplayDate(client.date_expiration_piece),
    }));
    setModifiedFields(new Set());
  }, [isoToDisplayDate]);

  useEffect(() => {
    if (prefillClient) selectClient(prefillClient);
  }, [prefillClient, selectClient]);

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
  
  // Keep the other face's preview alive when replacing only one capture.
  useEffect(() => {
    return () => {
      deleteCnibFile(captureUrisRef.current.recto);
      deleteCnibFile(captureUrisRef.current.verso);
    };
  }, []);

  const lookupClient = useCallback(async (phone: string, requestId: number) => {
    if (requestId !== clientLookupRequestRef.current) return;

    try {
      setIsSearchingClient(true);
      const response = await apiClient.get<{ data: { found: boolean; client: Client | null } }>(
        '/clients/lookup',
        { params: { telephone: phone } }
      );

      if (requestId !== clientLookupRequestRef.current) return;

      const { found, client } = response.data.data;
      setClientFound(found);
      setClientInfo(client);
      clientLookupPhoneRef.current = found ? phone : null;

      if (found && client) {
        // Récupérer les infos complètes en arrière-plan
        try {
          const fullResponse = await apiClient.get<{ data: Client }>(`/clients/${client.id}`);
          if (requestId !== clientLookupRequestRef.current) return;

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
          if (requestId !== clientLookupRequestRef.current) return;
          if (__DEV__) console.error('[CNIB] Client profile lookup failed:', error instanceof Error ? error.name : 'UnknownError');
        }
      }
    } catch (error) {
      if (requestId !== clientLookupRequestRef.current) return;
      if (__DEV__) console.error('[CNIB] Client lookup failed:', error instanceof Error ? error.name : 'UnknownError');
      setClientFound(false);
      setClientInfo(null);
    } finally {
      if (requestId === clientLookupRequestRef.current) {
        setIsSearchingClient(false);
      }
    }
  }, [isoToDisplayDate]);

  // Lookup client avec debounce, en ignorant les réponses pour un ancien téléphone.
  useEffect(() => {
    const requestId = clientLookupRequestRef.current;
    const timer = setTimeout(async () => {
      const cleanedPhone = telephone.replace(/\D/g, '');
      if (selectedClientPhoneRef.current !== null) {
        const selectedPhone = selectedClientPhoneRef.current;
        selectedClientPhoneRef.current = null;
        if (cleanedPhone === selectedPhone) return;
      }
      if (cleanedPhone.length >= 8) {
        await lookupClient(cleanedPhone, requestId);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [telephone, lookupClient]);

  const handleTelephoneChange = (value: string) => {
    const cleanedPhone = value.replace(/\D/g, '');
    clientLookupRequestRef.current += 1;
    setIsSearchingClient(false);

    if (clientLookupPhoneRef.current && cleanedPhone !== clientLookupPhoneRef.current) {
      clientLookupPhoneRef.current = null;
      setClientFound(false);
      setClientInfo(null);
      setClientData((previous) => ({
        ...previous,
        nom: '',
        prenoms: '',
        dateNaissance: '',
        nationalite: '',
        typePiece: '',
        numeroPiece: '',
        dateDelivrancePiece: '',
        dateExpirationPiece: '',
      }));
    }

    setTelephone(value);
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
    
    if (!fullName.trim()) {
      Alert.alert('Erreur', 'Le nom du client est requis');
      return;
    }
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
    let sessionOuverte: boolean;
    try {
      sessionOuverte = await verifierSessionOuverte(reseauId);
    } catch (error) {
      Alert.alert(
        'Vérification impossible',
        getDisplayErrorMessage(error) || 'Impossible de vérifier la session de caisse. Réessayez.',
      );
      return;
    }
    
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
      navigation.dispatch(StackActions.popTo('TransactionsList', {
        successToastKey: Date.now(),
        successToastMessage: 'Transaction enregistrée',
      }));
    } catch (error) {
      if (__DEV__) console.error('Transaction submission failed:', error instanceof Error ? error.name : 'UnknownError');
      const { status } = extractApiError(error);
      const message = status === 404
        ? 'Le réseau sélectionné est introuvable ou n’est plus actif pour votre compte.'
        : getDisplayErrorMessage(error);
      Alert.alert('Erreur', message);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const refaireCapture = async () => {
    await Promise.all([
      deleteCnibFile(rectoUri, 'redo identity extraction'),
      deleteCnibFile(versoUri, 'redo identity extraction'),
    ]);
    setRectoUri(null);
    setVersoUri(null);
    setExtractionResults({ recto: null, verso: null });
    setFieldStatuses({ recto: {}, verso: {} });
    setScanFeedbacks({ recto: null, verso: null });
    setClientData((previous) => ({
      ...previous,
      nom: '',
      prenoms: '',
      dateNaissance: '',
      nationalite: '',
      typePiece: '',
      numeroPiece: '',
      dateDelivrancePiece: '',
      dateExpirationPiece: '',
    }));
    setModifiedFields((previous) => {
      const next = new Set(previous);
      [
        'nom',
        'prenoms',
        'dateNaissance',
        'nationalite',
        'typePiece',
        'numeroPiece',
        'dateDelivrancePiece',
        'dateExpirationPiece',
      ].forEach((field) => next.delete(field));
      return next;
    });
    await captureFlowRef.current();
  };

  const scanError = scanFeedbacks.recto?.kind === 'error'
    ? scanFeedbacks.recto.message
    : scanFeedbacks.verso?.kind === 'error'
      ? scanFeedbacks.verso.message
      : null;

  const identitySection = (
    <View style={styles.section}>
      <Text style={[typography.body, styles.sectionTitle, { color: colors.ink }]}>Client</Text>

      {entryMode !== 'manual' && (
        <View style={styles.analysisBanner}>
          {rectoUri || versoUri ? (
            <Image source={{ uri: rectoUri || versoUri || undefined }} style={styles.analysisThumbnail} />
          ) : null}
          <View style={styles.analysisBannerContent}>
            <Text style={[typography.body, styles.analysisTitle]}>
              {entryMode === 'scan' ? 'Pièce analysée' : 'Image analysée'}
            </Text>
            <Text style={[typography.caption, styles.analysisDescription]}>
              Vérifiez les champs extraits, puis complétez la transaction.
            </Text>
            {scanError ? (
              <Text style={[typography.micro, styles.analysisError]}>{scanError}</Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refaire l’analyse de la pièce"
              onPress={refaireCapture}
              style={styles.retryButton}
            >
              <Text style={styles.retryButtonText}>Refaire</Text>
            </Pressable>
          </View>
        </View>
      )}

      <TextField
        label="Nom complet"
        placeholder="Nom et prénoms"
        icon={<User />}
        value={fullName}
        onChangeText={handleFullNameChange}
        extracted={nameWasExtracted}
        badge={nameWasExtracted ? 'Extrait' : undefined}
        inputHeight={48}
        inputRadius={12}
        helperText={getFieldHelper('nom', getCurrentFieldStatus('nom'))?.text}
        helperVariant={getFieldHelper('nom', getCurrentFieldStatus('nom'))?.variant}
      />
      <TextField
        label="N° de pièce"
        placeholder="Numéro de la pièce"
        icon={<CreditCard />}
        value={clientData.numeroPiece}
        onChangeText={(text) => handleFieldChange('numeroPiece', text)}
        extracted={documentNumberWasExtracted}
        badge={documentNumberWasExtracted ? 'Extrait' : undefined}
        inputHeight={48}
        inputRadius={12}
        helperText={getFieldHelper('numeroPiece', getCurrentFieldStatus('numeroPiece'), numeroResult?.numeroPiece.alternatives)?.text}
        helperVariant={getFieldHelper('numeroPiece', getCurrentFieldStatus('numeroPiece'), numeroResult?.numeroPiece.alternatives)?.variant}
      />
      <TextField
        label="Téléphone"
        placeholder="+226 XXX XXX XXX"
        icon={<Smartphone />}
        mask={PHONE_MASK}
        keyboardType="numeric"
        value={telephone}
        onChangeText={handleTelephoneChange}
        inputHeight={48}
        inputRadius={12}
        helperText={
          isSearchingClient
            ? 'Recherche en cours...'
            : clientFound
              ? `Client trouvé: ${clientInfo?.nom} ${clientInfo?.prenoms}`
              : undefined
        }
        helperVariant={clientFound ? 'success' : 'neutral'}
      />
      {entryMode === 'manual' && !telephone.trim() && !clientFound ? (
        <View style={styles.recentClients}>
          <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
            Clients récents
          </Text>
          <ClientsRecentsChips onSelect={selectClient} />
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isIdentityExpanded ? 'Masquer les informations complémentaires' : 'Afficher les informations complémentaires'}
        onPress={() => setIsIdentityExpanded((expanded) => !expanded)}
        style={styles.extraFieldsToggle}
      >
        <Text style={[typography.caption, { color: colors.inkSoft }]}>
          Informations complémentaires (facultatif)
        </Text>
        {isIdentityExpanded
          ? <ChevronUp size={18} color={colors.inkSoft} />
          : <ChevronDown size={18} color={colors.inkSoft} />}
      </Pressable>

      {isIdentityExpanded ? (
        <View style={styles.identityInner}>
          <TextField
            label="Date de naissance"
            placeholder="DD/MM/YYYY"
            icon={<Calendar />}
            mask={DATE_MASK}
            value={clientData.dateNaissance}
            onChangeText={(text) => handleFieldChange('dateNaissance', text)}
            inputHeight={48}
            inputRadius={12}
            helperText={getFieldHelper('dateNaissance', getCurrentFieldStatus('dateNaissance'))?.text}
            helperVariant={getFieldHelper('dateNaissance', getCurrentFieldStatus('dateNaissance'))?.variant}
          />
          <TextField
            label="Nationalité"
            placeholder="Nationalité"
            icon={<User />}
            value={clientData.nationalite}
            onChangeText={(text) => handleFieldChange('nationalite', text)}
            inputHeight={48}
            inputRadius={12}
          />
          <TextField
            label="Type de pièce"
            placeholder="CNI, Passeport..."
            icon={<CreditCard />}
            value={clientData.typePiece}
            onChangeText={(text) => handleFieldChange('typePiece', text)}
            inputHeight={48}
            inputRadius={12}
          />
          <TextField
            label="Date de délivrance"
            placeholder="DD/MM/YYYY"
            icon={<CalendarCheck />}
            mask={DATE_MASK}
            value={clientData.dateDelivrancePiece}
            onChangeText={(text) => handleFieldChange('dateDelivrancePiece', text)}
            inputHeight={48}
            inputRadius={12}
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
            inputHeight={48}
            inputRadius={12}
            helperText={getFieldHelper('dateExpirationPiece', getCurrentFieldStatus('dateExpirationPiece'))?.text}
            helperVariant={getFieldHelper('dateExpirationPiece', getCurrentFieldStatus('dateExpirationPiece'))?.variant}
          />
        </View>
      ) : null}
    </View>
  );

  if (isAnalyzingImage) {
    return (
      <View style={[styles.container, styles.analysisLoading, { backgroundColor: '#F6F7F5' }]}>
        <ActivityIndicator size="large" color="#0E7A4F" />
        <Text style={styles.analysisLoadingText}>Analyse de la pièce…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Nouvelle transaction"
        onBack={returnToTransactionsList}
      />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {identitySection}

        <View style={styles.section}>
          <Text style={[typography.body, styles.identityTitle, { color: colors.ink }]}>
            Transaction
          </Text>
          <View style={styles.toggleContainer}>
            <SegmentedToggle
              options={['Dépôt', 'Retrait']}
              selectedIndex={typeOperation === 'depot' ? 0 : 1}
              onChange={(index) => setTypeOperation(index === 0 ? 'depot' : 'retrait')}
              selectedColors={['#0E7A4F', '#EF4444']}
            />
          </View>
          <TextField
            label="Montant"
            placeholder="0"
            keyboardType="numeric"
            value={montant}
            onChangeText={setMontant}
            suffix="F CFA"
            inputHeight={48}
            inputRadius={12}
          />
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
        
        {/* Note */}
        <View style={styles.section}>
          <TextField
            label="Note (optionnel)"
            placeholder="Ajouter une note..."
            value={note}
            onChangeText={setNote}
          />
        </View>
        
        <View style={{ height: 96 }} />
      </ScrollView>
      
      {/* Bouton Continuer sticky */}
      <View style={[styles.stickyButton, { backgroundColor: colors.surface, borderTopColor: colors.line }]}>
        <Button
          variant="primary"
          label="Valider la transaction"
          onPress={handleContinuer}
          disabled={
            isSubmitting
            || reseauxLoading
            || !reseaux?.length
            || !fullName.trim()
            || !montant.trim()
          }
          iconRight={isSubmitting ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
          style={{
            height: 52,
            borderRadius: 14,
            opacity: !fullName.trim() || !montant.trim() ? 0.45 : 1,
          }}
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
            return soumettreTransaction(selectedReseau, finalMontantNum);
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
  analysisLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  analysisLoadingText: {
    color: '#14201A',
    fontSize: 16,
    fontWeight: '600',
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
  sectionTitle: {
    marginBottom: 14,
    fontWeight: '700',
  },
  identityTitle: {
    fontWeight: '600',
  },
  identityInner: {
    marginTop: 8,
  },
  analysisBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 16,
    borderRadius: 14,
    backgroundColor: '#E3F2EA',
  },
  analysisThumbnail: {
    width: 64,
    height: 64,
    borderRadius: 10,
    marginRight: 12,
  },
  analysisBannerContent: {
    flex: 1,
  },
  analysisTitle: {
    color: '#14201A',
    fontWeight: '700',
  },
  analysisDescription: {
    color: '#5A6660',
    marginTop: 3,
  },
  analysisError: {
    color: '#5A6660',
    marginTop: 4,
  },
  retryButton: {
    alignSelf: 'flex-start',
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 10,
    marginTop: 4,
  },
  retryButtonText: {
    color: '#0E7A4F',
    fontWeight: '700',
  },
  extraFieldsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginTop: 4,
  },
  recentClients: {
    marginBottom: 8,
  },
  stickyButton: {
    padding: 16,
    borderTopWidth: 1,
  },
});
