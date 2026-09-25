import React, { useState } from 'react';
import { View, StyleSheet, Text, Pressable, Image, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../theme';
import { Camera, X, RefreshCw } from 'lucide-react-native';
import { launchCamera, ImagePickerResponse } from 'react-native-image-picker';

interface CNIBPhotoPickerProps {
  rectoUri: string | null;
  versoUri: string | null;
  onRectoChange: (uri: string | null) => void;
  onVersoChange: (uri: string | null) => void;
  onScan: () => void;
  isScanning?: boolean;
}

export function CNIBPhotoPicker({
  rectoUri,
  versoUri,
  onRectoChange,
  onVersoChange,
  onScan,
  isScanning = false,
}: CNIBPhotoPickerProps) {
  const { colors, typography } = useTheme();

  const handleCaptureRecto = async () => {
    const result: ImagePickerResponse = await launchCamera({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 800,
      maxHeight: 800,
      saveToPhotos: false,
    });

    if (result.didCancel) return;

    if (result.errorCode) {
      Alert.alert('Erreur', 'Impossible d\'accéder à la caméra');
      return;
    }

    if (result.assets && result.assets[0]) {
      onRectoChange(result.assets[0].uri!);
    }
  };

  const handleCaptureVerso = async () => {
    const result: ImagePickerResponse = await launchCamera({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 800,
      maxHeight: 800,
      saveToPhotos: false,
    });

    if (result.didCancel) return;

    if (result.errorCode) {
      Alert.alert('Erreur', 'Impossible d\'accéder à la caméra');
      return;
    }

    if (result.assets && result.assets[0]) {
      onVersoChange(result.assets[0].uri!);
    }
  };

  const canScan = rectoUri !== null && versoUri !== null && !isScanning;

  return (
    <View style={styles.container}>
      <View style={styles.photosRow}>
        <PhotoInput
          label="CNI Recto"
          uri={rectoUri}
          onPress={handleCaptureRecto}
          onClear={() => onRectoChange(null)}
          colors={colors}
          typography={typography}
        />

        <PhotoInput
          label="CNI Verso"
          uri={versoUri}
          onPress={handleCaptureVerso}
          onClear={() => onVersoChange(null)}
          colors={colors}
          typography={typography}
        />
      </View>

      {canScan && (
        <Pressable
          onPress={onScan}
          style={[styles.scanButton, { backgroundColor: colors.forest }]}
        >
          {isScanning ? (
            <ActivityIndicator size="small" color={colors.surface} />
          ) : (
            <>
              <RefreshCw size={20} color={colors.surface} />
              <Text style={[typography.body, { color: colors.surface, fontWeight: '600', marginLeft: 8 }]}>
                Analyser la pièce
              </Text>
            </>
          )}
        </Pressable>
      )}

      {isScanning && (
        <Text style={[typography.caption, { color: colors.inkSoft, textAlign: 'center', marginTop: 8 }]}>
          Analyse de la pièce en cours...
        </Text>
      )}
    </View>
  );
}

interface PhotoInputProps {
  label: string;
  uri: string | null;
  onPress: () => void;
  onClear: () => void;
  colors: any;
  typography: any;
}

function PhotoInput({ label, uri, onPress, onClear, colors, typography }: PhotoInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={{ marginBottom: 16, flex: 1 }}>
      <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: 4 }]}>
        {label}
      </Text>

      {uri ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            paddingHorizontal: 16,
            height: 48,
            borderColor: isFocused ? colors.forest : colors.line,
            borderRadius: 8,
            backgroundColor: colors.surface,
          }}
        >
          <Image source={{ uri }} style={{ width: 60, height: 38, borderRadius: 4 }} />
          <Pressable
            onPress={onClear}
            style={{ marginLeft: 'auto' }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={20} color={colors.brick} />
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={onPress}
          onPressIn={() => setIsFocused(true)}
          onPressOut={() => setIsFocused(false)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            paddingHorizontal: 16,
            height: 48,
            borderColor: isFocused ? colors.forest : colors.line,
            borderRadius: 8,
            backgroundColor: colors.surface,
          }}
        >
          <Camera size={20} color={colors.inkSoft} />
          <Text style={[typography.body, { color: colors.inkSoft, marginLeft: 8 }]}>
            Capturer la photo
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  photosRow: {
    flexDirection: 'row',
    gap: 12,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 16,
  },
});
