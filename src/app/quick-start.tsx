import { useFormDraft } from "../services/useFormDraft";
import { DraftStatus } from "../components/draft-status";
import { LoadFailure, LoadPending } from "../components/load-failure";
import React, { useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRiseAppearance } from "../services/appearance";
import { QUICK_START_GOALS, quickStartIssue, quickStartProfile } from "../services/quickStart";
import { createSevenDayPlan, updateProfile } from "../services/personalization";
import { consentRepository } from "../services/consentRepository";
import { hasCompletedRequiredTour } from "../services/tourState";
import { missionPreview } from "../services/missionPreview";
import { fallbackProfile } from "../services/missionPlanner";

export default function QuickStartScreen() {
  const { theme } = useRiseAppearance();
  const insets = useSafeAreaInsets();
  const draft = useFormDraft("goal-setup", { goal: "", custom: "", minutes: 5, action: "", measure: "", experienced: false, noTools: false }, { pathname: "/quick-start" });
  const [goal, setGoal] = draft.field("goal");
  const [custom, setCustom] = draft.field("custom");
  const [minutes, setMinutes] = draft.field("minutes");
  const [saving, setSaving] = useState(false);
  const [showFit, setShowFit] = useState(false);
  const [action, setAction] = draft.field("action");
  const [measure, setMeasure] = draft.field("measure");
  const [experienced, setExperienced] = draft.field("experienced");
  const [noTools, setNoTools] = draft.field("noTools");
  const { width, fontScale } = useWindowDimensions();
  const lock = useRef(false);
  const issue = quickStartIssue(goal, minutes, custom, action, measure);
  const valid = !issue;
  const invalidDetail = goal === "custom" && Boolean(issue) && !quickStartIssue(goal, minutes, custom);
  const optionsVisible = showFit || invalidDetail;
  const preview = (() => {
    if (!valid) return null;
    try {
      return createSevenDayPlan({
        ...fallbackProfile,
        ...quickStartProfile(goal, minutes, custom, new Date().toISOString(), {
          action: goal === "custom" ? action : undefined,
          measure: goal === "custom" ? measure : undefined,
          experienced,
          noTools,
        }),
      })[0];
    } catch {
      return null;
    }
  })();
  const start = async () => {
    if (!valid || lock.current) return;
    lock.current = true;
    setSaving(true);
    try {
      if (!(await consentRepository.hasCurrentConsent())) {
        router.replace({
          pathname: "/onboarding",
          params: { next: "quick-start" },
        } as never);
        return;
      }
      await draft.flush();
      await updateProfile(
        quickStartProfile(goal, minutes, custom, new Date().toISOString(), {
          action: goal === "custom" ? action : undefined,
          measure: goal === "custom" ? measure : undefined,
          experienced,
          noTools,
        }),
      );
      await draft.finish().catch(() => undefined);
      if (await hasCompletedRequiredTour()) router.replace("/(tabs)/today" as never);
      else router.replace({ pathname: "/tour", params: { required: "1" } } as never);
    } catch (error) {
      Alert.alert(
        "Couldn’t open your task",
        error instanceof Error
          ? error.message
          : "Your choices are still here. Try again.",
      );
    } finally {
      lock.current = false;
      setSaving(false);
    }
  };
  if (draft.loadError) return <LoadFailure title="Your goal draft could not be opened" onRetry={draft.retry} />;
  if (!draft.ready) return <LoadPending />;
  return (
    <KeyboardAvoidingView
      style={[styles.page, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={styles.back}
        >
          <Text style={{ color: theme.muted, fontSize: 15 }}>← Back</Text>
        </Pressable>
        <Text style={[styles.eyebrow, { color: theme.accent }]}>
          YOUR FIRST MISSION
        </Text>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: theme.text }]}
        >
          What’s your goal?
        </Text>
        <Text style={[styles.subtitle, { color: theme.muted }]}>
          Pick one. You can change it later.
        </Text>
        {draft.hadSaved || draft.status !== "saved" ? <DraftStatus saved={draft.hadSaved} status={draft.status} retry={draft.retry} /> : null}
        <View style={styles.grid}>
          {QUICK_START_GOALS.map((option) => {
            const selected = goal === option.id;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: saving }}
                disabled={saving}
                key={option.id}
                onPress={() => setGoal(option.id)}
                style={({ pressed }) => [
                  styles.choice,
                  (width < 330 || fontScale > 1.2) && { width: "100%" },
                  {
                    backgroundColor: selected
                      ? theme.surfaceStrong
                      : theme.surface,
                    borderColor: selected ? theme.accent : theme.controlBorder,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.choiceTop} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <Text style={[styles.mark, { color: theme.accent }]}>
                    {option.mark}
                  </Text>
                  <Text style={{ color: theme.accent, fontSize: 17 }}>
                    {selected ? "✓" : ""}
                  </Text>
                </View>
                <Text style={[styles.choiceTitle, { color: theme.text }]}>
                  {option.label}
                </Text>

              </Pressable>
            );
          })}
        </View>
        {goal === "custom" ? (
          <TextInput
            autoFocus
            accessibilityLabel="My goal"
            value={custom}
            onChangeText={setCustom}
            editable={!saving}
            maxLength={200}
            placeholder="For example: get better at Beyblade"
            placeholderTextColor={theme.muted}
            multiline
            style={[
              styles.input,
              {
                backgroundColor: theme.surface,
                borderColor: theme.accent,
                color: theme.text,
              },
            ]}
          />
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: optionsVisible, disabled: invalidDetail }}
          disabled={invalidDetail}
          onPress={() => setShowFit(!showFit)}
          style={styles.advanced}
        >
          <Text style={{ color: theme.accent, fontSize: 14 }}>
            {invalidDetail ? "Check your practice details" : showFit
              ? "Hide personal options −"
              : "Make this fit me (optional) +"}
          </Text>
        </Pressable>
        {optionsVisible ? (
          <View style={{ gap: 12 }}>
            {goal === "custom" ? (
              <>
                <Text
                  style={{ color: theme.muted, fontSize: 14, lineHeight: 22 }}
                >
                  For an uncommon goal, add one safe action to try and one result to watch.
                </Text>
                <TextInput
                  accessibilityLabel="My specific practice action"
                  placeholder="For example: practise one juggling throw"
                  placeholderTextColor={theme.muted}
                  value={action}
                  onChangeText={value => { setShowFit(true); setAction(value); }}
                  maxLength={200}
                  editable={!saving}
                  multiline
                  style={[
                    styles.input,
                    { color: theme.text, borderColor: theme.controlBorder },
                  ]}
                />
                <TextInput
                  accessibilityLabel="What I want to observe"
                  placeholder="For example: catches before dropping"
                  placeholderTextColor={theme.muted}
                  value={measure}
                  onChangeText={value => { setShowFit(true); setMeasure(value); }}
                  maxLength={100}
                  editable={!saving}
                  style={[
                    styles.input,
                    { color: theme.text, borderColor: theme.controlBorder },
                  ]}
                />
              </>
            ) : null}
            {[
              {
                label: "I already practise this",
                value: experienced,
                set: setExperienced,
              },
              {
                label: "I don’t have the equipment yet",
                value: noTools,
                set: setNoTools,
              },
            ].map((option) => (
              <Pressable
                key={option.label}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: option.value, disabled: saving }}
                disabled={saving}
                onPress={() => option.set(!option.value)}
                style={{
                  minHeight: 48,
                  justifyContent: "center",
                  padding: 12,
                  borderWidth: 1,
                  borderRadius: 12,
                  borderColor: option.value
                    ? theme.accent
                    : theme.controlBorder,
                }}
              >
                <Text style={{ color: theme.text, fontSize: 15 }}>
                  {option.value ? "✓ " : "○ "}
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <Text style={[styles.timeTitle, { color: theme.text }]}>
          Time for today
        </Text>
        <View style={styles.times}>
          {[5, 10, 20].map((value) => (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{
                selected: minutes === value,
                disabled: saving,
              }}
              disabled={saving}
              key={value}
              onPress={() => setMinutes(value)}
              style={[
                styles.time,
                {
                  backgroundColor:
                    minutes === value ? theme.accent : theme.surface,
                  borderColor:
                    minutes === value ? theme.accent : theme.controlBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.timeText,
                  { color: minutes === value ? theme.accentInk : theme.text },
                ]}
              >
                {value} min
              </Text>
            </Pressable>
          ))}
        </View>
        {preview ? (
          <View
            accessibilityLiveRegion="polite"
            style={{
              padding: 14,
              marginTop: 14,
              borderRadius: 10,
              backgroundColor: theme.surfaceStrong,
              gap: 8,
            }}
          >
            <Text
              style={{ color: theme.accent, fontSize: 12, fontWeight: "700" }}
            >
              YOUR FIRST TASK · {preview.duration} MIN
            </Text>
            <Text
              style={{
                color: theme.text,
                fontSize: 18,
                lineHeight: 25,
                fontWeight: "700",
              }}
            >
              {preview.title}
            </Text>
            <Text style={{ color: theme.text, fontSize: 15, lineHeight: 22 }}>
              {missionPreview(preview)}
            </Text>
            {preview.focusSkill === "Goal-specific practice" ? <Text style={{ color: theme.muted, fontSize: 14, lineHeight: 21 }}>Use the options above to add a specific action.</Text> : null}
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={() => router.push("/goals" as never)}
          style={styles.advanced}
        >
          <Text style={{ color: theme.muted, fontSize: 13 }}>
            More planning options →
          </Text>
        </Pressable>
      </ScrollView>
      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + 12,
            backgroundColor: theme.background,
            borderColor: theme.controlBorder,
          },
        ]}
      >
        {goal && issue ? <Text accessibilityLiveRegion="polite" style={[styles.note, { color: theme.text }]}>{issue}</Text> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !valid || saving, busy: saving }}
          disabled={!valid || saving}
          onPress={() => void start()}
          style={[
            styles.primary,
            {
              backgroundColor: theme.accent,
              opacity: !valid || saving ? 0.45 : 1,
            },
          ]}
        >
          <Text style={[styles.primaryText, { color: theme.accentInk }]}>
            {saving
              ? "Saving…"
              : valid
                ? "Save my plan"
                : goal ? "Check your plan" : "Choose a goal"}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    padding: 18,
    paddingBottom: 24,
  },
  back: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
    marginBottom: 6,
  },
  eyebrow: { fontSize: 10, fontWeight: "700", letterSpacing: 1.5 },
  title: {
    fontSize: 27,
    lineHeight: 33,
    fontWeight: "700",
    letterSpacing: -1,
    marginTop: 12,
  },
  subtitle: { fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  choice: {
    width: "48%",
    flexGrow: 1,
    minHeight: 72,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  choiceTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  mark: { fontSize: 22, fontWeight: "600" },
  choiceTitle: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: "600" },
  input: {
    minHeight: 72,
    borderWidth: 1,
    borderRadius: 10,
    padding: 16,
    fontSize: 16,
    marginTop: 14,
    textAlignVertical: "top",
  },
  timeTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 18,
    marginBottom: 12,
  },
  times: { flexDirection: "row", gap: 10 },
  time: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 52,
    justifyContent: "center",
    alignItems: "center",
    padding: 10,
  },
  timeText: { fontSize: 16, fontWeight: "700" },
  note: { fontSize: 14, lineHeight: 20, marginBottom: 8 },
  advanced: { minHeight: 48, justifyContent: "center", marginTop: 8 },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primary: {
    minHeight: 50,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  primaryText: { fontSize: 17, fontWeight: "700", textAlign: "center" },
  pressed: { opacity: 0.8 },
});
