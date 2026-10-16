import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ActivityIndicator, Alert, Image, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { Button } from './Button';
import { TextField } from './TextField';
import { XCircle, Image as ImageIcon } from 'lucide-react-native';
import { launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';
import { UpdateReseauRequest } from '../../api/types';

interface EditReseauModalProps {
  isVisible: boolean;
  onClose: () => void;
  onUpdate: (data: UpdateReseauRequest) => void;
  isLoading?: boolean;
  initialData: { nom: string; code: string; logo: string | null };
}

export function EditReseauModal({
  isVisible,
  onClose,
  onUpdate,
  isLoading = false,
  initialData,
}: EditReseauModalProps) {
  const { colors, spacing, typography } = useTheme();
  const [nom, setNom] = useState(initialData.nom);
  const [code, setCode] = useState(initialData.code);
  const [logoUri, setLogoUri] = useState<string | null>(initialData.logo);

  useEffect(() => {
    setNom(initialData.nom);
    setCode(initialData.code);
    setLogoUri(initialData.logo);
  }, [initialData.nom, initialData.code, initialData.logo]);

  const handleSelectLogo = async () => {
    const result: ImagePickerResponse = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 512,
      maxHeight: 512,
    });

    if (result.didCancel) return;

    if (result.errorCode) {
      Alert.alert('Erreur', 'Impossible d\'accéder à la galerie');
      return;
    }

    if (result.assets && result.assets[0]) {
      setLogoUri(result.assets[0].uri!);
    }
  };

  const handleUpdate = () => {
    if (!nom.trim()) {
      Alert.alert('Erreur', 'Le nom du réseau est requis');
      return;
    }

    const updates: UpdateReseauRequest = {};
    if (nom.trim() !== initialData.nom) updates.nom = nom.trim();
    if (code.trim() !== initialData.code) updates.code = code.trim() ? code.trim().toUpperCase() : null;
    if (logoUri !== initialData.logo) updates.logo = logoUri;
    if (Object.keys(updates).length) onUpdate(updates);
  };

  const handleClose = () => {
    setNom(initialData.nom);
    setCode(initialData.code);
    setLogoUri(initialData.logo);
    onClose();
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginLeft: 100 }]}>
              Modifier le réseau
            </Text>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent}>
            <TextField
              label="Nom du réseau"
              placeholder="Nom du réseau"
              value={nom}
              onChangeText={setNom}
            />

            <TextField
              label="Code du réseau"
              placeholder="Code (ex: ORANGE, MTN)"
              value={code}
              onChangeText={(text) => setCode(text.toUpperCase())}
              autoCapitalize="characters"
            />

            <Text style={[typography.body, { color: colors.ink, marginBottom: 8, marginTop: 16 }]}>
              Logo du réseau
            </Text>

            {logoUri ? (
              <View style={styles.logoPreviewContainer}>
                <Image source={{ uri: logoUri }} style={styles.logoPreview} />
                <Pressable
                  onPress={() => setLogoUri(null)}
                  style={[styles.removeLogoButton, { backgroundColor: colors.brick }]}
                >
                  <XCircle size={16} color={colors.surface} />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={handleSelectLogo}
                style={[styles.logoPickerButton, { backgroundColor: colors.background, borderColor: colors.line }]}
              >
                <ImageIcon size={24} color={colors.inkSoft} />
                <Text style={[typography.body, { color: colors.inkSoft, marginLeft: 8 }]}>
                  Sélectionner une image
                </Text>
              </Pressable>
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
                  label="Enregistrer"
                  onPress={handleUpdate}
                  disabled={isLoading || !nom.trim() || (
                    nom.trim() === initialData.nom &&
                    code.trim() === initialData.code &&
                    logoUri === initialData.logo
                  )}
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
  logoPreviewContainer: {
    position: 'relative',
    width: 120,
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
  },
  logoPreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeLogoButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  buttonContainer: {
    gap: 8,
  },
});
