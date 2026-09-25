import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, TextInput, ActivityIndicator, Alert, Image } from 'react-native';
import { useTheme } from '../../theme';
import { Button } from './Button';
import { X, Image as ImageIcon } from 'lucide-react-native';
import { launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';
import { UpdateReseauRequest } from '../../api/types';

interface EditReseauModalProps {
  isVisible: boolean;
  onClose: () => void;
  onUpdate: (data: UpdateReseauRequest) => void;
  isLoading?: boolean;
  initialData: { nom: string; logo: string | null };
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
  const [logoUri, setLogoUri] = useState<string | null>(initialData.logo);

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

    onUpdate({
      nom: nom.trim(),
      logo: logoUri,
    });
  };

  const handleClose = () => {
    setNom(initialData.nom);
    setLogoUri(initialData.logo);
    onClose();
  };

  return (
    <Modal
      visible={isVisible}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: colors.surface }]}>
          <View style={[styles.header, { borderBottomColor: colors.line }]}>
            <Text style={[typography.h2, { color: colors.ink }]}>
              Modifier le réseau
            </Text>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <X size={24} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.content}>
            <Text style={[typography.body, { color: colors.ink, marginBottom: 8 }]}>
              Nom du réseau *
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.line, color: colors.ink }]}
              placeholder="Nom du réseau"
              placeholderTextColor={colors.inkFaint}
              value={nom}
              onChangeText={setNom}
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
                  <X size={16} color={colors.surface} />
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
          </View>

          <View style={[styles.footer, { borderTopColor: colors.line }]}>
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
                disabled={isLoading || !nom.trim()}
                iconRight={isLoading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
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
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
  },
});
