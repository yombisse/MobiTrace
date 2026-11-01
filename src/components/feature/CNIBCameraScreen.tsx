import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Text,
  Pressable,
  ActivityIndicator,
  Modal,
  Image,
} from 'react-native';
import { Camera, useCameraDevices, useCameraPermission, usePhotoOutput } from 'react-native-vision-camera';
import { useTheme } from '../../theme';
import { X, Check, RotateCw } from 'lucide-react-native';
import ImageEditor from '@react-native-community/image-editor';
import { computeCropRect } from '../../services/cnib/capture/cropToGuideFrame';
import { safeResizeImage } from '../../services/cnib/capture/safeResize';
import { deleteCnibFile } from '../../utils/cnibFiles';
import { logCnibImageMetadata, runCnibDiagnosticStage } from '../../services/cnib/diagnostics';
import { CNIB_MAX_LONG_SIDE, prepareCnibImage } from '../../services/cnib/capture/boundedImage';
import { Platform } from 'react-native';

const { width, height } = Dimensions.get('window');

// ID-1 ratio: 85.6mm x 53.98mm = 1.586:1
const ID1_RATIO = 1.586;
const CARD_WIDTH = width * 0.85;
const CARD_HEIGHT = CARD_WIDTH / ID1_RATIO;

interface CNIBCameraScreenProps {
  isVisible: boolean;
  onClose: () => void;
  onCapture: (uri: string, face: 'recto' | 'verso') => void | Promise<void>;
  onError: (message: string) => void;
  face: 'recto' | 'verso';
  diagnosticScanId: string;
}

