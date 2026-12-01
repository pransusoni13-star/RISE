import { SafeAreaView } from "react-native-safe-area-context";
import React, { useState } from "react";
import { router } from "expo-router";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";

export function PolicyPage({ title, intro, sections, children }: {
  title: string; intro: string; sections: { title: string; text: string }[]; children?: React.ReactNode;
}) {
  const { theme } = useRiseAppearance();
  const scrollY = useState(() => new Animated.Value(0))[0];
  const [height, setHeight] = useState(0);
  const [viewport, setViewport] = useState(0);
  const scrollRange = Math.max(1, height - viewport);
  return <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
    {height > viewport + 1 ? <View accessible={false} style={{ height: 2, backgroundColor: theme.border }}><Animated.View style={{ height: 2, backgroundColor: theme.accent, transformOrigin: "left center", transform: [{ scaleX: scrollY.interpolate({ inputRange: [0, scrollRange], outputRange: [0, 1], extrapolate: "clamp" }) }] }} /></View> : null}
    <Animated.ScrollView onLayout={event => setViewport(event.nativeEvent.layout.height)} onContentSizeChange={(_, contentHeight) => setHeight(contentHeight)} onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })} scrollEventThrottle={16} style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.content}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}>
      <Text style={{ color: theme.accent }}>← Back</Text>
    </Pressable>
    <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{title}</Text>
    <Text style={[styles.body, { color: theme.muted }]}>{intro}</Text>
    {sections.map(section => <View key={section.title} style={[styles.section, { borderColor: theme.border }]}>
      <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>{section.title}</Text>
      <Text style={[styles.body, { color: theme.muted }]}>{section.text}</Text>
    </View>)}
    {children}
  </Animated.ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: 760, alignSelf: "center", padding: 22, paddingBottom: 48 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 16 },
  title: { fontSize: 28, lineHeight: 35, fontWeight: "700", marginVertical: 14 },
  section: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 22, paddingTop: 18 },
  heading: { fontSize: 17, lineHeight: 25, fontWeight: "600" },
  body: { fontSize: 14, lineHeight: 23, marginTop: 8 },
});
