import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator, Modal, ScrollView } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './ui/Button';
import { XCircle, AlertTriangle } from 'lucide-react-native';
import { useCaisseSession } from '../hooks/useCaisseSession';
import { useQuery } from '@tanstack/react-query';
import CaisseSessionsService, { SessionBilanData } from '../services/CaisseSessionsService';
import { extractApiError, getDisplayErrorMessage } from '../utils/apiError';

interface CloturerCaisseBottomSheetProps {
  session: {
    reseau: {
      id: string;
      nom: string;
      code: string;
    };
    statut: 'ouverte' | 'cloturee' | 'inexistante';
    session_id: string | null;
    created_at?: string;
  };
  visible: boolean;
  onClose: () => void;
  onCloturee: () => void;
}

export function CloturerCaisseBottomSheet({
  session,
  visible,
  onClose,
  onCloturee,
}: CloturerCaisseBottomSheetProps) {
  const { colors, spacing, typography } = useTheme();
  const { cloturerSession } = useCaisseSession();

  const [soldeFloatCompte, setSoldeFloatCompte] = useState('');
  const [soldeCashCompte, setSoldeCashCompte] = useState('');
  const [justification, setJustification] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [bilanError, setBilanError] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [errorMeta, setErrorMeta] = useState<any>(null);
  const [showJustificationField, setShowJustificationField] = useState(false);

  // Charger le bilan pour obtenir le solde théorique du serveur
  const { data: bilanData, isLoading: bilanLoading, isError: bilanIsError, refetch: refetchBilan } = useQuery({
    queryKey: ['session-bilan', session.session_id],
    queryFn: () => CaisseSessionsService.getBilan(session.session_id || ''),
    enabled: visible && !!session.session_id,
  });

  const soldeTheorique = bilanData?.session?.solde_float_theorique ?? 0;
  const soldeCashTheorique = bilanData?.session?.solde_cash_theorique ?? 0;

  const ecartFloat = (parseInt(soldeFloatCompte || '0', 10) - soldeTheorique);
  const ecartCash = (parseInt(soldeCashCompte || '0', 10) - soldeCashTheorique);

  const handleCloturer = async () => {
    if (!soldeFloatCompte.trim() || !soldeCashCompte.trim()) {
      return;
    }

    if (showJustificationField && !justification.trim()) {
      setErrorMessage('La justification est obligatoire.');
      return;
    }

    const soldeFloatCompteNum = parseInt(soldeFloatCompte, 10);
    const soldeCashCompteNum = parseInt(soldeCashCompte, 10);

    setIsLoading(true);
    setErrorMessage('');
    setErrorMeta(null);
    try {
      await cloturerSession(
        session.session_id || '',
        soldeFloatCompteNum,
        soldeCashCompteNum,
        justification.trim() || undefined
      );

      setIsLoading(false);
      setSoldeFloatCompte('');
      setSoldeCashCompte('');
      setJustification('');
      setShowJustificationField(false);
      setErrorMeta(null);
      setBilanError('');
      onClose();
      onCloturee();
    } catch (error: any) {
      setIsLoading(false);
      
      const { status, message, errors, meta } = extractApiError(error);
      
      // Session déjà clôturée
      if (message.includes('déjà clôturée')) {
        setErrorMessage(message);
        onClose();
        onCloturee(); // Rafraîchir l'état
        return;
      }
      
      // Demande de justification
      if (errors?.justification && meta?.seuil_ecart) {
        setErrorMeta(meta);
        setShowJustificationField(true);
        setErrorMessage('');
        return;
      }
      
      // Autres erreurs
      setErrorMessage(getDisplayErrorMessage(error));
    }
  };

  const handleClose = () => {
    setSoldeFloatCompte('');
    setSoldeCashCompte('');
    setJustification('');
    setShowJustificationField(false);
    setErrorMeta(null);
    setBilanError('');
    onClose();
  };

  useEffect(() => {
    if (visible) {
      // Ne pré-remplit plus les champs comptés
      setSoldeFloatCompte('');
      setSoldeCashCompte('');
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginLeft: 100 }]}>
              Clôturer ma caisse
            </Text>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent}>
            {bilanLoading ? (
              <View style={{ padding: spacing.xl }}>
                <ActivityIndicator size="large" color={colors.forest} />
                <Text style={[typography.caption, { color: colors.inkSoft, marginTop: spacing.sm, textAlign: 'center' }]}>
                  Chargement du solde attendu...
                </Text>
              </View>
            ) : bilanIsError ? (
              <View style={{ padding: spacing.xl }}>
                <Text style={[typography.caption, { color: colors.brick, textAlign: 'center' }]}>
                  {bilanError || 'Impossible de charger le solde attendu'}
                </Text>
                <Button
                  variant="outline"
                  label="Réessayer"
                  onPress={() => refetchBilan()}
                  style={{ marginTop: spacing.md }}
                />
              </View>
            ) : (
              <>
                <View style={[styles.reseauInfo, { backgroundColor: colors.background, borderColor: colors.line }]}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>Réseau</Text>
                  <Text style={[typography.h2, { color: colors.forest, fontWeight: '700', marginTop: spacing.xs }]}>
                    {session.reseau.nom}
                  </Text>
                </View>

                {soldeTheorique === 0 && soldeCashTheorique === 0 ? (
                  <View style={[styles.warningBanner, { backgroundColor: colors.amberSoft, marginTop: spacing.lg }]}>
                    <AlertTriangle size={16} color={colors.amber} />
                    <Text style={[typography.caption, { color: colors.amber, marginLeft: spacing.sm }]}>
                      Impossible de charger le solde attendu (null)
                    </Text>
                  </View>
                ) : (
                  <>
                    <View style={{ marginTop: spacing.lg }}>
                      <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                        Attendu (système) - Float
                      </Text>
                      <View style={[styles.readOnlyField, { backgroundColor: colors.background, borderColor: colors.line }]}>
                        <Text style={[typography.body, { color: colors.ink }]}>
                          {soldeTheorique} FCFA
                        </Text>
                      </View>
                    </View>

                    <View style={{ marginTop: spacing.lg }}>
                      <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                        Attendu (système) - Cash
                      </Text>
                      <View style={[styles.readOnlyField, { backgroundColor: colors.background, borderColor: colors.line }]}>
                        <Text style={[typography.body, { color: colors.ink }]}>
                          {soldeCashTheorique} FCFA
                        </Text>
                      </View>
                    </View>
                  </>
                )}

                <View style={{ marginTop: spacing.lg }}>
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                Solde compté (Float) <Text style={{ color: colors.brick }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.line,
                    color: colors.ink,
                  },
                ]}
                placeholder="0"
                placeholderTextColor={colors.inkFaint}
                value={soldeFloatCompte}
                onChangeText={setSoldeFloatCompte}
                keyboardType="numeric"
              />
            </View>

            <View style={{ marginTop: spacing.lg }}>
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                Solde compté (Cash) <Text style={{ color: colors.brick }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.line,
                    color: colors.ink,
                  },
                ]}
                placeholder="0"
                placeholderTextColor={colors.inkFaint}
                value={soldeCashCompte}
                onChangeText={setSoldeCashCompte}
                keyboardType="numeric"
              />
            </View>

            <View style={[styles.ecartSection, { backgroundColor: colors.background, borderColor: colors.line, marginTop: spacing.lg }]}>
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                Écart indicatif (compté − attendu)
              </Text>
              <View style={styles.ecartRow}>
                <View style={styles.ecartCol}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>Float</Text>
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {ecartFloat > 0 ? 'Il manque ' : ecartFloat < 0 ? 'Surplus de ' : ''}
                    {Math.abs(ecartFloat)} FCFA
                  </Text>
                </View>
                <View style={styles.ecartCol}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>Cash</Text>
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {ecartCash > 0 ? 'Il manque ' : ecartCash < 0 ? 'Surplus de ' : ''}
                    {Math.abs(ecartCash)} FCFA
                  </Text>
                </View>
              </View>
            </View>

            {showJustificationField && errorMeta && (
              <View style={{ marginTop: spacing.lg }}>
                <View style={[styles.warningBanner, { backgroundColor: colors.amberSoft }]}>
                  <AlertTriangle size={16} color={colors.amber} />
                  <Text style={[typography.caption, { color: colors.amber, marginLeft: spacing.sm }]}>
                    Écart supérieur au seuil
                  </Text>
                </View>
                <View style={styles.ecartDetails}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Attendu : {errorMeta.solde_float_theorique} / {errorMeta.solde_cash_theorique}
                  </Text>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Compté : {errorMeta.solde_float_reel} / {errorMeta.solde_cash_reel}
                  </Text>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Seuil : {errorMeta.seuil_ecart}
                  </Text>
                </View>
                <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm, marginTop: spacing.md }]}>
                  Justification <Text style={{ color: colors.brick }}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.line,
                      color: colors.ink,
                      height: 80,
                      textAlignVertical: 'top',
                    },
                  ]}
                  placeholder="Expliquez l'écart..."
                  placeholderTextColor={colors.inkFaint}
                  value={justification}
                  onChangeText={setJustification}
                  multiline
                />
              </View>
            )}

            <View style={[styles.buttonContainer, { marginTop: spacing.xl }]}>
              <View style={styles.buttonRow}>
                <Button
                  variant="outline"
                  label="Annuler"
                  onPress={handleClose}
                  disabled={isLoading}
                  style={{ flex: 1 }}
                />
                <Button
                  variant="danger"
                  label="Clôturer"
                  onPress={handleCloturer}
                  disabled={!soldeFloatCompte.trim() || !soldeCashCompte.trim() || (showJustificationField && !justification.trim()) || isLoading}
                  iconRight={isLoading ? <ActivityIndicator size="small" color={colors.brick} /> : undefined}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 20,
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 50,
  },
  reseauInfo: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  readOnlyField: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  ecartSection: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  ecartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  ecartCol: {
    flex: 1,
  },
  ecartDetails: {
    marginTop: 8,
    marginBottom: 8,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  buttonContainer: {
    gap: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 50,
  },
});
