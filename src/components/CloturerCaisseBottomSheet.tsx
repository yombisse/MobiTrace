import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator, Modal, ScrollView } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './ui/Button';
import { XCircle, AlertTriangle } from 'lucide-react-native';
import { useCaisseSession } from '../hooks/useCaisseSession';
import { useCaisseOpeningStore } from '../store/useCaisseOpeningStore';

const SEUIL_ECART = 500;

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
  soldeTheorique: {
    solde_float: number;
    solde_cash: number;
  };
  visible: boolean;
  onClose: () => void;
  onCloturee: () => void;
}

export function CloturerCaisseBottomSheet({
  session,
  soldeTheorique,
  visible,
  onClose,
  onCloturee,
}: CloturerCaisseBottomSheetProps) {
  const { colors, spacing, typography } = useTheme();
  const { cloturerSession } = useCaisseSession();
  const clearOpeningBalance = useCaisseOpeningStore((state) => state.clearOpeningBalance);
  const [soldeFloatCompte, setSoldeFloatCompte] = useState('');
  const [soldeCashCompte, setSoldeCashCompte] = useState('');
  const [justification, setJustification] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const ecartFloat = (parseInt(soldeFloatCompte || '0', 10) - soldeTheorique.solde_float);
  const ecartCash = (parseInt(soldeCashCompte || '0', 10) - soldeTheorique.solde_cash);
  const ecartTotal = ecartFloat + ecartCash;
  const ecartAbsolu = Math.abs(ecartTotal);
  const showJustification = ecartAbsolu > SEUIL_ECART;

  const handleCloturer = async () => {
    if (!soldeFloatCompte.trim() || !soldeCashCompte.trim()) {
      return;
    }

    if (showJustification && !justification.trim()) {
      return;
    }

    setIsLoading(true);
    try {
      await cloturerSession(
        session.session_id || '',
        parseInt(soldeFloatCompte, 10),
        parseInt(soldeCashCompte, 10),
        showJustification ? justification : undefined
      );

      // Effacer les soldes d'ouverture stockés après la clôture
      clearOpeningBalance(session.reseau.id);

      setIsLoading(false);
      setSoldeFloatCompte('');
      setSoldeCashCompte('');
      setJustification('');
      onClose();
      onCloturee();
    } catch (error) {
      console.error('Erreur clôture caisse:', error);
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setSoldeFloatCompte('');
    setSoldeCashCompte('');
    setJustification('');
    onClose();
  };

  useEffect(() => {
    if (visible) {
      setSoldeFloatCompte(String(soldeTheorique.solde_float));
      setSoldeCashCompte(String(soldeTheorique.solde_cash));
    }
  }, [visible, soldeTheorique]);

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
            <View style={[styles.reseauInfo, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Réseau</Text>
              <Text style={[typography.h2, { color: colors.forest, fontWeight: '700', marginTop: spacing.xs }]}>
                {session.reseau.nom}
              </Text>
            </View>

            <View style={{ marginTop: spacing.lg }}>
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                Solde théorique (Float)
              </Text>
              <View style={[styles.readOnlyField, { backgroundColor: colors.background, borderColor: colors.line }]}>
                <Text style={[typography.body, { color: colors.ink }]}>
                  {soldeTheorique.solde_float} FCFA
                </Text>
              </View>
            </View>

            <View style={{ marginTop: spacing.lg }}>
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.sm }]}>
                Solde théorique (Cash)
              </Text>
              <View style={[styles.readOnlyField, { backgroundColor: colors.background, borderColor: colors.line }]}>
                <Text style={[typography.body, { color: colors.ink }]}>
                  {soldeTheorique.solde_cash} FCFA
                </Text>
              </View>
            </View>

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
                Écart calculé
              </Text>
              <Text style={[
                typography.h2,
                {
                  color: ecartTotal === 0 ? colors.forest : colors.brick,
                  fontWeight: '700',
                  marginTop: spacing.xs
                }
              ]}>
                {ecartTotal > 0 ? '+' : ''}{ecartTotal} FCFA
              </Text>
            </View>

            {showJustification && (
              <View style={{ marginTop: spacing.lg }}>
                <View style={[styles.warningBanner, { backgroundColor: colors.amberSoft }]}>
                  <AlertTriangle size={16} color={colors.amber} />
                  <Text style={[typography.caption, { color: colors.amber, marginLeft: spacing.sm }]}>
                    Écart supérieur à {SEUIL_ECART} FCFA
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
              <Button
                variant="outline"
                label="Annuler"
                onPress={handleClose}
                disabled={isLoading}
              />
              <View style={{ marginTop: spacing.sm }}>
                <Button
                  variant="primary"
                  label="Clôturer la caisse"
                  onPress={handleCloturer}
                  disabled={!soldeFloatCompte.trim() || !soldeCashCompte.trim() || (showJustification && !justification.trim()) || isLoading}
                  iconRight={isLoading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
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
    paddingBottom: 30,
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
    alignItems: 'center',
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
});
