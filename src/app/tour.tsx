import { useFormDraft } from "../services/useFormDraft";
import { LoadFailure, LoadPending } from "../components/load-failure";
import { MotionEntrance } from "../components/motion";
import { router, useLocalSearchParams } from "expo-router";
import React, { useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { markRequiredTourCompleted } from "../services/tourState";
import { useRiseAppearance } from "../services/appearance";
import { TOUR_STEPS } from "../services/tourGuide";
import { RiseButton } from "../components/rise-ui";

export default function TourScreen() {
  const { required } = useLocalSearchParams<{ required?: string }>();
  const { theme } = useRiseAppearance();
  const draft = useFormDraft("tour", { index: 0 }, { pathname: "/tour" });
  const index = Number.isInteger(draft.value.index) ? Math.max(0, Math.min(TOUR_STEPS.length - 1, draft.value.index)) : 0;
  const [, setIndex] = draft.field("index");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;
  const close = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try { await draft.flush(); await markRequiredTourCompleted(); await draft.clear().catch(() => undefined); router.replace("/(tabs)/today" as never); }
    catch { setError("Couldn’t save the tour. Try again."); }
    finally { lock.current = false; setBusy(false); }
  };
  if (draft.loadError) return <LoadFailure onRetry={draft.retry} />;
  if (!draft.ready) return <LoadPending />;
  return <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, backgroundColor: theme.background }}>
    <ScrollView contentContainerStyle={{ width: "100%", maxWidth: 560, alignSelf: "center", padding: 18, gap: 16 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: theme.muted, fontSize: 14 }}>Quick tour · {index + 1} / {TOUR_STEPS.length}</Text>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void close()} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 8 }}><Text style={{ color: theme.accent }}>Skip</Text></Pressable>
      </View>
      <MotionEntrance key={index}>
      <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 26, lineHeight: 32, fontWeight: "700" }}>{step.title}</Text>
      <Text style={{ color: theme.muted, fontSize: 15, lineHeight: 22 }}>{step.description}</Text>
      <View style={{ backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: 12, padding: 16, gap: 12 }}>
        <Text style={{ color: theme.accent, fontWeight: "700" }}>{step.destination}</Text>
        {step.previewRows.map((row, i) => <Text key={row} style={{ color: theme.text, fontSize: 15, lineHeight: 23 }}>{i + 1}. {row}</Text>)}
      </View>
      </MotionEntrance>
      {required !== "1" ? <RiseButton variant="secondary" label={`Open ${step.destination}`} onPress={() => router.push(step.destinationRoute as never)} /> : null}
      {error ? <Text accessibilityRole="alert" style={{ color: theme.text }}>{error}</Text> : null}
      <RiseButton disabled={busy} label={busy ? "Saving…" : last ? "Go to today’s mission" : "Next"} onPress={() => last ? void close() : setIndex(i => i + 1)} />
      {index > 0 ? <RiseButton variant="secondary" disabled={busy} label="Back" onPress={() => setIndex(i => i - 1)} /> : null}
      <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18 }}>Replay this optional tour from Settings.</Text>
    </ScrollView>
  </SafeAreaView>;
}
