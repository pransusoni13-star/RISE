import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, LayoutAnimation, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useMotionPolicy } from "../services/useAppActivity";
import { useRiseAppearance } from "../services/appearance";

export function MotionEntrance({ children, direction = 1 }: { children: React.ReactNode; direction?: number }) {
  const { animate } = useMotionPolicy();
  const value = useState(() => new Animated.Value(animate ? 0 : 1))[0];
  const entered = useRef(false);
  useEffect(() => {
    if (entered.current || !animate) { entered.current = true; value.setValue(1); return; }
    entered.current = true; value.setValue(0);
    const animation = Animated.timing(value, { toValue: 1, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    animation.start(); return () => animation.stop();
  }, [animate, value]);
  return <Animated.View style={{ opacity: value, transform: [{ translateX: value.interpolate({ inputRange: [0, 1], outputRange: [8 * direction, 0] }) }] }}>{children}</Animated.View>;
}

export function MotionAccordion({ label, open, onToggle, children }: { label: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  const { animate } = useMotionPolicy();
  const { theme } = useRiseAppearance();
  const rotation = useState(() => new Animated.Value(open ? 1 : 0))[0];
  useEffect(() => {
    if (!animate) { rotation.setValue(open ? 1 : 0); return; }
    const animation = Animated.timing(rotation, { toValue: open ? 1 : 0, duration: 160, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    animation.start(); return () => animation.stop();
  }, [open, animate, rotation]);
  return <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => {
      if (animate) LayoutAnimation.configureNext({ duration: 160, update: { type: "easeOut" }, create: { type: "easeOut", property: "opacity" }, delete: { type: "easeOut", property: "opacity" } });
      onToggle();
    }} style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Text style={{ flex: 1, color: theme.text, fontSize: 13, lineHeight: 20, fontWeight: "600" }}>{label}</Text>
      <Animated.Text accessible={false} style={{ color: theme.accent, fontSize: 20, transform: [{ rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "90deg"] }) }] }}>›</Animated.Text>
    </Pressable>
    {open ? <MotionEntrance>{children}</MotionEntrance> : null}
  </View>;
}

export function CompletionMark({ checked }: { checked: boolean }) {
  const { theme } = useRiseAppearance();
  const { animate } = useMotionPolicy();
  const value = useState(() => new Animated.Value(checked ? 1 : 0))[0];
  useEffect(() => {
    if (!checked || !animate) { value.setValue(checked ? 1 : 0); return; }
    value.setValue(0);
    const animation = Animated.timing(value, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    animation.start(); return () => animation.stop();
  }, [checked, animate, value]);
  return <View accessible={false} style={{ width: 18, height: 18, justifyContent: "center" }}>
    {checked ? <View style={{ width: 18, height: 18 }}>
      <View style={{ position: "absolute", left: 3, top: 8, transform: [{ rotate: "45deg" }], transformOrigin: "left center" }}><Animated.View style={{ width: 5, height: 2, backgroundColor: theme.accent, transformOrigin: "left center", transform: [{ scaleX: value.interpolate({ inputRange: [0, .35, 1], outputRange: [0, 1, 1] }) }] }} /></View>
      <View style={{ position: "absolute", left: 6, top: 11, transform: [{ rotate: "-45deg" }], transformOrigin: "left center" }}><Animated.View style={{ width: 11, height: 2, backgroundColor: theme.accent, transformOrigin: "left center", transform: [{ scaleX: value.interpolate({ inputRange: [0, .35, 1], outputRange: [0, 0, 1] }) }] }} /></View>
    </View> : <Text style={{ color: theme.muted, fontSize: 16 }}>○</Text>}
  </View>;
}

export function MotionError({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { animate } = useMotionPolicy();
  const offset = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!animate) { offset.setValue(0); return; }
    const animation = Animated.sequence([-3, 3, -1, 0].map(toValue => Animated.timing(offset, { toValue, duration: 45, easing: Easing.out(Easing.cubic), useNativeDriver: true })));
    animation.start(); return () => animation.stop();
  }, [animate, offset]);
  return <Animated.View accessibilityRole="alert" style={[style, { transform: [{ translateX: offset }] }]}>{children}</Animated.View>;
}

export function LoadingSkeleton() {
  const { theme } = useRiseAppearance();
  const { animate } = useMotionPolicy();
  const opacity = useState(() => new Animated.Value(1))[0];
  useEffect(() => {
    if (!animate) { opacity.setValue(1); return; }
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: .55, duration: 550, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 550, useNativeDriver: true }),
    ]), { iterations: 2 });
    animation.start(); return () => animation.stop();
  }, [animate, opacity]);
  return <View accessibilityRole="progressbar" accessibilityLabel="Opening your saved work" accessibilityState={{ busy: true }} style={{ width: "100%", maxWidth: 440, alignSelf: "center", gap: 12 }}>
    <Animated.View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ opacity, gap: 12 }}>
      <View style={{ width: "40%", height: 16, backgroundColor: theme.surfaceStrong, borderRadius: 3 }} />
      <View style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 18, gap: 12 }}>
        {["75%", "95%", "60%"].map(width => <View key={width} style={{ width: width as `${number}%`, height: 18, backgroundColor: theme.surfaceStrong, borderRadius: 3 }} />)}
        <View style={{ height: 46, marginTop: 12, backgroundColor: theme.surfaceStrong, borderRadius: 8 }} />
      </View>
    </Animated.View>
    <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 20 }}>Opening your saved work…</Text>
  </View>;
}
