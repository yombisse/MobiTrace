import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, SafeAreaView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { SegmentedToggle } from '../../components/ui/SegmentedToggle';
import { SectionHeader } from '../../components/layout/SectionHeader';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { Banner } from '../../components/ui/Banner';
import { PaymentServiceSelector, AmountInput, ConfirmationSheet } from '../../components/feature';
import { useReseaux } from '../../hooks/useReseaux';
import { useClientLookup } from '../../hooks/useClientLookup';
import { useCreateTransaction } from '../../hooks/useCreateTransaction';
import { useUpdateTransaction } from '../../hooks/useUpdateTransaction';
import { useCancelTransaction } from '../../hooks/useCancelTransaction';
import { Phone, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { PHONE_MASK } from '../../constants/masks';
import { Transaction, Client } from '../../api/types';

interface FormData {
  typeOperation: 'depot' | 'retrait';
  reseauId: string;
  montant: string;
  telephone: string;
  nom: string;
  prenoms: string;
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
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationData, setConfirmationData] = useState<{ amount: string; clientName: string; transactionId: string } | null>(null);
  const [genericError, setGenericError] = useState<string | null>(null);

  const { data: reseaux, isLoading: reseauxLoading } = useReseaux();
  const { mutate: createMutate, isPending: createPending } = useCreateTransaction();
  const { mutate: updateMutate, isPending: updatePending } = useUpdateTransaction();
  const { mutate: cancelMutate, isPending: cancelPending } = useCancelTransaction();

  const isPending = createPending || updatePending || cancelPending;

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
      telephone: prefillClient?.telephone || existingTransaction?.client?.telephone || '',
      nom: prefillClient?.nom || existingTransaction?.client?.nom || '',
      prenoms: prefillClient?.prenoms || existingTransaction?.client?.prenoms || '',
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

  const { data: clientLookup, isLoading: clientLookupLoading } = useClientLookup(telephone);

  // Pré-remplissage silencieux des champs Nom/Prénoms quand client trouvé
  useEffect(() => {
    if (clientLookup?.found && clientLookup.client && !nom && !prenoms) {
      setValue('nom', clientLookup.client.nom || '');
      setValue('prenoms', clientLookup.client.prenoms || '');
    }
  }, [clientLookup, nom, prenoms, setValue]);

  // Réinitialiser le formulaire quand le client pré-rempli change
  useEffect(() => {
    if (prefillClient) {
      setValue('telephone', prefillClient.telephone || '');
      setValue('nom', prefillClient.nom || '');
      setValue('prenoms', prefillClient.prenoms || '');
    }
  }, [prefillClient, setValue]);

  const formatAmount = (amount: number | string | null | undefined): string => {
    if (amount === null || amount === undefined) return '0 FCFA';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '0 FCFA';
    return Math.abs(numAmount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' FCFA';
  };

  const handleSubmit = () => {
    setGenericError(null);

    if (mode === 'create') {
      createMutate(
        {
          telephone: telephone.replace(/\D/g, ''),
          nom: nom || undefined,
          prenoms: prenoms || undefined,
          reseau_id: reseauId,
          type_operation: typeOperation,
          montant: Number(montant),
          solde_apres_operation: solde ? Number(solde) : undefined,
          note: note || undefined,
        },
        {
          onSuccess: (data) => {
            console.log('Transaction créée avec succès:', data);
            const clientName = `${data.client.prenoms ?? ''} ${data.client.nom ?? ''}`.trim() || data.client.telephone;
            const montantValue = typeof data.transaction.montant === 'string'
              ? parseFloat(data.transaction.montant)
              : data.transaction.montant;
            setConfirmationData({
              amount: formatAmount(montantValue),
              clientName,
              transactionId: data.transaction.id,
            });
            setShowConfirmation(true);
          },
          onError: (error: any) => {
            if (error.response?.status === 422 && error.response?.data?.errors) {
              const apiErrors = error.response.data.errors;
              Object.keys(apiErrors).forEach((field) => {
                const fieldName = field as keyof FormData;
                try {
                  setError(fieldName, {
                    type: 'manual',
                    message: Array.isArray(apiErrors[field]) ? apiErrors[field][0] : apiErrors[field],
                  });
                } catch (e) {
                  console.log('Cannot set error for field:', fieldName);
                }
              });
            } else {
              setGenericError('Une erreur est survenue, réessayez.');
            }
          },
        }
      );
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
            const montantValue = typeof data.montant === 'string'
              ? parseFloat(data.montant)
              : data.montant;
            setConfirmationData({
              amount: formatAmount(montantValue),
              clientName,
              transactionId: data.id,
            });
            setShowConfirmation(true);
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
            const montantValue = typeof data.montant === 'string'
              ? parseFloat(data.montant)
              : data.montant;
            setConfirmationData({
              amount: formatAmount(montantValue),
              clientName,
              transactionId: data.id,
            });
            setShowConfirmation(true);
          },
          onError: (error: any) => {
            setGenericError('Une erreur est survenue lors de l\'annulation.');
          },
        }
      );
    }
  };

  const handleViewDetail = () => {
    setShowConfirmation(false);
    if (confirmationData) {
      // Navigate to TransactionsList regardless of previous screen
      (navigation as any).reset({
        index: 0,
        routes: [
          { name: 'Accueil' },
          { name: 'Transactions', params: { screen: 'TransactionsList' } }
        ],
      });
    }
  };

  const handleBack = () => {
    // Si on vient de la fiche client, retourner vers TransactionsList
    if (prefillClient) {
      (navigation as any).reset({
        index: 0,
        routes: [
          { name: 'Accueil' },
          { name: 'Transactions', params: { screen: 'TransactionsList' } }
        ],
      });
    } else {
      navigation.goBack();
    }
  };

  const handleNewTransaction = () => {
    setShowConfirmation(false);
    if (mode === 'create') {
      reset();
      setConfirmationData(null);
    } else {
      navigation.goBack();
    }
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
      const montantValue = parseInt(watch('montant') || '0', 10);
      const hasValidAmount = montantValue > 0;
      return hasTelephone && hasReseauId && hasValidAmount;
    } else if (mode === 'edit') {
      const montantValue = parseInt(watch('montant') || '0', 10);
      const hasValidAmount = montantValue > 0;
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
                    onChangeText={field.onChange}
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

      <ConfirmationSheet
        visible={showConfirmation}
        onClose={() => setShowConfirmation(false)}
        amount={confirmationData?.amount || ''}
        clientName={confirmationData?.clientName || ''}
        onViewDetail={handleViewDetail}
        onNewTransaction={handleNewTransaction}
      />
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
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
  },
});
