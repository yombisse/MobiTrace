import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, Image } from 'react-native';
import { launchCamera, launchImageLibrary, ImagePickerResponse, Asset } from 'react-native-image-picker';
import { useTheme } from '../../theme';
import { Camera, Image as ImageIcon, X } from 'lucide-react-native';

interface ProfilePhotoPickerProps {
  currentPhoto?: string;
  onPhotoSelected: (photoUri: string) => void;
  size?: number;
  editable?: boolean;
}

export function ProfilePhotoPicker({
  currentPhoto,
  onPhotoSelected,
  size = 120,
  editable = true,
}: ProfilePhotoPickerProps) {
  const { colors, spacing, radius } = useTheme();
  const [showOptions, setShowOptions] = useState(false);

  const handleCamera = async () => {
    setShowOptions(false);
    const result = await launchCamera({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 500,
      maxHeight: 500,
      saveToPhotos: true,
    });

    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      if (result.errorCode === 'camera_unavailable' || result.errorCode === 'permission') {
        Alert.alert('Permission refusée', 'Veuillez autoriser l\'accès à la caméra dans les paramètres de votre appareil');
      } else {
        Alert.alert('Erreur', 'Impossible d\'accéder à la caméra');
      }
      return;
    }

    if (result.assets && result.assets[0]) {
      onPhotoSelected(result.assets[0].uri!);
    }
  };

  const handleGallery = async () => {
    setShowOptions(false);
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 500,
      maxHeight: 500,
      selectionLimit: 1,
    });

    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      if (result.errorCode === 'camera_unavailable' || result.errorCode === 'permission') {
        Alert.alert('Permission refusée', 'Veuillez autoriser l\'accès à la galerie dans les paramètres de votre appareil');
      } else {
        Alert.alert('Erreur', 'Impossible d\'accéder à la galerie');
      }
      return;
    }

    if (result.assets && result.assets[0]) {
      onPhotoSelected(result.assets[0].uri!);
    }
  };

  const handleRemove = () => {
    setShowOptions(false);
    onPhotoSelected('');
  };

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => editable && setShowOptions(true)}
        style={[
          styles.photoContainer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.mint,
          },
        ]}
      >
        {currentPhoto ? (
          <Image
            source={{ uri: currentPhoto }}
            style={[
              styles.photo,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
              },
            ]}
          />
        ) : (
          <View style={[styles.placeholder, { width: size, height: size, borderRadius: size / 2 }]}>
            <ImageIcon size={size * 0.4} color={colors.forestDeep} />
          </View>
        )}

        {editable && (
          <View style={[styles.editBadge, { backgroundColor: colors.forest }]}>
            <Camera size={16} color={colors.surface} />
          </View>
        )}
      </Pressable>

      {showOptions && (
        <View style={[styles.optionsContainer, { backgroundColor: colors.surface }]}>
          <Pressable onPress={handleCamera} style={styles.option}>
            <Camera size={20} color={colors.ink} />
            <Text style={[styles.optionText, { color: colors.ink }]}>Caméra</Text>
          </Pressable>
          <Pressable onPress={handleGallery} style={styles.option}>
            <ImageIcon size={20} color={colors.ink} />
            <Text style={[styles.optionText, { color: colors.ink }]}>Galerie</Text>
          </Pressable>
          {currentPhoto && (
            <Pressable onPress={handleRemove} style={styles.option}>
              <X size={20} color={colors.brick} />
              <Text style={[styles.optionText, { color: colors.brick }]}>Supprimer</Text>
            </Pressable>
          )}
          <Pressable onPress={() => setShowOptions(false)} style={styles.option}>
            <Text style={[styles.optionText, { color: colors.inkSoft }]}>Annuler</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  photoContainer: {
    overflow: 'hidden',
  },
  photo: {
    resizeMode: 'cover',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  optionsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 12,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '500',
  },
});
