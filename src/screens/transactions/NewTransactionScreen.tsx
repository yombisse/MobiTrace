import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, SafeAreaView, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { SegmentedToggle } from '../../components/ui/SegmentedToggle';
import { SectionHeader } from '../../components/layout/SectionHeader';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { Banner } from '../../components/ui/Banner';
import { PaymentServiceSelector, AmountInput, CNIBPhotoPicker } from '../../components/feature';
import { useReseaux } from '../../hooks/useReseaux';
import { useClientLookup } from '../../hooks/useClientLookup';
import { useCreateTransaction } from '../../hooks/useCreateTransaction';
import { useUpdateTransaction } from '../../hooks/useUpdateTransaction';
import { useCancelTransaction } from '../../hooks/useCancelTransaction';
import { Phone, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { PHONE_MASK } from '../../constants/masks';
import { Transaction, Client } from '../../api/types';
import { scanCNIB } from '../../api/clients';

interface Reseau {
  id: string;
  nom: string;
  code: string;
}

interface FormData {
  typeOperation: 'depot' | 'retrait';
  reseauId: string;
  montant: string;
  telephone: string;
  nom: string;
  prenoms: string;
  dateNaissance: string;
  nationalite: string;
  typePiece: string;
  numeroPiece: string;
  dateDelivrancePiece: string;
  dateExpirationPiece: string;
  cniRecto: string;
  cniVerso: string;
  soldeApresOperation: string;
  note: string;
  motif: string;
}

type ScreenMode = 'create' | 'edit' | 'cancel';

export function NewTransactionScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors, spacing, typography } = useTheme();
  
  // Detect mode from route params
  const params = route.params as any;
  const mode: ScreenMode = params?.mode || 'create';
  const existingTransaction = params?.transaction as Transaction | undefined;
  const prefillClient = params?.client as Client | undefined;
  
  const [typeOperation, setTypeOperation] = useState<'depot' | 'retrait'>('depot');
  const [genericError, setGenericError] = useState<string | null>(null);
  const [rectoUri, setRectoUri] = useState<string | null>(null);
  const [versoUri, setVersoUri] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);

  const { data: reseaux, isLoading: reseauxLoading, refetch: refetchReseaux } = useReseaux();
  const { mutate: createMutate, isPending: createPending } = useCreateTransaction();
  const { mutate: updateMutate, isPending: updatePending } = useUpdateTransaction();
  const { mutate: cancelMutate, isPending: cancelPending } = useCancelTransaction();

  const isPending = createPending || updatePending || cancelPending;

  const [telephoneValue, setTelephoneValue] = useState(prefillClient?.telephone || existingTransaction?.client?.telephone || '');

  const {
    control,
    watch,
    setValue,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormData>({
    mode: 'onChange',
    defaultValues: {
      typeOperation: existingTransaction?.type_operation || 'depot',
      reseauId: existingTransaction?.reseau?.id || '',
      montant: existingTransaction ? String(parseFloat(String(existingTransaction.montant).replace(/\s/g, '').replace(',', '.'))) : '',
      telephone: telephoneValue,
      nom: prefillClient?.nom || existingTransaction?.client?.nom || '',
      prenoms: prefillClient?.prenoms || existingTransaction?.client?.prenoms || '',
      dateNaissance: '',
      nationalite: '',
      typePiece: '',
      numeroPiece: '',
      dateDelivrancePiece: '',
      dateExpirationPiece: '',
      cniRecto: '',
      cniVerso: '',
      soldeApresOperation: existingTransaction?.solde_apres_operation ? String(parseFloat(String(existingTransaction.solde_apres_operation).replace(/\s/g, '').replace(',', '.'))) : '',
      note: existingTransaction?.note || '',
      motif: '',
    },
  });

  // Set initial type operation based on existing transaction
  useEffect(() => {
    if (existingTransaction) {
      setTypeOperation(existingTransaction.type_operation);
    }
  }, [existingTransaction]);

  const telephone = watch('telephone');
  const nom = watch('nom');
  const prenoms = watch('prenoms');
  const reseauId = watch('reseauId');
  const montant = watch('montant');
  const solde = watch('soldeApresOperation');
  const note = watch('note');

  const { data: clientLookup, isLoading: clientLookupLoading } = useClientLookup(telephoneValue);

  // Pré-remplissage silencieux des champs quand client trouvé
  useEffect(() => {
    console.log('Client lookup data:', clientLookup);
    console.log('Telephone value:', telephone);
    if (clientLookup?.found && clientLookup.client) {
      console.log('Client found, prefilling fields:', clientLookup.client);
      setValue('nom', clientLookup.client.nom || '');
      setValue('prenoms', clientLookup.client.prenoms || '');
      setValue('dateNaissance', clientLookup.client.date_naissance || '');
      setValue('nationalite', clientLookup.client.nationalite || '');
      setValue('typePiece', clientLookup.client.type_piece || '');
      setValue('numeroPiece', clientLookup.client.numero_piece || '');
      setValue('dateDelivrancePiece', clientLookup.client.date_delivrance_piece || '');
      setValue('dateExpirationPiece', clientLookup.client.date_expiration_piece || '');
    }
  }, [clientLookup, setValue]);

  // Réinitialiser le formulaire quand le client pré-rempli change
  useEffect(() => {
    if (prefillClient) {
      setValue('telephone', prefillClient.telephone || '');
      setValue('nom', prefillClient.nom || '');
      setValue('prenoms', prefillClient.prenoms || '');
    }
  }, [prefillClient, setValue]);

  const handleScanCNIB = async () => {
    if (!rectoUri || !versoUri) {
      Alert.alert('Erreur', 'Veuillez capturer le recto et le verso de la CNI');
      return;
    }

    setIsScanning(true);
    setGenericError(null);

    try {
      const result = await scanCNIB({ recto: rectoUri, verso: versoUri });

      if (result.success && result.data) {
        const data = result.data;

        // Préremplir les champs avec les données extraites
        if (data.nom) setValue('nom', data.nom);
        if (data.prenoms) setValue('prenoms', data.prenoms);
        if (data.date_naissance) setValue('dateNaissance', data.date_naissance);
        if (data.nationalite) setValue('nationalite', data.nationalite);
        if (data.type_piece) setValue('typePiece', data.type_piece);
        if (data.numero_piece) setValue('numeroPiece', data.numero_piece);
        if (data.date_delivrance_piece) setValue('dateDelivrancePiece', data.date_delivrance_piece);
        if (data.date_expiration_piece) setValue('dateExpirationPiece', data.date_expiration_piece);

        // Stocker les URIs dans le formulaire
        setValue('cniRecto', rectoUri);
        setValue('cniVerso', versoUri);

        setScanSuccess(true);
        Alert.alert(
          'Succès',
          'Informations extraites de la pièce. Vérifiez-les avant de continuer.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Erreur', 'Impossible d\'extraire les informations de la pièce');
      }
    } catch (error: any) {
      console.error('Scan CNIB error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Erreur lors du scan';
      setGenericError(errorMessage);
      Alert.alert(
        'Erreur de scan',
        errorMessage + '\n\nCertaines informations n\'ont pas pu être lues. Vérifiez et complétez les champs manuellement.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsScanning(false);
    }
  };

  const formatAmount = (amount: number | string | null | undefined): string => {
    if (amount === null || amount === undefined) return '0 FCFA';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '0 FCFA';
    return Math.abs(numAmount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' FCFA';
  };

  const handleSubmit = () => {
    console.log('handleSubmit called, mode:', mode);
    setGenericError(null);

    if (mode === 'create') {
      // Valider le formulaire avant d'ouvrir le récapitulatif
      const hasTelephone = telephone.replace(/\D/g, '').length >= 8;
      const hasReseauId = watch('reseauId') !== '';
      const montantNum = parseInt(watch('montant') || '0', 10);
      const hasValidAmount = montantNum > 0;

      console.log('Validation:', { hasTelephone, hasReseauId, hasValidAmount });

      if (!hasTelephone) {
        setError('telephone', { type: 'manual', message: 'Le numéro de téléphone est requis' });
        return;
      }
      if (!hasReseauId) {
        setError('reseauId', { type: 'manual', message: 'Le réseau est requis' });
        return;
      }
      if (!hasValidAmount) {
        setError('montant', { type: 'manual', message: 'Le montant doit être supérieur à 0' });
        return;
      }

      // Naviguer vers l'écran de consentement
      console.log('Form valid, navigating to ConsentScreen');
      
      // Trouver les données du réseau
      const selectedReseau = reseaux?.find(r => r.id === reseauId);
      
      (navigation.navigate as any)('Consent', {
        typeOperation,
        montant,
        telephone,
        nom,
        prenoms,
        dateNaissance: watch('dateNaissance'),
        nationalite: watch('nationalite'),
        typePiece: watch('typePiece'),
        numeroPiece: watch('numeroPiece'),
        dateDelivrancePiece: watch('dateDelivrancePiece'),
        dateExpirationPiece: watch('dateExpirationPiece'),
        cniRecto: rectoUri || undefined,
        cniVerso: versoUri || undefined,
        reseauId,
        solde,
        note,
        reseau: selectedReseau,
      });
    } else if (mode === 'edit' && existingTransaction) {
      updateMutate(
        {
          transactionId: existingTransaction.id,
          data: {
            montant: Number(montant),
            solde_apres_operation: solde ? Number(solde) : undefined,
            note: note || undefined,
            motif: note, // Using note as motif for now
          },
        },
        {
          onSuccess: (data) => {
            const clientName = `${data.client?.prenoms ?? ''} ${data.client?.nom ?? ''}`.trim() || data.client?.telephone || 'Client';
            const montantNum = typeof data.montant === 'string'
              ? parseFloat(data.montant)
              : data.montant;
            // Navigate back after success
            setTimeout(() => {
              navigation.goBack();
            }, 2000);
          },
          onError: (error: any) => {
            setGenericError('Une erreur est survenue lors de la modification.');
          },
        }
      );
    } else if (mode === 'cancel' && existingTransaction) {
      cancelMutate(
        {
          transactionId: existingTransaction.id,
          data: {
            motif: note,
          },
        },
        {
          onSuccess: (data) => {
            const clientName = `${data.client?.prenoms ?? ''} ${data.client?.nom ?? ''}`.trim() || data.client?.telephone || 'Client';
            const montantNum = typeof data.montant === 'string'
              ? parseFloat(data.montant)
              : data.montant;
          },
          onError: (error: any) => {
            setGenericError('Une erreur est survenue lors de l\'annulation.');
          },
        }
      );
    }
  };

  const handleViewDetail = () => {
    if (existingTransaction) {
      (navigation.navigate as any)('TransactionDetail', {
        transactionId: existingTransaction.id,
      });
    }
  };

  const handleBack = () => {
    console.log('handleBack called, mode:', mode, 'prefillClient:', prefillClient);
    navigation.goBack();
  };

  const handleNewTransaction = () => {
    reset();
    setTypeOperation('depot');
  };

  const getScreenTitle = () => {
    switch (mode) {
      case 'edit':
        return 'Modifier la transaction';
      case 'cancel':
        return 'Annuler la transaction';
      default:
        return 'Nouvelle Transaction';
    }
  };

  const getButtonLabel = () => {
    switch (mode) {
      case 'edit':
        return 'Confirmer la modification';
      case 'cancel':
        return 'Confirmer l\'annulation';
      default:
        return typeOperation === 'depot' ? "Confirmer le Dépôt" : "Confirmer le Retrait";
    }
  };

  const tabs = ['Dépôt', 'Retrait'];
  const activeTab = typeOperation === 'depot' ? 0 : 1;

  const isFormValid = () => {
    if (mode === 'create') {
      const hasTelephone = telephone.replace(/\D/g, '').length >= 8;
      const hasReseauId = watch('reseauId') !== '';
      const montantNum = parseInt(watch('montant') || '0', 10);
      const hasValidAmount = montantNum > 0;
      return hasTelephone && hasReseauId && hasValidAmount;
    } else if (mode === 'edit') {
      const montantNum = parseInt(watch('montant') || '0', 10);
      const hasValidAmount = montantNum > 0;
      const hasMotif = note.trim().length > 0;
      return hasValidAmount && hasMotif;
    } else if (mode === 'cancel') {
      const hasMotif = note.trim().length > 0;
      return hasMotif;
    }
    return false;
  };

  return (
    <SafeAreaView style={[NewTransactionScreenStyles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title={getScreenTitle()}
        onBack={handleBack}
      />

      <ScrollView
        style={NewTransactionScreenStyles.scrollView}
        contentContainerStyle={[NewTransactionScreenStyles.scrollContent, { paddingHorizontal: spacing.md }]}
        keyboardShouldPersistTaps="handled"
      >
        {mode === 'create' && (
          <View style={NewTransactionScreenStyles.toggleContainer}>
            <SegmentedToggle
              options={tabs}
              selectedIndex={activeTab}
              onChange={(index) => {
                const newType = index === 0 ? 'depot' : 'retrait';
                setTypeOperation(newType);
                setValue('typeOperation', newType);
              }}
            />
          </View>
        )}

        {(mode === 'create' || mode === 'edit') && (
          <View style={[NewTransactionScreenStyles.modernCard, { backgroundColor: colors.surface }]}>
            {mode === 'create' && (
              <Controller
                name="reseauId"
                control={control}
                rules={{ required: 'Le réseau est requis' }}
                render={({ field }) => (
                  <View>
                    <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.sm, marginLeft: spacing.xs }]}>
                      Service de paiement
                    </Text>
                    <PaymentServiceSelector
                      reseaux={reseaux || []}
                      selectedId={field.value}
                      onSelect={field.onChange}
                      loading={reseauxLoading}
                      onReseauCreated={() => refetchReseaux()}
                    />
                    {errors.reseauId && (
                      <View style={[NewTransactionScreenStyles.errorRow, { marginTop: spacing.sm }]}>
                        <AlertCircle size={14} color={colors.brick} />
                        <Text style={[typography.micro, { color: colors.brick, marginLeft: spacing.xs }]}>
                          {errors.reseauId.message}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              />
            )}

            {mode === 'edit' && existingTransaction?.reseau && (
              <View style={{ marginBottom: spacing.md }}>
                <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.sm, marginLeft: spacing.xs }]}>
                  Service de paiement
                </Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {existingTransaction.reseau.nom}
                </Text>
              </View>
            )}

            <Controller
              name="montant"
              control={control}
              rules={{
                required: 'Le montant est requis',
                validate: (value) => {
                  const numValue = parseInt(value || '0', 10);
                  return numValue > 0 || 'Le montant doit être supérieur à 0';
                },
              }}
              render={({ field }) => (
                <View style={[NewTransactionScreenStyles.amountSection, { marginTop: mode === 'edit' ? 0 : spacing.lg }]}>
                  <AmountInput
                    value={field.value}
                    onChangeText={field.onChange}
                  />
                  {errors.montant && (
                    <View style={[NewTransactionScreenStyles.errorRow, { marginTop: spacing.sm }]}>
                      <AlertCircle size={14} color={colors.brick} />
                      <Text style={[typography.micro, { color: colors.brick, marginLeft: spacing.xs }]}>
                        {errors.montant.message}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            />
          </View>
        )}

        {mode === 'create' && (
          <View style={[NewTransactionScreenStyles.modernCard, { marginTop: spacing.lg, backgroundColor: colors.surface }]}>
            <SectionHeader title="INFORMATIONS CLIENT" />

            <Controller
              name="telephone"
              control={control}
              rules={{
                required: 'Le numéro de téléphone est requis',
                validate: (value) => {
                  const numericValue = value.replace(/\D/g, '');
                  return numericValue.length >= 8 || 'Le numéro doit contenir au moins 8 chiffres';
                },
              }}
              render={({ field }) => (
                <View>
                  <TextField
                    label="Numéro de téléphone"
                    placeholder="+226 XXX XXX XXX"
                    icon={<Phone size={20} color={colors.textSecondary} />}
                    mask={PHONE_MASK}
                    keyboardType="numeric"
                    value={field.value}
                    onChangeText={(text) => {
                      setTelephoneValue(text);
                      field.onChange(text);
                    }}
                    helperText={
                      errors.telephone?.message || (
                        clientLookupLoading
                          ? undefined
                          : clientLookup?.found
                            ? `Client reconnu : ${clientLookup.client?.nom} ${clientLookup.client?.prenoms}`
                            : 'Nouveau client — sera enregistré à la validation'
                      )
                    }
                    helperVariant={errors.telephone ? 'danger' : (clientLookup?.found ? 'success' : 'neutral')}
                  />
                </View>
              )}
            />

            {/* Afficher les champs de scan uniquement si le client n'existe pas */}
            {!clientLookup?.found && (
              <>
                <CNIBPhotoPicker
                  rectoUri={rectoUri}
                  versoUri={versoUri}
                  onRectoChange={setRectoUri}
                  onVersoChange={setVersoUri}
                  onScan={handleScanCNIB}
                  isScanning={isScanning}
                />

                {scanSuccess && (
                  <View style={[NewTransactionScreenStyles.infoBanner, { backgroundColor: colors.mint }]}>
                    <CheckCircle2 size={16} color={colors.forestDeep} />
                    <Text style={[typography.caption, { color: colors.forestDeep, marginLeft: spacing.sm }]}>
                      Informations extraites de la pièce. Vérifiez-les avant de continuer.
                    </Text>
                  </View>
                )}
              </>
            )}

            <Controller
              name="nom"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Nom (Optionnel)"
                  placeholder="Nom du client"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />

            <Controller
              name="prenoms"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Prénoms (Optionnel)"
                  placeholder="Prénoms du client"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />

            <Controller
              name="dateNaissance"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Date de naissance (Optionnel)"
                  placeholder="JJ/MM/AAAA"
                  keyboardType="numeric"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />

            <Controller
              name="nationalite"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Nationalité (Optionnel)"
                  placeholder="Nationalité"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />

            <Controller
              name="typePiece"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Type de pièce (Optionnel)"
                  placeholder="CNIB, CNI-AES, etc."
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />

            <Controller
              name="numeroPiece"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Numéro de pièce (Optionnel)"
                  placeholder="Numéro de la pièce d'identité"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />

            <Controller
              name="dateDelivrancePiece"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Date de délivrance (Optionnel)"
                  placeholder="JJ/MM/AAAA"
                  keyboardType="numeric"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />

            <Controller
              name="dateExpirationPiece"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Date d'expiration (Optionnel)"
                  placeholder="JJ/MM/AAAA"
                  keyboardType="numeric"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />
          </View>
        )}

        {mode === 'edit' && existingTransaction?.client && (
          <View style={[NewTransactionScreenStyles.modernCard, { marginTop: spacing.lg, backgroundColor: colors.surface }]}>
            <SectionHeader title="INFORMATIONS CLIENT" />
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              {existingTransaction.client.prenoms} {existingTransaction.client.nom}
            </Text>
            <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 2 }]}>
              {existingTransaction.client.telephone}
            </Text>
          </View>
        )}

        {(mode === 'create' || mode === 'edit') && (
          <View style={[NewTransactionScreenStyles.modernCard, { marginTop: spacing.lg, backgroundColor: colors.surface }]}>
            <SectionHeader title="DÉTAILS SUPPLÉMENTAIRES" />

            <Controller
              name="soldeApresOperation"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Solde restant après transaction (Optionnel)"
                  placeholder="0"
                  keyboardType="numeric"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />

            <Controller
              name="note"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Note (Optionnel)"
                  placeholder="Ajouter une note..."
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />
          </View>
        )}

        {(mode === 'edit' || mode === 'cancel') && (
          <View style={[NewTransactionScreenStyles.modernCard, { marginTop: spacing.lg, backgroundColor: colors.surface }]}>
            <SectionHeader title={mode === 'cancel' ? "MOTIF D'ANNULATION" : "MOTIF DE MODIFICATION"} />
            
            <Controller
              name="note"
              control={control}
              rules={{
                required: mode === 'cancel' ? 'Le motif est requis' : false,
                validate: (value) => {
                  if (mode === 'cancel') {
                    return value.trim().length > 0 || 'Le motif est requis';
                  }
                  return true;
                },
              }}
              render={({ field }) => (
                <TextField
                  label={mode === 'cancel' ? "Motif d'annulation (Requis)" : "Motif de modification (Requis)"}
                  placeholder={mode === 'cancel' ? "Expliquez pourquoi vous annulez cette transaction..." : "Expliquez pourquoi vous modifiez cette transaction..."}
                  value={field.value}
                  onChangeText={field.onChange}
                  multiline
                  numberOfLines={4}
                />
              )}
            />
            {errors.note && (
              <View style={[NewTransactionScreenStyles.errorRow, { marginTop: spacing.sm }]}>
                <AlertCircle size={14} color={colors.brick} />
                <Text style={[typography.micro, { color: colors.brick, marginLeft: spacing.xs }]}>
                  {errors.note.message}
                </Text>
              </View>
            )}
          </View>
        )}

        {genericError && (
          <View style={[NewTransactionScreenStyles.modernCard, { marginTop: spacing.lg, backgroundColor: colors.brickSoft }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AlertCircle size={20} color={colors.brick} />
              <Text style={[typography.body, { color: colors.brick, marginLeft: spacing.sm }]}>
                {genericError}
              </Text>
            </View>
          </View>
        )}

        <View style={[NewTransactionScreenStyles.modernCard, { marginTop: spacing.lg, backgroundColor: colors.mint }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <CheckCircle2 size={20} color={colors.forestDeep} />
            <Text style={[typography.body, { color: colors.forestDeep, marginLeft: spacing.sm }]}>
              {mode === 'cancel' ? 'Cette action est irréversible et sera tracée.' : 'Vérifiez les informations avant de valider.'}
            </Text>
          </View>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      <View style={[NewTransactionScreenStyles.buttonContainer, { paddingHorizontal: spacing.md, paddingBottom: spacing.md }]}>
        <Button
          variant="primary"
          label={isPending ? 'Traitement en cours...' : getButtonLabel()}
          onPress={handleSubmit}
          disabled={!isFormValid() || isPending}
          iconRight={isPending ? <ActivityIndicator size="small" color="white" /> : undefined}
        />
      </View>
    </SafeAreaView>
  );
}

const NewTransactionScreenStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  toggleContainer: {
    marginBottom: 20,
  },
  modernCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  amountSection: {
    marginTop: 16,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginTop: 16,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
  },
});
