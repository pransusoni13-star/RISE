import React from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";

export function PolicyPage({ title, intro, sections, children }: {
  title: string; intro: string; sections: { title: string; text: string }[]; children?: React.ReactNode;
}) {
  const { theme } = useRiseAppearance();
  return <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.content}>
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
  </ScrollView>;
}
const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: 760, alignSelf: "center", padding: 22, paddingBottom: 48 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 16 },
  title: { fontSize: 28, lineHeight: 35, fontWeight: "700", marginVertical: 14 },
  section: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 22, paddingTop: 18 },
  heading: { fontSize: 17, lineHeight: 25, fontWeight: "600" },
  body: { fontSize: 14, lineHeight: 23, marginTop: 8 },
});
