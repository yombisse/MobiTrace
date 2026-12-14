import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import { useTheme } from '../../theme';
import { Check, Hand } from 'lucide-react-native';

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
  const [isHolding, setIsHolding] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => () => animationRef.current?.stop(), []);

  const resetHold = () => {
    animationRef.current?.stop();
    animationRef.current = null;
    progress.setValue(0);
    setIsHolding(false);
  };

  const handlePressIn = () => {
    if (disabled || isLoading) return;

    setIsHolding(true);
    progress.setValue(0);
    animationRef.current = Animated.timing(progress, {
      toValue: 1,
      duration: 1200,
      useNativeDriver: false,
    });
    animationRef.current.start(({ finished }) => {
      animationRef.current = null;
      setIsHolding(false);
      if (!finished) return;

      Vibration.vibrate(45);
      onConfirm();
    });
  };

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Maintenir pour confirmer le consentement du client"
        accessibilityHint="Maintenez le bouton jusqu’à la fin de la progression."
        accessibilityState={{ disabled: disabled || isLoading }}
        onPressIn={handlePressIn}
        onPressOut={resetHold}
        disabled={disabled || isLoading}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.forest },
          (disabled || isLoading) && styles.disabled,
          pressed && !disabled && !isLoading && styles.pressed,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.progressFill,
            {
              width: progressWidth,
              backgroundColor: colors.forestDeep,
            },
          ]}
        />
        <View style={styles.buttonContent}>
          {isLoading ? (
            <ActivityIndicator size="small" color={colors.surface} />
          ) : isHolding ? (
            <Check size={19} color={colors.surface} />
          ) : (
            <Hand size={19} color={colors.surface} />
          )}
          <Text style={[typography.body, styles.buttonLabel, { color: colors.surface }]}>
            {isLoading
              ? 'Enregistrement...'
              : isHolding
                ? 'Continuez à maintenir...'
                : 'Maintenir pour confirmer'}
          </Text>
        </View>
      </Pressable>

      <Text style={[typography.micro, { color: colors.inkSoft, marginTop: spacing.sm }]}>
        Maintenez pendant un instant pour confirmer l’accord du client.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 2,
  },
  button: {
    width: '100%',
    minHeight: 54,
    borderRadius: 15,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  buttonLabel: {
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.92,
  },
});
