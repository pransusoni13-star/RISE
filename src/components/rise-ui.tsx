import React, { useEffect, useState } from "react";
import { useMotionPolicy } from "../services/useAppActivity";
import { Animated, Easing, Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { useRiseAppearance } from "../services/appearance";

export function RiseCard({ children, style }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[] }) {
  const { theme } = useRiseAppearance();
  return <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, style]}>{children}</View>;
}

export function RiseEyebrow({ children }: { children: React.ReactNode }) {
  const { theme } = useRiseAppearance();
  return <Text style={[styles.eyebrow, { color: theme.muted }]}>{children}</Text>;
}

export function RiseButton({
  label,
  onPress,
  disabled = false,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  const { theme } = useRiseAppearance();
  const primary = variant === "primary";
  const { animate } = useMotionPolicy();
  const scale = useState(() => new Animated.Value(1))[0];
  const lift = useState(() => new Animated.Value(0))[0];
  const change = (value: Animated.Value, toValue: number) => {
    value.stopAnimation();
    if (!animate) { value.setValue(toValue === 0 ? 0 : 1); return; }
    Animated.timing(value, { toValue, duration: 120, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  useEffect(() => { if (!animate || disabled) { scale.stopAnimation(); lift.stopAnimation(); scale.setValue(1); lift.setValue(0); } return () => { scale.stopAnimation(); lift.stopAnimation(); }; }, [animate, disabled, scale, lift]);
  return (
    <Animated.View style={{ width: "100%", transform: [{ scale }, { translateY: lift }] }}><Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => { if (!disabled) change(scale, .985); }}
      onPressOut={() => change(scale, 1)}
      onHoverIn={() => { if (animate && !disabled) change(lift, -1); }}
      onHoverOut={() => change(lift, 0)}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: primary ? theme.accent : "transparent",
          borderColor: primary ? theme.accent : theme.controlBorder,
        },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, { color: primary ? theme.accentInk : theme.text }]}>{label}</Text>
    </Pressable></Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 10, borderWidth: 1, padding: 16 },
  eyebrow: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  button: { minHeight: 50, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, paddingVertical: 12 },
  buttonText: { fontSize: 14, fontWeight: "600", textAlign: "center" },
  disabled: { opacity: 0.52 },
  pressed: { opacity: 0.72 },
});
