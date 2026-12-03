import React, { useCallback, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { consentRepository } from "../services/consentRepository";
import { draftResumeRoute } from "../services/draftResume";
import { hasSavedProfile, loadProfile } from "../services/personalization";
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
  useFocusEffect(useCallback(() => {
    void attempt;
    let active = true;
    void warmAccountService();
    void Promise.all([hasSavedProfile(), consentRepository.hasCurrentConsent(), hasCompletedRequiredTour()])
      .then(async ([saved, consent, toured]) => {
        if (!active) return;
        if (consent && (!saved || toured)) {
          const resume = await draftResumeRoute(saved ? await loadProfile() : null).catch(() => null);
          if (!active) return;
          if (resume) { router.replace(resume as never); return; }
        }
        if (saved) router.replace(setupDestination(saved, consent, toured) as never);
        else setChecking(false);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]));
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
          <Text style={[styles.logo, { color: theme.text }]}>RISE<Text style={{ color: theme.accent }}>.</Text></Text>
          <Text style={[styles.badge, { color: theme.muted }]}>A little, every day.</Text>
        </View>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.rule, { backgroundColor: theme.accent }]} />
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }, (height < 720 || fontScale > 1.2) && { fontSize: 32, lineHeight: 38 }]}>One mission.{'\n'}Real progress.</Text>
          <Text style={[styles.subtitle, { color: theme.muted }]}>Build the skill you care about. Know what to practise today.</Text>
          <View accessibilityLabel="How RISE works" style={[styles.path, { borderColor: theme.border }]}>
            {[["01", "Learn something", "A short lesson and a clear example."], ["02", "Put it into practice", "Four steps. One focused mission."], ["03", "Show what changed", "Your work, a summary and a daily quiz."]].map(([number, title, detail]) => (
              <View key={number} style={styles.pathRow}>
                <Text style={[styles.pathNumber, { color: theme.accent }]}>{number}</Text>
                <View style={styles.pathCopy}><Text style={[styles.pathTitle, { color: theme.text }]}>{title}</Text><Text style={[styles.pathText, { color: theme.muted }]}>{detail}</Text></View>
              </View>
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/account", params: { setup: "1" } } as never)} style={({ pressed }) => [styles.primary, { backgroundColor: theme.accent, opacity: pressed ? .8 : 1 }]}>
            <Text style={[styles.primaryText, { color: theme.accentInk }]}>Get started</Text><Text style={{ color: theme.accentInk, fontSize: 20 }}>→</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/account", params: { mode: "login" } } as never)} style={styles.signIn}>
            <Text style={{ color: theme.muted, fontSize: 14 }}>Already started? <Text style={{ color: theme.text, fontWeight: "600" }}>Sign in</Text></Text>
          </Pressable>
        </View>
        <Text style={[styles.promise, { color: theme.muted }]}>Free to start · Ages 13+</Text>
        <View style={styles.links}>
          {[["/support", "Help"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([route, label]) => <Pressable key={route} accessibilityRole="link" onPress={() => router.push(route as never)} style={styles.link}><Text style={{ color: theme.muted, fontSize: 13 }}>{label}</Text></Pressable>)}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { flexGrow: 1, width: "100%", maxWidth: 480, alignSelf: "center", justifyContent: "center", padding: 20 },
  brandRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 22 },
  logo: { fontSize: 24, fontWeight: "800", letterSpacing: 2 },
  badge: { fontSize: 12, fontWeight: "500" },
  card: { borderWidth: 1, borderRadius: 12, padding: 22 },
  rule: { width: 28, height: 3, marginBottom: 18 },
  title: { fontSize: 38, lineHeight: 44, fontWeight: "700", letterSpacing: -1.4 },
  subtitle: { fontSize: 15, lineHeight: 22, marginTop: 12 },
  path: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 22, paddingTop: 6, marginBottom: 20 },
  pathRow: { flexDirection: "row", gap: 14, paddingTop: 14 },
  pathNumber: { fontSize: 11, lineHeight: 20, fontVariant: ["tabular-nums"] },
  pathCopy: { flex: 1 },
  pathTitle: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  pathText: { fontSize: 12, lineHeight: 18, marginTop: 2 },
  primary: { minHeight: 50, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  primaryText: { fontSize: 15, fontWeight: "600" },
  signIn: { minHeight: 48, justifyContent: "center", alignItems: "center", paddingTop: 12 },
  promise: { fontSize: 11, textAlign: "center", marginTop: 16 },
  links: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 14 },
  link: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center" },
});
