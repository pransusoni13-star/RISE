import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { consentRepository } from "../services/consentRepository";
import { hasSavedProfile } from "../services/personalization";
import { useRiseAppearance } from "../services/appearance";
import { warmAccountService } from "../services/auth";
import { setupDestination } from "../services/setupNavigation";
import { hasCompletedRequiredTour } from "../services/tourState";
import { LoadFailure, LoadPending } from "./load-failure";

export default function EntryScreen() {
  const { theme } = useRiseAppearance();
  const { height, fontScale } = useWindowDimensions();
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void warmAccountService();
    void Promise.all([hasSavedProfile(), consentRepository.hasCurrentConsent(), hasCompletedRequiredTour()])
      .then(([saved, consent, toured]) => {
        if (!active) return;
        if (saved) router.replace(setupDestination(saved, consent, toured) as never);
        else setChecking(false);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  if (error)
    return (
      <LoadFailure
        onRetry={() => {
          setError(false);
          setChecking(true);
          setAttempt((value) => value + 1);
        }}
      />
    );
  if (checking) return <LoadPending />;
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.brandRow}>
          <Text style={[styles.logo, { color: theme.text }]}>RISE</Text>
          <Text style={[styles.badge, { color: theme.accent, borderColor: theme.controlBorder }]}>DAILY MISSIONS</Text>
        </View>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.controlBorder }]}>
          <Text style={[styles.eyebrow, { color: theme.accent }]}>YOUR NEXT WIN STARTS NOW</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }, (height < 720 || fontScale > 1.2) && { fontSize: 30, lineHeight: 36 }]}>One mission.{'\n'}Real progress.</Text>
          <Text style={[styles.subtitle, { color: theme.muted }]}>Build a skill through a little learning, focused practice and work you can look back on.</Text>
          <View style={[styles.path, { backgroundColor: theme.surfaceStrong, borderLeftColor: theme.accent }]}>
            <Text style={[styles.pathTitle, { color: theme.text }]}>Learn → Practise → Show your work</Text>
            <Text style={[styles.pathText, { color: theme.muted }]}>Four guided steps. A summary and photo or video. One daily quiz.</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/account", params: { setup: "1" } } as never)} style={({ pressed }) => [styles.primary, { backgroundColor: theme.accent, opacity: pressed ? .8 : 1 }]}>
            <Text style={[styles.primaryText, { color: theme.accentInk }]}>Get started</Text><Text style={{ color: theme.accentInk, fontSize: 20 }}>→</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/account", params: { mode: "login" } } as never)} style={styles.signIn}>
            <Text style={{ color: theme.muted, fontSize: 14 }}>Already started? <Text style={{ color: theme.text, fontWeight: "700" }}>Sign in</Text></Text>
          </Pressable>
          <Text style={[styles.promise, { color: theme.muted }]}>Free to start · Ages 13+</Text>
        </View>
        <View style={styles.links}>
          {[["/support", "Help"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([route, label]) => <Pressable key={route} accessibilityRole="link" onPress={() => router.push(route as never)} style={styles.link}><Text style={{ color: theme.muted, fontSize: 13 }}>{label}</Text></Pressable>)}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { flexGrow: 1, width: "100%", maxWidth: 520, alignSelf: "center", justifyContent: "center", padding: 20 },
  brandRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 16 },
  logo: { fontSize: 21, fontWeight: "900", letterSpacing: 4 },
  badge: { fontSize: 10, fontWeight: "700", letterSpacing: 1, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 6 },
  card: { borderWidth: 1, borderRadius: 20, padding: 22 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  title: { fontSize: 38, lineHeight: 44, fontWeight: "800", letterSpacing: -1, marginTop: 13 },
  subtitle: { fontSize: 15, lineHeight: 23, marginTop: 14 },
  path: { borderLeftWidth: 3, padding: 16, marginVertical: 20 },
  pathTitle: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  pathText: { fontSize: 13, lineHeight: 20, marginTop: 7 },
  primary: { minHeight: 52, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 12, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 12 },
  primaryText: { fontSize: 16, fontWeight: "800" },
  signIn: { minHeight: 48, justifyContent: "center", alignItems: "center", paddingVertical: 10 },
  promise: { fontSize: 11, textAlign: "center" },
  links: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 14, marginTop: 6 },
  link: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center" },
});
