import React, { useEffect, useRef, useState } from 'react';
import { Animated, AccessibilityInfo, Easing, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Fingerprint, Check } from 'lucide-react-native';
import { useTheme } from '../../theme';

const SIZE = 140;
const STROKE = 8;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface Props {
  durationMs?: number;
  disabled?: boolean;
  onConfirmed: () => void;
  onHoldChange?: (holding: boolean) => void;
}

export function HoldToConfirmButton({ durationMs = 1000, disabled = false, onConfirmed, onHoldChange }: Props) {
  const { colors, spacing, typography } = useTheme();
  const progress = useRef(new Animated.Value(0)).current;
  const running = useRef<Animated.CompositeAnimation | null>(null);
  const holdingRef = useRef(false);
  const confirmedRef = useRef(false);
  const [holding, setHolding] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [tooShort, setTooShort] = useState(false);

  const setHold = (v: boolean) => {
    holdingRef.current = v;
    setHolding(v);
    onHoldChange?.(v);
  };

  const handlePressIn = () => {
    if (disabled || confirmedRef.current || holdingRef.current) return;
    setTooShort(false);
    setHold(true);
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: durationMs,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    running.current = anim;
    anim.start(({ finished }) => {
      if (!finished) return;
      confirmedRef.current = true;
      setConfirmed(true);
      setHold(false);
      Vibration.vibrate(50);
      AccessibilityInfo.announceForAccessibility('Le client a confirmé');
      onConfirmed();
    });
  };

  const handlePressOut = () => {
    if (!holdingRef.current || confirmedRef.current) return;
    running.current?.stop();
    setHold(false);
    setTooShort(true);
    Animated.timing(progress, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  };

  useEffect(() => () => {
    running.current?.stop();
    onHoldChange?.(false);
  }, []);

  const dashOffset = progress.interpolate({ inputRange: [0, 1], outputRange: [CIRC, 0] });

  const caption = confirmed
    ? 'Consentement enregistré'
    : holding
      ? 'Ne relâchez pas'
      : tooShort
        ? "Trop court : maintenez jusqu'à la fin du cercle"
        : "Maintenez le pouce sur l'empreinte pendant 1 seconde";

  return (
    <View style={styles.container}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || confirmed}
        hitSlop={20}
        pressRetentionOffset={{ top: 400, bottom: 400, left: 400, right: 400 }}
        accessibilityRole="button"
        accessibilityLabel="Le client confirme, maintenir appuyé une seconde"
        accessibilityState={{ disabled: disabled || confirmed }}
      >
        <View style={[styles.button, { backgroundColor: confirmed ? colors.forest : colors.surface, opacity: disabled ? 0.5 : 1 }]}>
          <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.line} strokeWidth={STROKE} fill="none" />
            <AnimatedCircle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              stroke={colors.forest}
              strokeWidth={STROKE}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={dashOffset}
              rotation={-90}
              origin={`${SIZE / 2}, ${SIZE / 2}`}
            />
          </Svg>
          {confirmed ? (
            <Check size={40} color={colors.surface} />
          ) : (
            <Fingerprint size={58} color={holding ? colors.forest : colors.inkSoft} />
          )}
        </View>
      </Pressable>

      <Text style={[typography.caption, { color: confirmed ? colors.forest : colors.inkSoft, marginTop: spacing.md, textAlign: 'center' }]}>
        {caption}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
});