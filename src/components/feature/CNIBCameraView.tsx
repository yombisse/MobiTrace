import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Camera } from 'react-native-vision-camera';
import { useTheme } from '../../theme';

const { width, height } = Dimensions.get('window');

interface CNIBCameraViewProps {
  isActive: boolean;
  device: any;
}

export function CNIBCameraView({ isActive, device }: CNIBCameraViewProps) {
  const { colors } = useTheme();

  if (!device) {
    return (
      <View style={[styles.container, { backgroundColor: colors.surface }]}>
        <View style={styles.errorContainer}>
          <View style={[styles.errorBox, { borderColor: colors.brick }]} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        style={styles.camera}
        device={device}
        isActive={isActive}
        // Note: frameProcessor removed for Vision Camera v5 compatibility
        // OCR integration will require updating to the new v5 API
      />
      <View style={styles.overlay}>
        <View style={[styles.corner, styles.topLeft, { borderColor: colors.mint }]} />
        <View style={[styles.corner, styles.topRight, { borderColor: colors.mint }]} />
        <View style={[styles.corner, styles.bottomLeft, { borderColor: colors.mint }]} />
        <View style={[styles.corner, styles.bottomRight, { borderColor: colors.mint }]} />
        <View style={[styles.guideLine, styles.topGuide, { backgroundColor: colors.mint }]} />
        <View style={[styles.guideLine, styles.bottomGuide, { backgroundColor: colors.mint }]} />
        <View style={[styles.guideLine, styles.leftGuide, { backgroundColor: colors.mint }]} />
        <View style={[styles.guideLine, styles.rightGuide, { backgroundColor: colors.mint }]} />
      </View>
    </View>
  );
}

const CARD_WIDTH = width * 0.85;
const CARD_HEIGHT = CARD_WIDTH * 0.63; // Standard ID card ratio
const CORNER_SIZE = 20;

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
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderWidth: 3,
  },
  topLeft: {
    top: (height - CARD_HEIGHT) / 2,
    left: (width - CARD_WIDTH) / 2,
    borderBottomWidth: 0,
    borderRightWidth: 0,
  },
  topRight: {
    top: (height - CARD_HEIGHT) / 2,
    right: (width - CARD_WIDTH) / 2,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
  },
  bottomLeft: {
    bottom: (height - CARD_HEIGHT) / 2,
    left: (width - CARD_WIDTH) / 2,
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  bottomRight: {
    bottom: (height - CARD_HEIGHT) / 2,
    right: (width - CARD_WIDTH) / 2,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  guideLine: {
    position: 'absolute',
    opacity: 0.5,
  },
  topGuide: {
    top: (height - CARD_HEIGHT) / 2,
    left: (width - CARD_WIDTH) / 2 + CORNER_SIZE,
    right: (width - CARD_WIDTH) / 2 + CORNER_SIZE,
    height: 1,
  },
  bottomGuide: {
    bottom: (height - CARD_HEIGHT) / 2,
    left: (width - CARD_WIDTH) / 2 + CORNER_SIZE,
    right: (width - CARD_WIDTH) / 2 + CORNER_SIZE,
    height: 1,
  },
  leftGuide: {
    left: (width - CARD_WIDTH) / 2,
    top: (height - CARD_HEIGHT) / 2 + CORNER_SIZE,
    bottom: (height - CARD_HEIGHT) / 2 + CORNER_SIZE,
    width: 1,
  },
  rightGuide: {
    right: (width - CARD_WIDTH) / 2,
    top: (height - CARD_HEIGHT) / 2 + CORNER_SIZE,
    bottom: (height - CARD_HEIGHT) / 2 + CORNER_SIZE,
    width: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorBox: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
});
