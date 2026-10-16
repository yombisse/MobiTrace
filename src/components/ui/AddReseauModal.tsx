import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ActivityIndicator, Alert, Image, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { Button } from './Button';
import { TextField } from './TextField';
import { XCircle, Image as ImageIcon } from 'lucide-react-native';
import { launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';
import { CreateReseauRequest } from '../../api/types';

const deriveReseauCode = (name: string) => {
  const normalizedName = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

  if (normalizedName.startsWith('orange money')) return 'OM';
  if (normalizedName.startsWith('moov money')) return 'MV';
  if (/^(liquidicash|liguidicash|liquid cash)/.test(normalizedName)) return 'LC';

  const words = normalizedName.match(/[a-z0-9]+/g) ?? [];
  if (words.length > 1) return words.map((word) => word[0]).join('').toUpperCase();
  return words[0]?.slice(0, 2).toUpperCase() ?? '';
};

interface AddReseauModalProps {
  isVisible: boolean;
  onClose: () => void;
  onAdd: (data: CreateReseauRequest) => void;
  isLoading?: boolean;
}

export function AddReseauModal({
  isVisible,
  onClose,
  onAdd,
  isLoading = false,
}: AddReseauModalProps) {
  const { colors, spacing, typography } = useTheme();
  const [nom, setNom] = useState('');
  const [code, setCode] = useState('');
  const [logoUri, setLogoUri] = useState<string | null>(null);

  const handleNameChange = (name: string) => {
    setNom(name);
    setCode(deriveReseauCode(name));
  };

  useEffect(() => {
    if (isVisible) {
      setNom('');
      setCode('');
      setLogoUri(null);
    }
  }, [isVisible]);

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

  const handleAdd = () => {
    if (!nom.trim()) {
      Alert.alert('Erreur', 'Le nom du réseau est requis');
      return;
    }

    onAdd({
      nom: nom.trim(),
      ...(code.trim() ? { code: code.trim().toUpperCase() } : {}),
      logo: logoUri,
    });
  };

  const handleClose = () => {
    setNom('');
    setCode('');
    setLogoUri(null);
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
              Ajouter un réseau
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
              onChangeText={handleNameChange}
            />

            <TextField
              label="Code du réseau"
              placeholder="Code (facultatif)"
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
                  label="Ajouter"
                  onPress={handleAdd}
                  disabled={isLoading || !nom.trim()}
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
