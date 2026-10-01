import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator, Modal, ScrollView } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './ui/Button';
import { XCircle } from 'lucide-react-native';
import { Reseau } from '../api/types';
import { useCaisseSession } from '../hooks/useCaisseSession';
import { useCaisseOpeningStore } from '../store/useCaisseOpeningStore';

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
  const setOpeningBalance = useCaisseOpeningStore((state) => state.setOpeningBalance);
  const [soldeFloat, setSoldeFloat] = useState('');
  const [soldeCash, setSoldeCash] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleOuvrir = async () => {
    if (!soldeFloat.trim() || !soldeCash.trim()) {
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      await ouvrirSession(
        reseau.id,
        parseInt(soldeFloat, 10),
        parseInt(soldeCash, 10)
      );
      
      // Stocker les soldes d'ouverture pour affichage temporaire
      setOpeningBalance(reseau.id, parseInt(soldeFloat, 10), parseInt(soldeCash, 10));
      
      setIsLoading(false);
      setSoldeFloat('');
      setSoldeCash('');
      setErrorMessage('');
      onClose();
      onOuverte();
    } catch (error: any) {
      console.error('Erreur ouverture caisse:', error);
      setIsLoading(false);
      
      // Vérifier si l'erreur est liée à une session existante
      if (error?.response?.data?.errors?.date) {
        setErrorMessage('Une session est déjà ouverte pour ce réseau aujourd\'hui.');
      } else if (error?.response?.data?.message) {
        setErrorMessage(error.response.data.message);
      } else {
        setErrorMessage('Une erreur est survenue lors de l\'ouverture de la caisse.');
      }
    }
  };

  const handleClose = () => {
    setSoldeFloat('');
    setSoldeCash('');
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

            {errorMessage && (
              <View style={[styles.errorBanner, { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' }]}>
                <Text style={[typography.caption, { color: '#DC2626' }]}>
                  {errorMessage}
                </Text>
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
                  label="Ouvrir la caisse"
                  onPress={handleOuvrir}
                  disabled={!soldeFloat.trim() || !soldeCash.trim() || isLoading}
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
    maxHeight: '60%',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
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
  buttonContainer: {
    gap: 8,
  },
});