export function CNIBCameraScreen({
  isVisible,
  onClose,
  onCapture,
  onError,
  face,
  diagnosticScanId,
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
        const { path } = await runCnibDiagnosticStage(diagnosticScanId, 'camera_capture', async () => {
          const capturedPhoto = await photoOutput.capturePhoto({}, {});
          try {
            const savedPath = await capturedPhoto.saveToTemporaryFileAsync();
            return { path: savedPath, photo: capturedPhoto };
          } catch (error) {
            capturedPhoto.dispose();
            throw error;
          }
        }).then(async ({ path: savedPath, photo: capturedPhoto }) => {
          capturedPhoto.dispose();
          return { path: savedPath };
        });
        // VisionCamera v5 returns plain filesystem paths, React Native expects file:// URIs
        const uri = `file://${path}`;
        await logCnibImageMetadata(diagnosticScanId, 'camera_capture_result', uri);
        setCapturedUri(uri);
      } else {
        throw new Error('PhotoOutput not available');
      }
    } catch (error) {
      if (__DEV__) console.error('[CNIB-CAMERA] Capture failed:', error instanceof Error ? error.name : 'UnknownError');
      onError('Impossible de capturer la photo. Réessayez ou utilisez le scanner documentaire.');
      setIsCapturing(false);
      onClose();
    }
  };

  const processImage = useCallback(async (uri: string) => {
    setIsProcessing(true);
    let boundedUri = uri;

    try {
      if (Platform.OS === 'android') {
        const prepared = await runCnibDiagnosticStage(diagnosticScanId, 'camera_bounded_decode', () => prepareCnibImage(uri));
        boundedUri = prepared.uri;
        await deleteCnibFile(prepared.thumbnailUri);
        await deleteCnibFile(uri);
      }
      // Get image dimensions
      const dimensions = await runCnibDiagnosticStage(diagnosticScanId, 'camera_read_dimensions', () => new Promise<{ width: number; height: number }>(
        (resolve, reject) => {
          Image.getSize(
            boundedUri,
            (imageWidth, imageHeight) => resolve({ width: imageWidth, height: imageHeight }),
            reject
          );
        }
      ));

      const { width: imageWidth, height: imageHeight } = dimensions;

      // Calculate crop area using the guide frame
      const guideFrame = {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        x: width > 0 && CARD_WIDTH > 0 ? (width - CARD_WIDTH) / 2 : 0,
        y: height > 0 && CARD_HEIGHT > 0 ? (height - CARD_HEIGHT) / 2 : 0,
      };

      const cropRect = computeCropRect(
        { width: imageWidth, height: imageHeight },
        { width: width > 0 ? width : 1, height: height > 0 ? height : 1 },
        guideFrame
      );

      // Crop the image
      const croppedResult = await runCnibDiagnosticStage(diagnosticScanId, 'camera_crop', () =>
        ImageEditor.cropImage(boundedUri, {
          offset: { x: cropRect.x, y: cropRect.y },
          size: { width: cropRect.width, height: cropRect.height },
        })
      );
      await logCnibImageMetadata(diagnosticScanId, 'camera_cropped', croppedResult.uri);

      // Keep the crop within the shared OCR image bound.
      const maxDimension = Math.max(cropRect.width, cropRect.height);
      const scale = maxDimension > 0 && maxDimension > CNIB_MAX_LONG_SIDE ? CNIB_MAX_LONG_SIDE / maxDimension : 1;
      const targetWidth = Math.round(cropRect.width * scale);
      const targetHeight = Math.round(cropRect.height * scale);

      const resizedUri = await runCnibDiagnosticStage(diagnosticScanId, 'camera_resize', () =>
        safeResizeImage(
          croppedResult.uri,
          targetWidth,
          targetHeight,
          'JPEG',
          85,
          0,
          undefined,
          false,
          { mode: 'contain', onlyScaleDown: true }
        )
      );
      await logCnibImageMetadata(diagnosticScanId, 'camera_resized', resizedUri);

      // Clean up temporary cropped file and original capture
      deleteCnibFile(croppedResult.uri);
      deleteCnibFile(boundedUri);

      setCroppedUri(resizedUri);
      setIsProcessing(false);
      setIsCapturing(false);
    } catch (error) {
      if (__DEV__) console.error('[CNIB-CAMERA] Image preparation failed:', error instanceof Error ? error.name : 'UnknownError');
      await deleteCnibFile(boundedUri);
      await deleteCnibFile(uri);
      setCroppedUri(null);
      setIsProcessing(false);
      setIsCapturing(false);
      onError('Image illisible ou mémoire insuffisante. Reprenez la photo ou utilisez le scanner documentaire.');
    }
  }, [diagnosticScanId, onError]);

  // Process image when captured and remove camera temporaries when replaced or closed.
  useEffect(() => {
    if (capturedUri && !croppedUri) processImage(capturedUri);
    return () => {
      deleteCnibFile(capturedUri);
      deleteCnibFile(croppedUri);
    };
  }, [capturedUri, croppedUri, processImage]);

  const handleRetake = async () => {
    await deleteCnibFile(capturedUri);
    await deleteCnibFile(croppedUri);
    setCapturedUri(null);
    setCroppedUri(null);
    setIsCapturing(false);
  };

  const handleValidate = async () => {
    if (croppedUri) {
      await onCapture(croppedUri, face);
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
              <View style={[styles.darkArea, { top: 0, height: height > 0 ? (height - CARD_HEIGHT) / 2 : 0 }]} />
              {/* Bottom dark area */}
              <View style={[styles.darkArea, { bottom: 0, height: height > 0 ? (height - CARD_HEIGHT) / 2 : 0 }]} />
              {/* Left dark area */}
              <View style={[styles.darkArea, { left: 0, width: width > 0 ? (width - CARD_WIDTH) / 2 : 0, top: height > 0 ? (height - CARD_HEIGHT) / 2 : 0, bottom: height > 0 ? (height - CARD_HEIGHT) / 2 : 0 }]} />
              {/* Right dark area */}
              <View style={[styles.darkArea, { right: 0, width: width > 0 ? (width - CARD_WIDTH) / 2 : 0, top: height > 0 ? (height - CARD_HEIGHT) / 2 : 0, bottom: height > 0 ? (height - CARD_HEIGHT) / 2 : 0 }]} />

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
    top: '50%',
    left: '50%',
    marginTop: -CARD_HEIGHT / 2,
    marginLeft: -CARD_WIDTH / 2,
  },
  guideTextContainer: {
    position: 'absolute',
    top: '50%',
    marginTop: -CARD_HEIGHT / 2 - 40,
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
