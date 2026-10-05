import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Text,
  Pressable,
  ActivityIndicator,
  Alert,
  Modal,
  Image,
} from 'react-native';
import { Camera, useCameraDevices, useCameraPermission, usePhotoOutput } from 'react-native-vision-camera';
import { useTheme } from '../../theme';
import { X, Camera as CameraIcon, Check, RotateCw } from 'lucide-react-native';
import ImageResizer from 'react-native-image-resizer';

const { width, height } = Dimensions.get('window');

// ID-1 ratio: 85.6mm x 53.98mm = 1.586:1
const ID1_RATIO = 1.586;
const CARD_WIDTH = width * 0.85;
const CARD_HEIGHT = CARD_WIDTH / ID1_RATIO;

interface CNIBCameraScreenProps {
  isVisible: boolean;
  onClose: () => void;
  onCapture: (uri: string) => void;
  face: 'recto' | 'verso';
}

export function CNIBCameraScreen({
  isVisible,
  onClose,
  onCapture,
  face,
}: CNIBCameraScreenProps) {
  const { colors, typography } = useTheme();
  const cameraRef = useRef<any>(null);
  const { hasPermission, requestPermission } = useCameraPermission();
  const devices = useCameraDevices();
  const device = devices.find((d: any) => d.position === 'back');

  // VisionCamera v5: create PhotoOutput
  const photoOutput = usePhotoOutput();

  const [isCameraReady, setIsCameraReady] = useState(false);

  // Mark camera as ready when it becomes active
  useEffect(() => {
    if (isVisible && device) {
      const timer = setTimeout(() => setIsCameraReady(true), 500);
      return () => clearTimeout(timer);
    }
  }, [isVisible, device]);

  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [croppedUri, setCroppedUri] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Request permission on mount
  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission, requestPermission]);

  const handleCapture = async () => {
    if (!cameraRef.current || isCapturing || !isCameraReady) return;

    setIsCapturing(true);

    try {
      if (photoOutput) {
        // VisionCamera v5: use PhotoOutput
        const photo = await photoOutput.capturePhoto({}, {});
        const path = await photo.saveToTemporaryFileAsync();
        // VisionCamera v5 returns plain filesystem paths, React Native expects file:// URIs
        const uri = `file://${path}`;
        setCapturedUri(uri);
        photo.dispose();
      } else {
        throw new Error('PhotoOutput not available');
      }
    } catch (error) {
      console.error('Capture error:', error);
      Alert.alert('Erreur', 'Impossible de capturer la photo');
      setIsCapturing(false);
    }
  };

  // Process image when captured
  useEffect(() => {
    if (capturedUri && !croppedUri) {
      processImage(capturedUri);
    }
  }, [capturedUri]);

  const processImage = async (uri: string) => {
    setIsProcessing(true);

    try {
      // Get image dimensions
      Image.getSize(uri, (imgWidth, imgHeight) => {
        // Calculate scale between screen and captured image
        const scaleX = imgWidth / width;
        const scaleY = imgHeight / height;

        // Calculate crop area (the frame rectangle in the image)
        const cropX = Math.round(((width - CARD_WIDTH) / 2) * scaleX);
        const cropY = Math.round(((height - CARD_HEIGHT) / 2) * scaleY);
        const cropWidth = Math.round(CARD_WIDTH * scaleX);
        const cropHeight = Math.round(CARD_HEIGHT * scaleY);

        console.log('Crop params:', { cropX, cropY, cropWidth, cropHeight, imgWidth, imgHeight });

        // Resize with 'cover' mode to avoid black background
        // This will crop to maintain aspect ratio without adding padding
        const maxDimension = Math.max(cropWidth, cropHeight);
        const scale = maxDimension > 2000 ? 2000 / maxDimension : 1;
        const targetWidth = Math.round(cropWidth * scale);
        const targetHeight = Math.round(cropHeight * scale);

        ImageResizer.createResizedImage(
          uri,
          targetWidth,
          targetHeight,
          'JPEG',
          85,
          0,
          undefined,
          false,
          { mode: 'cover' }
        )
          .then((resizedImage) => {
            setCroppedUri(resizedImage.uri);
            setIsProcessing(false);
            setIsCapturing(false);
          })
          .catch((err) => {
            console.error('Resize error:', err);
            // Fallback: use original image
            setCroppedUri(uri);
            setIsProcessing(false);
            setIsCapturing(false);
          });
      }, (error) => {
        console.error('Get size error:', error);
        // Fallback: use original image
        setCroppedUri(uri);
        setIsProcessing(false);
        setIsCapturing(false);
      });
    } catch (error) {
      console.error('Process error:', error);
      setCroppedUri(uri);
      setIsProcessing(false);
      setIsCapturing(false);
    }
  };

  const handleRetake = () => {
    setCapturedUri(null);
    setCroppedUri(null);
    setIsCapturing(false);
  };

  const handleValidate = () => {
    if (croppedUri) {
      onCapture(croppedUri);
      handleClose();
    }
  };

  const handleClose = () => {
    setCapturedUri(null);
    setCroppedUri(null);
    setIsCapturing(false);
    onClose();
  };

  const guideText = face === 'recto' 
    ? 'Alignez la carte dans le cadre' 
    : 'Retournez la carte';

  if (!hasPermission) {
    return (
      <Modal visible={isVisible} animationType="slide" onRequestClose={onClose}>
        <View style={[styles.container, { backgroundColor: colors.surface }]}>
          <View style={styles.permissionContainer}>
            <Text style={[typography.body, { color: colors.ink, textAlign: 'center', marginBottom: 16 }]}>
              Permission caméra requise
            </Text>
            <Pressable
              onPress={requestPermission}
              style={[styles.button, { backgroundColor: colors.forest }]}
            >
              <Text style={[typography.body, { color: colors.surface }]}>
                Autoriser
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    );
  }

  if (!device) {
    return (
      <Modal visible={isVisible} animationType="slide" onRequestClose={onClose}>
        <View style={[styles.container, { backgroundColor: colors.surface }]}>
          <View style={styles.errorContainer}>
            <Text style={[typography.body, { color: colors.ink }]}>
              Caméra non disponible
            </Text>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={isVisible} animationType="slide" onRequestClose={handleClose}>
      <View style={styles.container}>
        {croppedUri ? (
          // Preview mode
          <View style={styles.previewContainer}>
            <View style={styles.previewHeader}>
              <Pressable onPress={handleClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.surface} />
              </Pressable>
              <Text style={[typography.body, { color: colors.surface, fontWeight: '600' }]}>
                {face === 'recto' ? 'Recto' : 'Verso'}
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <View style={styles.imageContainer}>
              <Image
                source={{ uri: croppedUri }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            </View>

            <View style={styles.previewActions}>
              <Pressable
                onPress={handleRetake}
                style={[styles.previewButton, { backgroundColor: colors.surface }]}
              >
                <RotateCw size={20} color={colors.ink} />
                <Text style={[typography.body, { color: colors.ink, marginLeft: 8 }]}>
                  Reprendre
                </Text>
              </Pressable>

              <Pressable
                onPress={handleValidate}
                style={[styles.previewButton, { backgroundColor: colors.forest }]}
              >
                <Check size={20} color={colors.surface} />
                <Text style={[typography.body, { color: colors.surface, marginLeft: 8 }]}>
                  Valider
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          // Camera mode
          <>
            <Camera
              ref={cameraRef}
              style={styles.camera}
              device={device}
              isActive={isVisible && !croppedUri}
              outputs={[photoOutput]}
            />

            {/* Dark overlay outside frame */}
            <View style={styles.overlay}>
              {/* Top dark area */}
              <View style={[styles.darkArea, { top: 0, height: (height - CARD_HEIGHT) / 2 }]} />
              {/* Bottom dark area */}
              <View style={[styles.darkArea, { bottom: 0, height: (height - CARD_HEIGHT) / 2 }]} />
              {/* Left dark area */}
              <View style={[styles.darkArea, { left: 0, width: (width - CARD_WIDTH) / 2, top: (height - CARD_HEIGHT) / 2, bottom: (height - CARD_HEIGHT) / 2 }]} />
              {/* Right dark area */}
              <View style={[styles.darkArea, { right: 0, width: (width - CARD_WIDTH) / 2, top: (height - CARD_HEIGHT) / 2, bottom: (height - CARD_HEIGHT) / 2 }]} />

              {/* Frame border */}
              <View
                style={[
                  styles.frame,
                  {
                    width: CARD_WIDTH,
                    height: CARD_HEIGHT,
                    borderColor: colors.forest,
                  },
                ]}
              />
            </View>

            {/* Guide text */}
            <View style={styles.guideTextContainer}>
              <Text style={[typography.body, { color: colors.surface, textAlign: 'center' }]}>
                {guideText}
              </Text>
            </View>

            {/* Header */}
            <View style={styles.header}>
              <Pressable onPress={handleClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.surface} />
              </Pressable>
              <Text style={[typography.body, { color: colors.surface, fontWeight: '600' }]}>
                {face === 'recto' ? 'Recto' : 'Verso'}
              </Text>
              <View style={{ width: 24 }} />
            </View>

            {/* Capture button */}
            <View style={styles.captureContainer}>
              {isProcessing ? (
                <ActivityIndicator size="large" color={colors.forest} />
              ) : (
                <Pressable
                  onPress={handleCapture}
                  disabled={isCapturing}
                  style={[styles.captureButton, { borderColor: colors.surface }]}
                  hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                >
                  <View
                    style={[
                      styles.captureButtonInner,
                      { backgroundColor: isCapturing ? colors.inkSoft : colors.surface },
                    ]}
                  />
                </Pressable>
              )}
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  darkArea: {
    position: 'absolute',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  frame: {
    position: 'absolute',
    borderWidth: 3,
    borderRadius: 12,
    top: (height - CARD_HEIGHT) / 2,
    left: (width - CARD_WIDTH) / 2,
  },
  guideTextContainer: {
    position: 'absolute',
    top: (height - CARD_HEIGHT) / 2 - 40,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
  },
  captureContainer: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: width * 0.9,
    height: (width * 0.9) / ID1_RATIO,
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 32,
    paddingBottom: 40,
    gap: 16,
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
