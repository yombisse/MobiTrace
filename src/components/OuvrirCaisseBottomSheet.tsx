import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator, Modal, ScrollView } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './ui/Button';
import { XCircle, AlertTriangle } from 'lucide-react-native';
import { Reseau } from '../api/types';
import { useCaisseSession } from '../hooks/useCaisseSession';
import { useMesReseaux } from '../hooks/useReseaux';
import { extractApiError, getDisplayErrorMessage } from '../utils/apiError';

interface OuvrirCaisseBottomSheetProps {
  reseau: Reseau;
  visible: boolean;
  onClose: () => void;
  onOuverte: () => void;
}

export function OuvrirCaisseBottomSheet({
  reseau,
  visible,
  onClose,
  onOuverte,
}: OuvrirCaisseBottomSheetProps) {
  const { colors, spacing, typography } = useTheme();
  const { ouvrirSession } = useCaisseSession();
  const { data: reseaux, refetch: refetchReseaux } = useMesReseaux();
  
  const [soldeFloat, setSoldeFloat] = useState('');
  const [soldeCash, setSoldeCash] = useState('');
  const [justification, setJustification] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorMeta, setErrorMeta] = useState<any>(null);
  const [showJustificationField, setShowJustificationField] = useState(false);

  // Pré-remplissage avec solde_suggere et rechargement des réseaux à l'ouverture
  useEffect(() => {
    if (visible) {
      refetchReseaux();
      
      const currentReseau = reseaux?.find(r => r.id === reseau.id);
      if (currentReseau) {
        if (currentReseau.solde_float_suggere !== null) {
          setSoldeFloat(String(currentReseau.solde_float_suggere));
        } else {
          setSoldeFloat('');
        }
        
        if (currentReseau.solde_cash_suggere !== null) {
          setSoldeCash(String(currentReseau.solde_cash_suggere));
        } else {
          setSoldeCash('');
        }
      }
    }
  }, [visible, reseau.id, reseaux, refetchReseaux]);

  const handleOuvrir = async () => {
    if (!soldeFloat.trim() || !soldeCash.trim()) {
      return;
    }

    if (showJustificationField && !justification.trim()) {
      setErrorMessage('La justification est obligatoire.');
      return;
    }

    const soldeFloatNum = parseInt(soldeFloat, 10);
    const soldeCashNum = parseInt(soldeCash, 10);

    setIsLoading(true);
    setErrorMessage('');
    setErrorMeta(null);
    try {
      await ouvrirSession(
        reseau.id,
        soldeFloatNum,
        soldeCashNum,
        justification.trim() || undefined
      );

      setIsLoading(false);
      setSoldeFloat('');
      setSoldeCash('');
      setJustification('');
      setShowJustificationField(false);
      setErrorMeta(null);
      onClose();
      onOuverte();
    } catch (error: any) {
      setIsLoading(false);
      
      const { status, message, errors, meta } = extractApiError(error);
      
      // Session déjà ouverte
      if (errors?.statut) {
        setErrorMessage(message);
        onClose();
        onOuverte(); // Rafraîchir l'état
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
    setSoldeFloat('');
    setSoldeCash('');
    setJustification('');
    setShowJustificationField(false);
    setErrorMeta(null);
    setErrorMessage('');
    onClose();
  };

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
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700',marginLeft:100 }]}>
              Ouvrir ma caisse
            </Text>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent}>
            <View style={[styles.reseauInfo, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Réseau</Text>
              <Text style={[typography.h2, { color: colors.forest, fontWeight: '700', marginTop: spacing.xs }]}>
                {reseau.nom}
              </Text>
            </View>

            <View style={{ marginTop: spacing.lg }}>
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                Solde Float de départ <Text style={{ color: colors.brick }}>*</Text>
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
                value={soldeFloat}
                onChangeText={setSoldeFloat}
                keyboardType="numeric"
              />
            </View>

            <View style={{ marginTop: spacing.lg }}>
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                Solde Cash de départ <Text style={{ color: colors.brick }}>*</Text>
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
                value={soldeCash}
                onChangeText={setSoldeCash}
                keyboardType="numeric"
              />
            </View>

            <View style={[styles.helpText, { marginTop: spacing.md }]}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>
                Vérifiez votre solde réel dans votre compte mobile money avant de continuer
              </Text>
            </View>

            {showJustificationField && errorMeta && (
              <View style={[styles.ecartSection, { backgroundColor: colors.background, borderColor: colors.line, marginTop: spacing.lg }]}>
                <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                  Écart avec la dernière clôture (déclaré − dernier solde compté)
                </Text>
                
                <View style={styles.ecartRow}>
                  <View style={styles.ecartCol}>
                    <Text style={[typography.caption, { color: colors.inkSoft }]}>Float</Text>
                    <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                      {errorMeta.ecart_float > 0 ? '+' : ''}{errorMeta.ecart_float}
                    </Text>
                  </View>
                  <View style={styles.ecartCol}>
                    <Text style={[typography.caption, { color: colors.inkSoft }]}>Cash</Text>
                    <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                      {errorMeta.ecart_cash > 0 ? '+' : ''}{errorMeta.ecart_cash}
                    </Text>
                  </View>
                </View>

                <View style={styles.ecartDetails}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Dernier solde compté : {errorMeta.solde_float_precedent} / {errorMeta.solde_cash_precedent}
                  </Text>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Vous déclarez : {errorMeta.solde_float_declare} / {errorMeta.solde_cash_declare}
                  </Text>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Seuil : {errorMeta.seuil_ecart}
                  </Text>
                </View>
              </View>
            )}

            {showJustificationField && (
              <View style={{ marginTop: spacing.lg }}>
                <View style={[styles.warningBanner, { backgroundColor: colors.amberSoft }]}>
                  <AlertTriangle size={16} color={colors.amber} />
                  <Text style={[typography.caption, { color: colors.amber, marginLeft: spacing.sm }]}>
                    Écart supérieur au seuil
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

            {errorMessage && (
              <View style={[styles.errorBanner, { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' }]}>
                <Text style={[typography.caption, { color: '#DC2626' }]}>
                  {errorMessage}
                </Text>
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
                  variant="primary"
                  label="Ouvrir"
                  onPress={handleOuvrir}
                  disabled={!soldeFloat.trim() || !soldeCash.trim() || (showJustificationField && !justification.trim()) || isLoading}
                  iconRight={isLoading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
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
    maxHeight: '60%',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 50,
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
  reseauInfo: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  helpText: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F6F7F4',
  },
  errorBanner: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
  },
  ecartSection: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  ecartRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  ecartCol: {
    alignItems: 'center',
  },
  ecartDetails: {
    marginTop: 8,
    gap: 4,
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
    paddingBottom:50,
  },
});
