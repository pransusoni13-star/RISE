import { formatCanadianCopy } from "../../services/canadianEnglish";
import { LoadPending } from "../../components/load-failure";
import { useResumeRevision } from "../../services/useAppActivity";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { MissionReceipt } from "../../components/mission-receipt";
import { RiseButton, RiseCard, RiseEyebrow } from "../../components/rise-ui";
import { getCachedCurrentUser, RiseUser } from "../../services/auth";
import { getAvailableMissionDay } from "../../services/dayUnlock";
import {
  missionRepository,
  MissionRecord,
} from "../../services/missionRepository";
import {
  createSevenDayPlan,
  loadProfile,
  updateProfile,
  RiseProfile,
} from "../../services/personalization";
import { useRiseAppearance } from "../../services/appearance";
import {useLocalDay} from "../../services/useLocalDay";
import {
  canStartNextCycle,
  nextPracticeCycle,
} from "../../services/practiceCycle";
import { missionNextAction } from "../../services/missionReadiness";
import { missionQuizParams } from "../../services/missionLesson";
import {nextPracticeFocus} from "../../services/practiceRoadmap";

export default function TodayTabScreen() {
  useLocalDay();
  const resumeRevision = useResumeRevision();
  const { theme } = useRiseAppearance();
  const [profile, setProfile] = useState<RiseProfile | null>(null);
  const [user, setUser] = useState<RiseUser | null>(null);
  const [records, setRecords] = useState<Record<string, MissionRecord>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [renewing, setRenewing] = useState(false);
  const [renewError, setRenewError] = useState("");
  const renewLock = useRef(false);
  const feedbackLock = useRef(false);
  const [feedbackBusy, setFeedbackBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      // A changed key represents an explicit retry and intentionally restarts this load.
      void reloadKey;
    void resumeRevision;
      let active = true;
      setLoadError("");
      void Promise.all([
        loadProfile(),
        getCachedCurrentUser().catch(() => null),
        missionRepository.list(),
      ])
        .then(([storedProfile, storedUser, storedRecords]) => {
          if (!active) return;
          setProfile(storedProfile);
          setUser(storedUser);
          setRecords(
            Object.fromEntries(
              storedRecords.map((record) => [record.missionId, record]),
            ),
          );
        })
        .catch(() => {
          if (active)
            setLoadError(
              "RISE could not open your saved mission. Your progress has not been changed.",
            );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [reloadKey, resumeRevision]),
  );

  const plan = useMemo(
    () => (profile ? createSevenDayPlan(profile) : []),
    [profile],
  );
  const completedDays = useMemo(
    () =>
      plan
        .filter((mission) => records[mission.id]?.status === "completed")
        .map((mission) => mission.day),
    [plan, records],
  );
  const availableDay = getAvailableMissionDay(
    profile?.skillStartDate,
    plan.length || 1,
    completedDays,
  );
  const todayMission = plan[availableDay - 1] || plan[0];
  const todayRecord = todayMission ? records[todayMission.id] : undefined;
  const todayComplete = todayRecord?.status === "completed";
  const nextAction = todayMission ? missionNextAction(todayMission, todayRecord) : { stage: "learn" as const, label: "Start today’s mission" };
  const missionStage = todayComplete
    ? 3
    : todayRecord?.status === "proof_required" ||
        todayRecord?.status === "proof_submitted"
      ? 2
      : todayRecord?.status === "in_progress"
        ? 1
        : 0;
  const hasStarted = missionStage > 0;
  const firstName = user?.display_name.trim().split(/\s+/)[0];
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
        ? "Good afternoon"
        : hour < 21
          ? "Good evening"
          : "Good night";
  const missionSummary = (
    (todayMission?.steps[todayMission.dailyFlowVersion === 1 ? 1 : 0] || todayMission?.description) || "Your next focused step is ready."
  ).split(/(?<=[.!?])\s+/)[0];
  const cycleProgress = plan.length
    ? Math.round((completedDays.length / plan.length) * 100)
    : 0;
  const cycleComplete = plan.length > 0 && completedDays.length === plan.length;
  const lastCompletedAt = records[plan[plan.length - 1]?.id]?.completedAt;
  const canRenew = cycleComplete && canStartNextCycle(lastCompletedAt);

  const renewCycle = async () => {
    if (renewLock.current || !profile || !canRenew) return;
    renewLock.current = true;
    setRenewing(true);
    setRenewError("");
    try {
      const current = await loadProfile();
      if (current.skillStartDate !== profile.skillStartDate)
        throw new Error("Your plan changed. Reopen Today to continue.");
      setProfile(
        await updateProfile({...nextPracticeCycle(current, lastCompletedAt), ...nextPracticeFocus(current,plan,Object.values(records))}),
      );
    } catch (error) {
      setRenewError(
        error instanceof Error
          ? error.message
          : "Your saved week is safe. Try again.",
      );
    } finally {
      renewLock.current = false;
      setRenewing(false);
    }
  };

  const openTodayMission = () => {
    if (!todayMission) return;
    if (nextAction.stage === "quiz") return router.push({ pathname: "/quiz", params: { ...missionQuizParams(todayMission), dailyMissionId: todayMission.id } } as never);
    if (nextAction.stage === "evidence") return router.push({ pathname: "/proof", params: { missionId: todayMission.id, task: todayMission.title, goal: todayMission.goal, skillId: todayMission.skillId, missionContext: `${todayMission.title} ${todayMission.focusSkill} ${todayMission.successCriteria}` } } as never);
    router.push({ pathname: nextAction.stage === "learn" ? "/(tabs)/learn" : "/action", params: { mission: JSON.stringify(todayMission) } } as never);
  };
  const saveUsefulness = async (useful: boolean) => {
    if (!todayMission || !todayComplete || feedbackLock.current) return;
    feedbackLock.current = true; setFeedbackBusy(true);
    try {
      const current = await missionRepository.get(todayMission.id);
      const saved = await missionRepository.patch(todayMission.id, { feedback: { ...current.feedback, useful, submittedAt: new Date().toISOString() } });
      setRecords(value => ({ ...value, [saved.missionId]: saved }));
      await updateProfile({ lastMissionUseful: useful });
    } catch { Alert.alert("Feedback not fully saved", "Your mission remains complete. Try again when ready."); }
    finally { feedbackLock.current = false; setFeedbackBusy(false); }
  };

  const openCycleQuiz = () => {
    const finalMission = plan[plan.length - 1];
    if (!finalMission || !profile) return;
    router.push({
      pathname: "/quiz",
      params: {
        cycleGate: "1",
        cycleId: finalMission.id,
        skillId: profile.weeklySkill || finalMission.skillId,
        goal: profile.selectedGoals[0] || finalMission.goal,
        goals: JSON.stringify(profile.selectedGoals),
        commitment: profile.commitment || "Every 7 days",
        focusSkill: finalMission.focusSkill,
        missionTitle: finalMission.title,
        missionSteps: JSON.stringify(finalMission.steps),
        successCriteria: finalMission.successCriteria,
        reflectionPrompt: finalMission.reflectionPrompt || "",
      },
    } as any);
  };

  if (loading) return <LoadPending />;

  if (loadError) {
    return (
      <View style={[styles.statePage, { backgroundColor: theme.background }]}>
        <Text style={[styles.stateTitle, { color: theme.text }]}>
          Your mission is still safe.
        </Text>
        <Text style={[styles.stateText, { color: theme.muted }]}>
          {loadError}
        </Text>
        <View style={styles.stateAction}>
          <RiseButton
            label="Try again"
            onPress={() => {
              setLoading(true);
              setReloadKey((value) => value + 1);
            }}
          />
        </View>
      </View>
    );
  }

  if (!profile || !todayMission) {
    return (
      <View style={[styles.statePage, { backgroundColor: theme.background }]}>
        <Text style={[styles.stateTitle, { color: theme.text }]}>
          Choose your first direction.
        </Text>
        <Text style={[styles.stateText, { color: theme.muted }]}>
          RISE needs one goal before it can build today’s focused mission.
        </Text>
        <View style={styles.stateAction}>
          <RiseButton
            label="Choose my first task"
            onPress={() => router.replace("/quick-start" as never)}
          />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.greeting, { color: theme.muted }]}>
        {greeting}
        {firstName ? `, ${firstName}` : ""}.
      </Text>
      <Text
        accessibilityRole="header"
        style={[styles.heading, { color: theme.text }]}
      >
        {todayComplete
          ? "Today, completed."
          : "Today’s mission"}
      </Text>
      <RiseCard style={styles.missionCard}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1, minWidth: 0 }}><RiseEyebrow>
            {`DAY ${todayMission.day} · ${todayMission.focusSkill}`}
          </RiseEyebrow></View>
          <View
            style={[styles.timePill, { backgroundColor: theme.surfaceStrong }]}
          >
            <Text style={[styles.timeText, { color: theme.accent }]}>
              {todayComplete ? "✓ Done" : `${todayMission?.duration || 5} min`}
            </Text>
          </View>
        </View>
        <Text style={[styles.missionTitle, { color: theme.text }]}>
          {formatCanadianCopy(todayMission?.title || "Try one small practice task")}
        </Text>
        <Text
          style={[styles.missionSummary, { color: theme.muted }]}
          numberOfLines={3}
        >
          {todayComplete
            ? todayRecord?.proof?.description ||
              "Your task is saved on this device."
            : formatCanadianCopy(missionSummary)}
        </Text>
        <MissionReceipt mission={todayMission} record={todayRecord} />
        <View style={styles.primaryAction}>
          <RiseButton
            label={
              renewing
                ? "Opening your next week…"
                : cycleComplete
                  ? canRenew
                    ? "Start a fresh week  ↗"
                    : "Review completed missions"
                  : nextAction.label
            }
            disabled={renewing || feedbackBusy}
            onPress={() =>
              cycleComplete
                ? canRenew
                  ? void renewCycle()
                  : router.push("/(tabs)/progress" as never)
                : openTodayMission()
            }
          />
        </View>
        {renewError ? (
          <Text
            accessibilityRole="alert"
            style={[styles.progressNote, { color: theme.text }]}
          >
            {renewError}
          </Text>
        ) : null}
        <Text style={[styles.progressNote, { color: theme.muted }]}>
          {cycleComplete
            ? canRenew
              ? "Same goal. One fresh step at a time."
              : "Your next week opens tomorrow. No setup needed."
            : todayComplete
              ? "Saved. Your next mission opens tomorrow."
              : hasStarted
                ? "Your last step is saved. Start from there."
                : todayMission.dailyFlowVersion === 1 ? "Four steps · summary & media · daily quiz" : "Learn first, or start with step one."}
        </Text>
        {cycleComplete ? (
          <View style={styles.primaryAction}>
            <RiseButton
              variant="secondary"
              label="Review with an optional quiz"
              onPress={openCycleQuiz}
              disabled={renewing}
            />
          </View>
        ) : null}
      </RiseCard>
      {todayComplete ? <View style={{ marginTop: 16, borderBottomWidth: 1, borderColor: theme.border, paddingBottom: 12 }}>
        <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600" }}>Was today’s practice useful?</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 }}>
          {([true, false] as const).map(value => <Pressable key={String(value)} accessibilityRole="button" accessibilityState={{ selected: todayRecord?.feedback?.useful === value, disabled: feedbackBusy || renewing }} disabled={feedbackBusy || renewing} onPress={() => void saveUsefulness(value)} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderWidth: 1, borderRadius: 8, borderColor: todayRecord?.feedback?.useful === value ? theme.accent : theme.controlBorder }}>
            <Text style={{ color: theme.text }}>{todayRecord?.feedback?.useful === value ? "✓ " : ""}{value ? "Yes, useful" : "Needs a change"}</Text>
          </Pressable>)}
        </View>
        <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18, marginTop: 6 }}>Optional. This helps shape your next practice cycle; it awards no extra XP.</Text>
      </View> : null}
      {profile.dailyFlowVersion !== 1 ? <View style={{ marginTop: 12 }}>
        <RiseButton variant="secondary" label="Use four-step missions" disabled={renewing || (hasStarted && !todayComplete)} onPress={() => Alert.alert("Start guided practice?", "Your completed work stays in Progress. This starts a fresh four-step cycle for the same goal, with a summary, photo or video, and a daily quiz.", [
          { text: "Keep this plan", style: "cancel" },
          { text: "Start guided cycle", onPress: () => { void (async () => {
            if (renewLock.current) return;
            renewLock.current = true; setRenewing(true);
            try {
              const current = await loadProfile();
              if (current.skillStartDate !== profile.skillStartDate) throw new Error("Your plan changed. Reopen Today.");
              setProfile(await updateProfile({ dailyFlowVersion: 1, goalLibraryVersion: 2, skillStartDate: new Date().toISOString(), practiceCycle: (current.practiceCycle || 1) + 1 }));
            } catch (error) { Alert.alert("Couldn’t switch plans", error instanceof Error ? error.message : "Your saved work is still here."); }
            finally { renewLock.current = false; setRenewing(false); }
          })(); } },
        ])} />
        {hasStarted && !todayComplete ? <Text style={[styles.cycleHelp, { color: theme.muted }]}>Finish your saved task first, then switch without losing its work.</Text> : null}
      </View> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        {[["/(tabs)/learn", "Guide & quiz"], ["/tour", "How to use RISE"]].map(([route, label]) => (
          <Pressable key={route} accessibilityRole="button" onPress={() => router.push(route as never)} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderColor: theme.controlBorder, borderRadius: 12 }}>
            <Text style={{ color: theme.accent, fontSize: 14 }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.cycleHeader}>
        <Text style={[styles.cycleTitle, { color: theme.text }]}>
          {plan.length === 7 ? "Your week" : "Your practice cycle"}
        </Text>
        <Text style={[styles.cycleLabel, { color: theme.muted }]}>
          {completedDays.length} / {plan.length} tasks
        </Text>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Tasks saved this cycle"
        accessibilityValue={{
          min: 0,
          max: plan.length,
          now: completedDays.length,
        }}
        style={[styles.cycleTrack, { backgroundColor: theme.surfaceStrong }]}
      >
        <View
          style={[
            styles.cycleFill,
            { backgroundColor: theme.accent, width: `${cycleProgress}%` },
          ]}
        />
      </View>
      <Text style={[styles.cycleHelp, { color: theme.muted }]}>
        {completedDays.length
          ? `${completedDays.length} mission${completedDays.length === 1 ? "" : "s"} saved. Progress you can come back to.`
          : "Your first mission starts here."}
      </Text>
      {todayComplete && !cycleComplete && plan[availableDay] ? (
        <View
          style={[
            styles.tomorrow,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.tomorrowLabel, { color: theme.accent }]}>
            NEXT MISSION · TOMORROW
          </Text>
          <Text style={[styles.tomorrowTitle, { color: theme.text }]}>
            {formatCanadianCopy(plan[availableDay].title)}
          </Text>
          <Text style={[styles.cycleHelp, { color: theme.muted }]}>
            Opens tomorrow. Your completed mission stays available above.
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    padding: 18,
    paddingTop: 14,
    paddingBottom: 32,
  },
  statePage: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },
  stateTitle: {
    fontSize: 25,
    lineHeight: 32,
    fontWeight: "800",
    textAlign: "center",
  },
  stateText: {
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    marginTop: 12,
  },
  stateAction: { width: "100%", marginTop: 22 },
  greeting: { fontSize: 14, lineHeight: 21 },
  heading: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    letterSpacing: -0.8,
    marginTop: 9,
    marginBottom: 16,
  },
  missionCard: { padding: 18, borderRadius: 10 },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  timePill: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 20 },
  timeText: { fontSize: 12, fontWeight: "700" },
  taskMark: {
    height: 58,
    width: 58,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 26,
    marginBottom: 20,
  },
  taskGlyph: { fontSize: 30, fontWeight: "500" },
  missionTitle: {
    fontSize: 23,
    lineHeight: 29,
    fontWeight: "700",
    letterSpacing: -0.7,
  },
  missionSummary: { fontSize: 15, lineHeight: 22, marginTop: 10 },
  primaryAction: { marginTop: 16 },
  progressNote: {
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 12,
  },
  cycleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 27,
    marginBottom: 13,
  },
  cycleTitle: { fontSize: 17, fontWeight: "700" },
  cycleLabel: { fontSize: 12 },
  cycleTrack: { height: 7, borderRadius: 8, overflow: "hidden" },
  cycleFill: { height: "100%", borderRadius: 8 },
  cycleHelp: { fontSize: 13, lineHeight: 20, marginTop: 10 },
  tomorrow: { padding: 16, borderRadius: 10, borderWidth: 1, marginTop: 26 },
  tomorrowLabel: { fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  tomorrowTitle: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: "700",
    marginTop: 10,
  },
});
