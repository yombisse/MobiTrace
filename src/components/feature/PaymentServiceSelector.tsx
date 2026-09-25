import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Image, Modal, Pressable, TextInput, ActivityIndicator, Alert } from 'react-native';
import { useTheme } from '../../theme';
import { Card } from '../ui/Card';
import { Reseau, UpdateReseauRequest } from '../../api/types';
import { createReseau, updateReseau } from '../../api/reseaux';
import { Plus, X, Image as ImageIcon } from 'lucide-react-native';
import { launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';
import { EditReseauModal } from '../ui/EditReseauModal';

function getNetworkLogo(code: string | null | undefined, logoUrl: string | null): any {
  if (!code) return null;

  const codeUpper = code.toUpperCase();
  const logoMap: Record<string, any> = {
    'MV': require('../../assets/images/Moov.png'),
    'OM': require('../../assets/images/Orange.png'),
    'SM': require('../../assets/images/sankmoney.jpeg'),
    'TM': require('../../assets/images/telecel.png'),
    'WA': require('../../assets/images/wave.png'),
  };

  // D'abord chercher dans les assets locaux
  if (logoMap[codeUpper]) {
    return logoMap[codeUpper];
  }

  // Si pas trouvé dans les assets, utiliser l'URL du logo (pour les réseaux créés dynamiquement)
  if (logoUrl) {
    return { uri: logoUrl };
  }

  return null;
}

interface PaymentServiceSelectorProps {
  reseaux: Reseau[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading?: boolean;
  onReseauCreated?: (reseau: Reseau) => void;
}

function getNetworkColor(code: string | null | undefined, colors: any): string {
  if (!code) return colors.primary;

  // Hash simple du code pour déterminer une couleur de manière déterministe
  const hash = code.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const colorIndex = hash % 4;

  const colorMap = [
    colors.primary,
    colors.accent,
    colors.success,
    colors.warning,
  ];

  return colorMap[colorIndex];
}

export function PaymentServiceSelector({
  reseaux,
  selectedId,
  onSelect,
  loading,
  onReseauCreated,
}: PaymentServiceSelectorProps) {
  const { colors, spacing, radius, typography } = useTheme();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [newReseauNom, setNewReseauNom] = useState('');
  const [newReseauLogoUri, setNewReseauLogoUri] = useState<string | null>(null);
  const [editingReseau, setEditingReseau] = useState<Reseau | null>(null);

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
      setNewReseauLogoUri(result.assets[0].uri!);
    }
  };

  const handleEditReseau = (reseau: Reseau) => {
    setEditingReseau(reseau);
    setShowEditModal(true);
  };

  const handleUpdateReseau = async (data: UpdateReseauRequest) => {
    if (!editingReseau) return;

    setIsUpdating(true);

    try {
      const updatedReseau = await updateReseau(editingReseau.id, data);

      setShowEditModal(false);
      setEditingReseau(null);

      if (onReseauCreated) {
        onReseauCreated(updatedReseau);
      }

      Alert.alert('Succès', 'Réseau modifié avec succès');
    } catch (error: any) {
      console.error('Error updating reseau:', error);
      Alert.alert('Erreur', error.response?.data?.message || 'Impossible de modifier le réseau');
    } finally {
      setIsUpdating(false);
    }
  };

  // Garde-fou : tant que reseaux n'est pas un tableau exploitable
  const safeReseaux = Array.isArray(reseaux) ? reseaux : [];
  const isLoading = loading || !Array.isArray(reseaux);

  const handleCreateReseau = async () => {
    if (!newReseauNom.trim()) {
      Alert.alert('Erreur', 'Le nom du réseau est requis');
      return;
    }

    setIsCreating(true);

    try {
      const newReseau = await createReseau({
        nom: newReseauNom.trim(),
        logo: newReseauLogoUri || null,
      });

      setShowCreateModal(false);
      setNewReseauNom('');
      setNewReseauLogoUri(null);

      if (onReseauCreated) {
        onReseauCreated(newReseau);
      }

      Alert.alert('Succès', 'Réseau créé avec succès');
    } catch (error: any) {
      console.error('Error creating reseau:', error);
      Alert.alert('Erreur', error.response?.data?.message || 'Impossible de créer le réseau');
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={PaymentServiceSelectorStyles.container}>
        {[1, 2, 3].map((index) => (
          <View key={index} style={[PaymentServiceSelectorStyles.cardContainer, { marginRight: spacing.md }]}>
            <View style={[PaymentServiceSelectorStyles.skeletonCard, { backgroundColor: colors.border, borderRadius: radius.lg }]}>
              <View style={[PaymentServiceSelectorStyles.skeletonCircle, { backgroundColor: colors.border, borderRadius: radius.full }]} />
              <View style={[PaymentServiceSelectorStyles.skeletonText, { backgroundColor: colors.border, borderRadius: radius.sm }]} />
            </View>
          </View>
        ))}
      </ScrollView>
    );
  }

  if (safeReseaux.length === 0) {
    return null;
  }

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={PaymentServiceSelectorStyles.container}>
        {safeReseaux
          .filter((reseau) => !!reseau && !!reseau.id)
          .map((reseau) => {
            const isSelected = selectedId === reseau.id;
            const networkColor = getNetworkColor(reseau.code, colors);
            const initials = reseau.code ? reseau.code.substring(0, 2).toUpperCase() : '??';
            const logo = getNetworkLogo(reseau.code, reseau.logo);

            return (
              <View key={reseau.id} style={[PaymentServiceSelectorStyles.cardContainer, { marginRight: spacing.md }]}>
                <Pressable
                  onPress={() => onSelect(reseau.id)}
                  onLongPress={() => handleEditReseau(reseau)}
                  delayLongPress={500}
                >
                  <Card
                    variant="selectable"
                    selected={isSelected}
                  >
                  <View style={PaymentServiceSelectorStyles.cardContent}>
                    {logo ? (
                      <Image
                        source={logo}
                        style={[PaymentServiceSelectorStyles.logo, { borderRadius: radius.full }]}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={[PaymentServiceSelectorStyles.circle, { backgroundColor: networkColor, borderRadius: radius.full }]}>
                        <Text style={[PaymentServiceSelectorStyles.initials, { color: 'white' }]}>
                          {initials}
                        </Text>
                      </View>
                    )}
                    <Text style={[typography.caption, { color: colors.textPrimary, marginTop: spacing.xs }]}>
                      {reseau.nom || 'Réseau inconnu'}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            </View>
          );
          })}

        {/* Option "Autre" pour créer un nouveau réseau */}
        <View style={[PaymentServiceSelectorStyles.cardContainer, { marginRight: spacing.md }]}>
          <Card
            variant="selectable"
            selected={false}
            onPress={() => setShowCreateModal(true)}
          >
            <View style={PaymentServiceSelectorStyles.cardContent}>
              <View style={[PaymentServiceSelectorStyles.circle, { backgroundColor: colors.primary, borderRadius: radius.full }]}>
                <Plus size={24} color="white" />
              </View>
              <Text style={[typography.caption, { color: colors.textPrimary, marginTop: spacing.xs }]}>
                Autre
              </Text>
            </View>
          </Card>
        </View>
      </ScrollView>

      {/* Modal de création de réseau */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={[PaymentServiceSelectorStyles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[PaymentServiceSelectorStyles.modalHeader, { borderBottomColor: colors.line }]}>
            <Text style={[typography.h2, { color: colors.ink }]}>
              Nouveau réseau
            </Text>
            <Pressable onPress={() => setShowCreateModal(false)} style={PaymentServiceSelectorStyles.closeButton}>
              <X size={24} color={colors.ink} />
            </Pressable>
          </View>

          <View style={PaymentServiceSelectorStyles.modalContent}>
            <Text style={[typography.body, { color: colors.ink, marginBottom: 8 }]}>
              Nom du réseau *
            </Text>
            <TextInput
              style={[PaymentServiceSelectorStyles.input, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.ink }]}
              placeholder="Ex: Coris Money"
              placeholderTextColor={colors.inkFaint}
              value={newReseauNom}
              onChangeText={setNewReseauNom}
            />

            <Text style={[typography.body, { color: colors.ink, marginBottom: 8, marginTop: 16 }]}>
              Logo du réseau (optionnel)
            </Text>

            {newReseauLogoUri ? (
              <View style={PaymentServiceSelectorStyles.logoPreviewContainer}>
                <Image source={{ uri: newReseauLogoUri }} style={PaymentServiceSelectorStyles.logoPreview} />
                <Pressable
                  onPress={() => setNewReseauLogoUri(null)}
                  style={[PaymentServiceSelectorStyles.removeLogoButton, { backgroundColor: colors.brick }]}
                >
                  <X size={16} color={colors.surface} />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={handleSelectLogo}
                style={[PaymentServiceSelectorStyles.logoPickerButton, { backgroundColor: colors.surface, borderColor: colors.line }]}
              >
                <ImageIcon size={24} color={colors.inkSoft} />
                <Text style={[typography.body, { color: colors.inkSoft, marginLeft: 8 }]}>
                  Sélectionner une image
                </Text>
              </Pressable>
            )}

            <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 8 }]}>
              Le code sera déduit automatiquement à partir du nom.
            </Text>
          </View>

          <View style={[PaymentServiceSelectorStyles.modalFooter, { borderTopColor: colors.line }]}>
            <Pressable
              onPress={handleCreateReseau}
              disabled={isCreating || !newReseauNom.trim()}
              style={[
                PaymentServiceSelectorStyles.createButton,
                {
                  backgroundColor: isCreating || !newReseauNom.trim() ? colors.inkSoft : colors.forest,
                },
              ]}
            >
              {isCreating ? (
                <ActivityIndicator size="small" color={colors.surface} />
              ) : (
                <Text style={[typography.body, { color: colors.surface, fontWeight: '600' }]}>
                  Créer le réseau
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      <EditReseauModal
        isVisible={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingReseau(null);
        }}
        onUpdate={handleUpdateReseau}
        isLoading={isUpdating}
        initialData={{
          nom: editingReseau?.nom || '',
          logo: editingReseau?.logo || null,
        }}
      />
    </>
  );
}

const PaymentServiceSelectorStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
  },
  cardContainer: {
    width: 100,
  },
  cardContent: {
    alignItems: 'center',
  },
  circle: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    fontSize: 16,
    fontWeight: '600',
  },
  logo: {
    width: 48,
    height: 48,
  },
  skeletonCard: {
    width: 100,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  skeletonCircle: {
    width: 48,
    height: 48,
    marginBottom: 8,
  },
  skeletonText: {
    width: 60,
    height: 12,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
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
  modalContent: {
    flex: 1,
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
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
  },
  createButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
});
