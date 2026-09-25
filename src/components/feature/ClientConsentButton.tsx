import React, { useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Vibration, Animated } from 'react-native';
import { useTheme } from '../../theme';
import { Fingerprint } from 'lucide-react-native';

interface ClientConsentButtonProps {
  onConfirm: () => void;
  disabled?: boolean;
  isLoading?: boolean;
}

export function ClientConsentButton({
  onConfirm,
  disabled = false,
  isLoading = false,
}: ClientConsentButtonProps) {
  const { colors, spacing, typography } = useTheme();
  const [progress, setProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const scanLineY = useRef(new Animated.Value(0));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePressIn = () => {
    console.log('handlePressIn called');
    if (disabled || isLoading) {
      console.log('Disabled or isLoading, returning');
      return;
    }

    console.log('Starting scan');
    setIsScanning(true);
    setProgress(0);
    let startTime = Date.now();

    // Animation de la ligne de scan
    const scanAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineY.current, {
          toValue: 100,
          duration: 800,
          useNativeDriver: false,
        }),
        Animated.timing(scanLineY.current, {
          toValue: 0,
          duration: 800,
          useNativeDriver: false,
        }),
      ])
    );
    scanAnimation.start();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min(elapsed / 1000, 1);
      setProgress(newProgress);
      console.log('Progress:', newProgress);

      if (newProgress < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();

    timerRef.current = setTimeout(() => {
      console.log('Scan complete, calling onConfirm');
      scanAnimation.stop();
      try {
        Vibration.vibrate([50, 100, 50]);
      } catch (err) {
        console.log('Vibration failed, but continuing:', err);
      }
      setProgress(0);
      setIsScanning(false);
      onConfirm();
    }, 1000);
  };

  const handlePressOut = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    scanLineY.current.stopAnimation();
    setProgress(0);
    setIsScanning(false);
  };

  return (
    <View style={styles.container}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || isLoading}
        style={styles.pressableArea}
      >
        <View style={[styles.fingerprintContainer, { borderColor: isScanning ? colors.forest : colors.line }]}>
          <View style={[styles.fingerprintBg, { backgroundColor: colors.background }]}>
            <Fingerprint 
              size={64} 
              color={isScanning ? colors.forest : colors.inkSoft} 
              style={[
                styles.fingerprintIcon,
                isScanning && { opacity: 0.5 + progress * 0.5 }
              ]}
            />
            
            {/* Ligne de scan animée */}
            {isScanning && (
              <Animated.View
                style={[
                  styles.scanLine,
                  {
                    backgroundColor: colors.forest,
                    top: scanLineY.current.interpolate({
                      inputRange: [0, 100],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            )}

            {/* Cercle de progression */}
            {isScanning && (
              <View style={[styles.progressRing, { borderColor: colors.forest }]}>
                <View 
                  style={[
                    styles.progressFill,
                    { 
                      backgroundColor: colors.forest,
                      transform: [{ rotate: `${progress * 360}deg` }]
                    }
                  ]}
                />
              </View>
            )}
          </View>
        </View>
      </Pressable>

      <Text style={[typography.caption, { color: colors.inkSoft, marginTop: spacing.sm, textAlign: 'center' }]}>
        {isLoading ? 'Confirmation en cours...' : isScanning ? 'Scan biométrique en cours...' : 'Maintenez l\'appui pour scanner'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  pressableArea: {
    alignItems: 'center',
  },
  fingerprintContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  fingerprintBg: {
    width: 108,
    height: 108,
    borderRadius: 54,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  fingerprintIcon: {
    zIndex: 1,
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    zIndex: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  progressRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    zIndex: 0,
  },
  progressFill: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
    borderLeftColor: 'transparent',
    zIndex: 0,
  },
});
