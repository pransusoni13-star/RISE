import React, { useState } from "react";
import { Image } from "expo-image";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useRiseAppearance } from "../services/appearance";
import { isLocalPracticePhoto, practiceArtwork, practiceEncouragement, practiceMilestones, type PracticeArtwork, type VisualLesson } from "../services/practiceEngagement";
import { CompletionMark } from "./motion";

const images: Record<PracticeArtwork, number> = {
  study: require("../../assets/images/practice/study.svg"),
  recall: require("../../assets/images/practice/recall.svg"),
  code: require("../../assets/images/practice/code.svg"),
  camera: require("../../assets/images/practice/camera.svg"),
  basketball: require("../../assets/images/practice/basketball.svg"),
  craft: require("../../assets/images/practice/craft.svg"),
  music: require("../../assets/images/practice/music.svg"),
  build: require("../../assets/images/practice/build.svg"),
  launch: require("../../assets/images/practice/launch.svg"),
  practice: require("../../assets/images/practice/practice.svg"),
  trophy: require("../../assets/images/practice/trophy.svg"),
  reset: require("../../assets/images/practice/reset.svg"),
};

/** Decorative artwork; the task and lesson captions carry all essential meaning. */
type PracticeArtProps = { kind: PracticeArtwork; size?: number; muted?: boolean; photoUri?: string };
export function PracticeArt(props: PracticeArtProps) {
  const photoUri = isLocalPracticePhoto(props.photoUri) ? props.photoUri : undefined;
  return <PracticeArtContent key={`${props.kind}:${photoUri || ""}`} {...props} photoUri={photoUri} />;
}
function PracticeArtContent({ kind, size = 96, muted = false, photoUri }: PracticeArtProps) {
  const [failed, setFailed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = !photoFailed && isLocalPracticePhoto(photoUri);
  return <View accessible={false} accessibilityElementsHidden={!showPhoto} importantForAccessibility={showPhoto ? "auto" : "no-hide-descendants"} style={[styles.art, { width: size, height: size * 2 / 3, opacity: muted ? .45 : 1 }]}>
    {!showPhoto && failed ? <Text style={{ color: "#10221C", fontSize: 26 }}>↗</Text> : <Image source={showPhoto ? { uri: photoUri } : images[kind]} recyclingKey={showPhoto ? photoUri : kind} accessible={showPhoto} accessibilityLabel={showPhoto ? "Your saved practice photo" : undefined} contentFit={showPhoto ? "cover" : "contain"} cachePolicy="none" transition={0} style={{ width: "100%", height: "100%" }} onError={() => showPhoto ? setPhotoFailed(true) : setFailed(true)} />}
  </View>;
}

export function MissionVisualHeader({ title, context, seed, completed, photoUri }: { title: string; context: string; seed: string; completed: boolean; photoUri?: string }) {
  const { theme } = useRiseAppearance();
  const { width, fontScale } = useWindowDimensions();
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 }}>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text accessibilityRole="header" style={[styles.missionTitle, { color: theme.text }]}>{title}</Text>
      <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18, marginTop: 6 }}>{practiceEncouragement(context, seed, completed)}</Text>
    </View>
    {width >= 360 && fontScale <= 1.3 ? <PracticeArt kind={completed ? "trophy" : practiceArtwork(context)} size={90} photoUri={photoUri} /> : null}
  </View>;
}

export function LessonPicture({ model }: { model: VisualLesson }) {
  const { theme } = useRiseAppearance();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 360 || fontScale > 1.25;
  return <View style={{ marginTop: 12, marginBottom: 8 }}>
    <View style={[styles.steps, stacked && styles.stacked]}>
      {model.steps.map((step, index) => <View key={step.label} accessible accessibilityLabel={`Step ${index + 1}. ${step.label}. ${step.detail}`} style={[styles.step, { borderColor: theme.border }, stacked && styles.stepStacked]}>
        <PracticeArt kind={step.artwork} size={72} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.stepTitle, { color: theme.text }]}>{index + 1}. {step.label}</Text>
          <Text style={[styles.stepDetail, { color: theme.muted }]}>{step.detail}</Text>
        </View>
      </View>)}
    </View>
    {model.safety ? <Text style={[styles.safety, { color: theme.text, borderColor: theme.controlBorder }]}>{model.safety}</Text> : null}
  </View>;
}

export function PracticePath({ completed, total = 7 }: { completed: number; total?: number }) {
  const { theme } = useRiseAppearance();
  const { fontScale } = useWindowDimensions();
  const path = practiceMilestones(completed, total);
  return <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: path.total, now: path.completed }} accessibilityLabel={`${path.completed} of ${path.total} missions saved. ${path.next ? `Next milestone: ${path.next.label}. ${path.next.target - path.completed} more missions.` : "Practice cycle complete."}`}>
    <View style={[styles.milestones, fontScale > 1.3 && styles.stacked]}>
      {path.milestones.map(item => <View key={item.target} style={[styles.milestone, { borderColor: item.earned ? theme.accent : theme.border, backgroundColor: item.earned ? theme.surfaceStrong : "transparent" }, fontScale > 1.3 && { flex: 0 }]}>
        {item.earned ? <View style={{ minHeight: 29, justifyContent: "center" }}><CompletionMark checked /></View> : <Text style={[styles.milestoneNumber, { color: theme.muted }]}>{item.target}</Text>}
        <Text style={[styles.milestoneLabel, { color: theme.text }]}>{item.label}</Text>
        <Text style={[styles.milestoneState, { color: theme.muted }]}>{item.earned ? "Earned" : `${item.target} mission${item.target === 1 ? "" : "s"}`}</Text>
      </View>)}
    </View>
    <Text style={[styles.next, { color: theme.muted }]}>{path.next ? `${path.next.target - path.completed} more mission${path.next.target - path.completed === 1 ? "" : "s"} to ${path.next.label.toLowerCase()}.` : "A full cycle of practice, saved. Take a moment to enjoy it."}</Text>
  </View>;
}

const styles = StyleSheet.create({
  art: { backgroundColor: "#EBF0E8", borderRadius: 10, alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 },
  missionTitle: { fontSize: 23, lineHeight: 29, fontWeight: "700", letterSpacing: -.7 },
  steps: { flexDirection: "row", gap: 8, alignItems: "stretch" },
  stacked: { flexDirection: "column" },
  step: { flex: 1, minWidth: 0, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, padding: 8, gap: 8 },
  stepStacked: { flex: 0, flexDirection: "row", alignItems: "center" },
  stepTitle: { fontSize: 13, lineHeight: 19, fontWeight: "600" },
  stepDetail: { fontSize: 12, lineHeight: 18, marginTop: 4 },
  safety: { borderLeftWidth: 3, paddingLeft: 10, marginTop: 12, fontSize: 13, lineHeight: 20 },
  milestones: { flexDirection: "row", gap: 8 },
  milestone: { flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 10, padding: 10, gap: 3 },
  milestoneNumber: { fontSize: 23, lineHeight: 29, fontWeight: "600" },
  milestoneLabel: { fontSize: 12, lineHeight: 18, fontWeight: "600" },
  milestoneState: { fontSize: 11, lineHeight: 17 },
  next: { fontSize: 12, lineHeight: 19, marginTop: 10 },
});
