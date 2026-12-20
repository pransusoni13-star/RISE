import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { TOUR_STEPS } from "../services/tourGuide";
import { useRiseAppearance } from "../services/appearance";
import { MotionEntrance } from "./motion";
import { RiseButton } from "./rise-ui";
import { PracticeArt } from "./practice-visuals";
import type { PracticeArtwork } from "../services/practiceEngagement";

const tourArtwork: PracticeArtwork[] = ["practice", "recall", "camera", "trophy", "reset"];

export function TourSlides({ index, onIndex, onClose, busy = false, error = "", required = false, canExplore = false }: {
  index: number; onIndex: (value: number) => void; onClose: () => void; busy?: boolean; error?: string; required?: boolean; canExplore?: boolean;
}) {
  const { theme } = useRiseAppearance();
  const [direction, setDirection] = useState(1);
  const step = TOUR_STEPS[index];
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    AccessibilityInfo.announceForAccessibility(`Tour step ${index + 1} of ${TOUR_STEPS.length}. ${step.title}`);
  }, [index, step.title]);
  const move = (value: number) => { setDirection(value > index ? 1 : -1); onIndex(value); };
  return <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, backgroundColor: theme.background }}>
    <ScrollView ref={scroll} contentContainerStyle={{ width: "100%", maxWidth: 560, alignSelf: "center", padding: 18, gap: 16 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <Text style={{ color: theme.muted, fontSize: 14 }}>Quick tour · {index + 1} of {TOUR_STEPS.length}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={required ? "Skip the introduction and open Today" : "Close the tour and return to the previous screen"} disabled={busy} onPress={onClose} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 8 }}><Text style={{ color: theme.accent }}>{required ? "Skip" : "Close tour"}</Text></Pressable>
      </View>
      <MotionEntrance key={index} direction={direction}>
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", gap: 5, marginBottom: 20 }}>
          {TOUR_STEPS.map((item, i) => <View key={item.eyebrow} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i <= index ? theme.accent : theme.border }} />)}
        </View>
        <View style={{ marginBottom: 18 }}><PracticeArt kind={tourArtwork[index] || "practice"} size={108} /></View>
        <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 26, lineHeight: 32, fontWeight: "700" }}>{step.title}</Text>
        <Text style={{ color: theme.muted, fontSize: 15, lineHeight: 22, marginTop: 8, marginBottom: 16 }}>{step.description}</Text>
        <View style={{ backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: 12, padding: 16, gap: 12 }}>
          <Text style={{ color: theme.accent, fontWeight: "600" }}>{step.destination}</Text>
          {step.previewRows.map((row, i) => <View key={row} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}><Text accessible={false} style={{ color: theme.accent, fontSize: 13, lineHeight: 23, fontWeight: "600" }}>{String(i + 1).padStart(2, "0")}</Text><Text style={{ flex: 1, color: theme.text, fontSize: 15, lineHeight: 23 }}>{row}</Text></View>)}
        </View>
      </MotionEntrance>
      {!required && canExplore ? <RiseButton variant="secondary" label={`Open ${step.destination}`} onPress={() => router.replace(step.destinationRoute as never)} /> : null}
      {error ? <Text accessibilityRole="alert" style={{ color: theme.text }}>{error}</Text> : null}
      <RiseButton disabled={busy} label={busy ? "Saving…" : index === TOUR_STEPS.length - 1 ? required ? "Go to today’s mission" : "Back to RISE" : `Next · ${index + 2} of ${TOUR_STEPS.length}`} onPress={() => index === TOUR_STEPS.length - 1 ? onClose() : move(index + 1)} />
      {index > 0 ? <RiseButton variant="secondary" disabled={busy} label="Previous step" onPress={() => move(index - 1)} /> : null}
      <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18 }}>Replay from the Tour button or Settings.</Text>
    </ScrollView>
  </SafeAreaView>;
}
