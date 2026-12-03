import { formatCanadianCopy } from "../services/canadianEnglish";
import { discardDraftMissionMedia, retainDraftMissionMedia } from "../services/draftMedia";
import { getFormDraftGeneration } from "../services/formDrafts";
import { useFormDraft } from "../services/useFormDraft";
import { DraftStatus } from "../components/draft-status";
import { LoadFailure, LoadPending } from "../components/load-failure";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Alert,
  Linking,
  ActivityIndicator,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { router, useLocalSearchParams } from "expo-router";

import {
  addXP,
  addSkillXP,
  progressRepository,
} from "../services/progressEngine";
import { EvidencePreview } from "../components/evidence-preview";
import { retainMissionMedia } from "../services/missionMedia";
import { submitMissionEvidence } from "../services/missionCompletion";
import { missionQuizParams } from "../services/missionLesson";
import { MissionFeedback, missionRepository } from "../services/missionRepository";
import { createSevenDayPlan, loadProfile, PersonalizedMission, updateProfile } from "../services/personalization";
import { isProofUriReused, ProofAssetDetails, reviewProof, validateProofAsset } from "../services/proofValidation";
import { capturePrivateDataSession, recordProgressEvent } from "../services/auth";
import { getAvailableMissionDay } from "../services/dayUnlock";
import { useRiseAppearance, type RiseTheme } from "../services/appearance";

export default function ProofScreen() {
  const params = useLocalSearchParams();
  return <ProofContent key={JSON.stringify([params.missionId, params.task, params.goal])} />;
}

function ProofContent() {
  const insets = useSafeAreaInsets();
  const { theme } = useRiseAppearance();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const formActive = useRef(true);
  useEffect(() => { formActive.current = true; return () => { formActive.current = false; }; }, []);
  const pickerSession = useRef(capturePrivateDataSession());
  const pickerEpoch = useRef(getFormDraftGeneration());
  const params = useLocalSearchParams();

  const routeTaskTitle =
    typeof params.task === "string"
      ? params.task
      : "Today's Task";

  const skillId =
    typeof params.skillId === "string"
      ? params.skillId
      : "practical-skills";

  const routeGoal =
    typeof params.goal === "string"
      ? params.goal.trim().toLowerCase().replace(/\s+/g, "-")
      : "personal";
  const missionId = typeof params.missionId === "string" ? params.missionId : `${routeGoal}:${routeTaskTitle}`;
  const routeMissionContext = typeof params.missionContext === "string" ? params.missionContext : `${routeTaskTitle} ${routeGoal}`;

  const [guidedMission, setGuidedMission] = useState<PersonalizedMission | null>(null);
  const taskTitle = guidedMission?.title || routeTaskTitle;
  const goal = guidedMission?.goal || routeGoal;
  const missionContext = guidedMission ? `${guidedMission.title} ${guidedMission.focusSkill} ${guidedMission.successCriteria}` : routeMissionContext;
  const draft = useFormDraft(`proof:${missionId}`, { proofType: "text", uri: "", asset: "", reflection: "", description: "", matches: false, owns: false, sourceUri: "" }, { pathname: "/proof", params: { missionId } });
  const [draftProofType, setDraftProofType] = draft.field("proofType");
  const proofType = (["photo", "video", "text"].includes(draftProofType) ? draftProofType : null) as "photo" | "video" | "text" | null;
  const setProofType = (value: "photo" | "video" | "text" | null) => setDraftProofType(value || "");
  const [assetUri, setAssetUri] = draft.field("uri");
  const [assetJson, setAssetJson] = draft.field("asset");
  const assetDetails = useMemo<ProofAssetDetails | null>(() => { try { const parsed = JSON.parse(assetJson); return validateProofAsset(parsed).allowed ? parsed : null; } catch { return null; } }, [assetJson]);
  const setAssetDetails = (value: ProofAssetDetails | null) => setAssetJson(value ? JSON.stringify(value) : "");
  const [reflection, setReflection] = draft.field("reflection");
  const [proofDescription, setProofDescription] = draft.field("description");
  const [matchesMission, setMatchesMission] = draft.field("matches");
  const [ownsWork, setOwnsWork] = draft.field("owns");
  const [nextMission, setNextMission] = useState<PersonalizedMission | null>(null);
  const [hasRemainingMissions, setHasRemainingMissions] = useState(false);
  const [isCycleMission, setIsCycleMission] = useState(false);

  const [submitted, setSubmitted] = useState(false);
  const [coins, setCoins] = useState(0);
  const [earnedXP, setEarnedXP] = useState(0);
  const [saving, setSaving] = useState(false);
  const [pickerBusy, setPickerBusy] = useState(false);
  const [pickerError, setPickerError] = useState("");
  const [difficultyFeedback, setDifficultyFeedback] = useState<MissionFeedback["difficulty"]>();
  const [usefulFeedback, setUsefulFeedback] = useState<boolean>();
  const [blockerFeedback, setBlockerFeedback] = useState<MissionFeedback["blocker"]>();
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [recordReady, setRecordReady] = useState(false);
  const [recordLoadError, setRecordLoadError] = useState("");
  const submitLock = useRef(false);
  const pickerLock = useRef(false);
  const feedbackLock = useRef(false);

  const refreshNextMission = async (currentMissionId: string) => {
    const profile = await loadProfile();
    const plan = createSevenDayPlan(profile);
    const records = await missionRepository.list();
    const completedDays = plan.filter((mission) => records.some((record) => record.missionId === mission.id && record.status === "completed")).map((mission) => mission.day);
    const availableDay = getAvailableMissionDay(profile.skillStartDate, plan.length || 1, completedDays);
    const index = plan.findIndex((mission) => mission.id === currentMissionId);
    setIsCycleMission(index >= 0);
    const candidate = index >= 0 ? plan[index + 1] || null : null;
    setHasRemainingMissions(Boolean(candidate));
    setNextMission(candidate && candidate.day <= availableDay ? candidate : null);
    return profile;
  };

  useEffect(() => {
    if (!draft.ready) return;
    let active = true;
    void missionRepository.get(missionId).then(async (record) => {
      if (!active) return;
      const canonical = createSevenDayPlan(await loadProfile()).find(m => m.id === missionId);
      if (!active) return;
      if (canonical?.dailyFlowVersion === 1) {
        setGuidedMission(canonical);
        if (!draft.hadSaved || proofType === "text") setProofType("photo");
        if (record.status === "proof_submitted" && record.proof?.review?.passed) {
          router.replace({ pathname: "/quiz", params: { ...missionQuizParams(canonical), dailyMissionId: missionId } } as never);
          return;
        }
      }
      if (record.reflection && !draft.hadSaved) setReflection(record.reflection);
      if (record.feedback) {
        setDifficultyFeedback(record.feedback.difficulty);
        setUsefulFeedback(record.feedback.useful);
        setBlockerFeedback(record.feedback.blocker);
      }
      if (record.status === "completed" && record.proof) {
        setProofType(record.proof.type);
        setAssetUri(record.proof.uri);
        setProofDescription(record.proof.description || "");
        setMatchesMission(record.proof.review?.checks.some((check) => check.id === "match" && check.passed) ?? true);
        setOwnsWork(record.proof.review?.checks.some((check) => check.id === "ownership" && check.passed) ?? true);
        await refreshNextMission(missionId);
        if (!active) return;
        setSubmitted(true);
      }
    }).then(() => { if (active) setRecordReady(true); }).catch(() => {
      if (active) setRecordLoadError("Your saved result could not be opened. Return to Today and try again. Your history has not been replaced.");
    });
    return () => { active = false; };
  // Draft hydration finishes before saved mission data is applied.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missionId, draft.ready]);

  const singleSummary = proofType === "text" || guidedMission?.dailyFlowVersion === 1;
  const resultDescription = singleSummary ? reflection : proofDescription;
  const proofReview = useMemo(() => reviewProof({
    evidenceType: proofType === "text" ? "text" : "media",
    asset: assetDetails,
    reflection,
    proofDescription: resultDescription,
    missionContext,
    matchesMission,
    ownsWork,
  }), [proofType, assetDetails, reflection, resultDescription, missionContext, matchesMission, ownsWork]);

  /*
   * A deterministic source makes proof rewards idempotent.
   *
   * This means:
   * - submitting the same proof twice does NOT give XP twice
   * - navigating away and returning does NOT allow another reward
   * - the progress system remains safe
   */
  const rewardSource = useMemo(() => {
    return `proof:${missionId}`;
  }, [missionId]);

  const acceptPickedAsset = async (asset: ImagePicker.ImagePickerAsset, type: "photo" | "video") => {
    let fileSize = asset.file?.size ?? asset.fileSize;
    if (Platform.OS !== "web") {
      try {
        const file = new File(asset.uri);
        if (file.exists) fileSize = file.size;
      } catch {
        // Some OS providers expose picker metadata but cannot be stat'ed.
        // Validation rejects missing or invalid sizes instead of accepting them.
      }
    }
    const details: ProofAssetDetails = {
      type,
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
      duration: asset.duration,
      fileSize,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
    };
    const restriction = validateProofAsset(details);
    if (!restriction.allowed) {
      setPickerError(restriction.reason);
      Alert.alert("Attachment not supported", restriction.reason);
      return;
    }

    try {
      const previousUri = assetUri;
      const retained = await retainDraftMissionMedia(details, pickerSession.current, pickerEpoch.current);
      if (!formActive.current) { await retained.discard(); return; }
      await draft.update({ proofType: type, uri: retained.asset.uri, asset: JSON.stringify(retained.asset), sourceUri: details.uri });
      if (previousUri && previousUri !== retained.asset.uri) {
        await missionRepository.list().then(records => discardDraftMissionMedia(previousUri, [retained.asset.uri, ...records.flatMap(record => record.proof?.uri ? [record.proof.uri] : [])], pickerSession.current, pickerEpoch.current)).catch(() => undefined);
      }
    } catch {
      setPickerError("Attachment not saved. Check free device storage, then retry. Your typed draft has not been cleared.");
    }
  };

  const removeSelectedAsset = async () => {
    if (submitLock.current || pickerLock.current || submitted) return;
    pickerLock.current = true; setPickerBusy(true);
    const previousUri = assetUri;
    try {
      await draft.update({ proofType: "", uri: "", asset: "", matches: false, owns: false, sourceUri: "" });
      await missionRepository.list().then(records => discardDraftMissionMedia(previousUri, records.flatMap(record => record.proof?.uri ? [record.proof.uri] : []), pickerSession.current, pickerEpoch.current)).catch(() => undefined);
    } catch { setPickerError("The change was not saved. Your earlier attachment remains on this device; try again."); }
    finally { pickerLock.current = false; setPickerBusy(false); }
  };

  const attachFromLibrary = async () => {
    if (submitLock.current || submitted || pickerLock.current) return;
    pickerLock.current = true; setPickerBusy(true);
    setPickerError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setPickerError("Photo access is off. Enable it in your phone Settings, then try again.");
        Alert.alert("Allow photo access", "Open your phone Settings, select RISE, and allow photo access.", [
          { text: "Not now", style: "cancel" },
          { text: "Open Settings", onPress: () => void Linking.openSettings() },
        ]);
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        allowsMultipleSelection: false,
        quality: 0.8,
        videoMaxDuration: 60,
      });
      const asset = result.canceled ? undefined : result.assets[0];
      if (asset?.uri) {
        const type = asset.type === "video" ? "video" : "photo";
        await acceptPickedAsset(asset, type);
      }
    } catch {
      console.warn("Proof library picker failed");
      setPickerError("Your library did not open. Reload RISE and check photo permission.");
      Alert.alert("Attachment did not open", "Reload RISE and try again. If access was denied, enable Photos in your phone Settings.");
    } finally {
      pickerLock.current = false; setPickerBusy(false);
    }
  };

  const captureProof = async (type: "photo" | "video") => {
    if (submitLock.current || submitted || pickerLock.current) return;
    pickerLock.current = true; setPickerBusy(true);
    setPickerError("");
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setPickerError("Camera access is off. Enable it in your phone Settings, then try again.");
        Alert.alert("Allow camera access", "Open your phone Settings, select RISE, and allow camera access.", [
          { text: "Not now", style: "cancel" },
          { text: "Open Settings", onPress: () => void Linking.openSettings() },
        ]);
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: type === "video" ? ["videos"] : ["images"],
        quality: 0.8,
        videoMaxDuration: 60,
      });
      const asset = result.canceled ? undefined : result.assets[0];
      if (asset?.uri) {
        await acceptPickedAsset(asset, type);
      }
    } catch {
      console.warn("Proof camera failed");
      setPickerError("The camera did not open. Reload RISE and check camera permission.");
      Alert.alert("Camera did not open", "Reload RISE and try again. You can also attach a saved screenshot or video.");
    } finally {
      pickerLock.current = false; setPickerBusy(false);
    }
  };

  const chooseCameraMode = () => {
    Alert.alert("Capture proof", "What would you like to create?", [
      { text: "Cancel", style: "cancel" },
      { text: "Take photo", onPress: () => void captureProof("photo") },
      { text: "Record video", onPress: () => void captureProof("video") },
    ]);
  };

  const saveProofProgress = async (
    xp: number,
    coinReward: number,
    title: string
  ) => {
    let credited = false;
    await progressRepository.update(current => {
      if (current.events.some(event => event.type === "proof" && event.metadata?.source === rewardSource)) return current;
      credited = true;
      const rewarded = addXP(current, xp, "proof", title, coinReward, {goal, skillId, source:rewardSource, passed:true});
      return addSkillXP(rewarded, skillId, xp, goal);
    });
    setEarnedXP(credited ? xp : 0);
    setCoins(credited ? coinReward : 0);
  };

  const submitProof = async () => {
    if (!proofType || (proofType !== "text" && !assetUri)) {
      Alert.alert(
        "Add proof",
        "Choose a photo or record a video first."
      );
      return;
    }

    if (!proofReview.passed) {
      const missing = proofReview.checks.filter((check) => !check.passed).map((check) => check.label).join(", ");
      Alert.alert("Proof needs another look", `Finish these checks before the next mission: ${missing}.`);
      return;
    }

    if (!recordReady || saving || submitted || submitLock.current || pickerLock.current) {
      return;
    }

    submitLock.current = true;
    setSaving(true);

    try {
      await draft.flush();
      const existingRecords = await missionRepository.list();
      if (proofType !== "text" && isProofUriReused(existingRecords, assetUri, missionId)) {
        Alert.alert("Use new proof for this mission", "This exact attachment was already used for another mission. Add a new photo, screenshot, or video that shows today’s work.");
        return;
      }
      const canonical = createSevenDayPlan(await loadProfile()).find(m => m.id === missionId);
      if (canonical?.dailyFlowVersion === 1) {
        if (!assetDetails || proofType === "text") throw new Error("Attach one photo or video before continuing.");
        const retained = await retainMissionMedia(assetDetails);
        try { await submitMissionEvidence(missionId, { asset: retained.asset, sourceUri: draft.value.sourceUri || assetDetails.uri, reflection, description: resultDescription, matchesMission, ownsWork }); }
        catch (error) {
          // Retain the file if storage acknowledgement was uncertain and it may be referenced.
          let referenced = true;
          try { referenced = (await missionRepository.get(missionId)).proof?.uri === retained.asset.uri; } catch { /* Preserve both possible copies for recovery. */ }
          if (!referenced) await retained.discard();
          throw error;
        }
        router.replace({ pathname: "/quiz", params: { ...missionQuizParams(canonical), dailyMissionId: missionId } } as never);
        return;
      }
      const parsedReward = Number(
        typeof params.reward === "string"
          ? params.reward
          : "50"
      );

      const signedReward =
        Number.isFinite(parsedReward) && parsedReward > 0
          ? parsedReward
          : 50;

      /*
       * Photo:
       *   60% of the base reward as XP
       *   20 Coins
       *
       * Video:
       *   60% of the base reward as XP
       *   25 Coins
       */
      const parsedCoins = Number(typeof params.coins === "string" ? params.coins : "15");
      const coinReward = Number.isFinite(parsedCoins) && parsedCoins > 0 ? parsedCoins : 15;

      const xpReward = signedReward;

      await saveProofProgress(
        xpReward,
        coinReward,
        `Proof submitted: ${taskTitle}`
      );
      const submittedAt = new Date().toISOString();
      await missionRepository.patch(missionId, {
        status: "completed",
        reflection,
        proof: { uri: assetUri, type: proofType, missionId, submittedAt, description: resultDescription.trim(), review: proofReview },
        completedAt: submittedAt,
      });
      const missionMinutes = Number(typeof params.duration === "string" ? params.duration : "0");
      await recordProgressEvent({
        clientEventId: `mission:${missionId}`,
        eventType: "mission_completed",
        skillSlug: skillId.trim().toLowerCase().replace(/\s+/g, "-"),
        minutes: Number.isFinite(missionMinutes) ? missionMinutes : 0,
        metadata: { goal, proofType, completedAt: submittedAt },
      }).catch(() => undefined);
      await refreshNextMission(missionId);
      setSubmitted(true);
    } catch (error) {
      console.log(
        "Failed to save proof reward:",
        error
      );

      Alert.alert(
        "Could not save progress",
        "Your proof could not be saved. Please try again."
      );
    } finally {
      submitLock.current = false;
      setSaving(false);
    }
  };

  const saveFeedback = async (changes: Partial<MissionFeedback>) => {
    if (feedbackLock.current) return;
    feedbackLock.current = true;
    const difficulty = changes.difficulty ?? difficultyFeedback;
    const useful = changes.useful ?? usefulFeedback;
    const blocker = changes.blocker ?? blockerFeedback;
    setFeedbackSaving(true);
    try {
      const feedback: MissionFeedback = {
        difficulty,
        useful,
        blocker,
        submittedAt: new Date().toISOString(),
      };
      await missionRepository.patch(missionId, { feedback });
      const currentProfile = await loadProfile();
      await updateProfile({
        lastDifficultyFeedback: difficulty,
        lastMissionUseful: useful,
        lastBlocker: blocker,
        feedbackCount: (currentProfile.feedbackCount || 0) + (!difficultyFeedback && difficulty ? 1 : 0),
      });
      setDifficultyFeedback(difficulty);
      setUsefulFeedback(useful);
      setBlockerFeedback(blocker);
      await refreshNextMission(missionId);
    } catch {
      Alert.alert("Feedback was not saved", "Your mission is complete. You can continue and try feedback again later.");
    } finally {
      feedbackLock.current = false;
      setFeedbackSaving(false);
    }
  };

  if (draft.loadError) return <LoadFailure title="Your evidence draft could not be opened" onRetry={draft.retry} />;
  if (!draft.ready) return <LoadPending />;
  if (submitted) {
    return (
      <View style={[styles.successContainer, { backgroundColor: theme.background }]}>
        <ScrollView
          contentContainerStyle={styles.successContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.successCircle}>
            <Text style={styles.successCheck}>
              ✓
            </Text>
          </View>

          <Text style={[styles.successTitle, { color: theme.text }]}>
            You did it.
          </Text>

          <Text style={[styles.successSubtitle, { color: theme.muted }]}>
            {formatCanadianCopy(taskTitle)} completed.
          </Text>

          {earnedXP > 0 ? (
            <View style={[styles.xpCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={styles.xpEmoji}>
                ⚡
              </Text>

              <View style={styles.xpContent}>
                <Text style={styles.xpAmount}>
                  +{earnedXP} XP
                </Text>

                <Text style={[styles.xpText, { color: theme.muted }]}>
                  Your progress has been updated.
                </Text>
              </View>
            </View>
          ) : (
            <View style={[styles.xpCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={styles.xpEmoji}>
                ✓
              </Text>

              <View style={styles.xpContent}>
                <Text style={styles.xpAmount}>
                  Proof saved
                </Text>

                <Text style={[styles.xpText, { color: theme.muted }]}>
                  Your result is saved. Reopening it does not earn the reward again.
                </Text>
              </View>
            </View>
          )}

          {coins > 0 && (
            <View style={[styles.coinCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={styles.coinEmoji}>
                🪙
              </Text>

              <View style={styles.coinContent}>
                <Text style={styles.coinAmount}>
                  +{coins} RISE Coins
                </Text>

                <Text style={[styles.coinText, { color: theme.muted }]}>
                  Keep building your momentum.
                </Text>
              </View>
            </View>
          )}

          {proofType && (
            <View style={[styles.verifiedCard, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }]}>
              <Text style={styles.verifiedIcon}>
                {proofType === "video"
                  ? "🎥"
                  : proofType === "text" ? "✍️" : "📸"}
              </Text>

              <View style={styles.verifiedContent}>
                <Text style={[styles.verifiedTitle, { color: theme.text }]}>
                  Submission checks passed
                </Text>

                <Text style={[styles.verifiedText, { color: theme.muted }]}>
                  Your result and reflection are saved. Progress is self-reported; RISE does not independently verify your work.
                </Text>
              </View>
            </View>
          )}

          <View style={[styles.feedbackCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={styles.feedbackEyebrow}>OPTIONAL · PERSONALIZE THE NEXT MISSION</Text>
            <Text style={[styles.feedbackTitle, { color: theme.text }]}>How did this feel?</Text>
            <View style={styles.feedbackRow}>
              {([
                ["too_easy", "Too easy"],
                ["right", "Right level"],
                ["too_hard", "Too hard"],
              ] as const).map(([value, label]) => (
                <FeedbackChoice key={value} selected={difficultyFeedback === value} disabled={feedbackSaving} label={label} onPress={() => void saveFeedback({ difficulty: value })} />
              ))}
            </View>
            <Text style={[styles.feedbackQuestion, { color: theme.muted }]}>Was it useful?</Text>
            <View style={styles.feedbackRow}>
              <FeedbackChoice selected={usefulFeedback === true} disabled={feedbackSaving} label="Yes, useful" onPress={() => void saveFeedback({ useful: true })} />
              <FeedbackChoice selected={usefulFeedback === false} disabled={feedbackSaving} label="Not useful yet" onPress={() => void saveFeedback({ useful: false })} />
            </View>
            {(difficultyFeedback === "too_hard" || usefulFeedback === false) ? <>
              <Text style={[styles.feedbackQuestion, { color: theme.muted }]}>What got in the way?</Text>
              <View style={styles.feedbackRow}>
                {([[
                  "time", "Time"], ["instructions", "Clarity"], ["tools", "Tools"], ["confidence", "Confidence"], ["none", "Nothing"]] as const).map(([value, label]) => (
                  <FeedbackChoice key={value} selected={blockerFeedback === value} disabled={feedbackSaving} label={label} onPress={() => void saveFeedback({ blocker: value })} />
                ))}
              </View>
            </> : null}
            {feedbackSaving ? <Text style={styles.feedbackSaving}>Saving your preference...</Text> : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={!isCycleMission ? "View my progress" : nextMission ? "Start next mission" : hasRemainingMissions ? "Return to Today" : "Take cycle quiz"}
            style={({ pressed }) => [
              styles.continueButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => !isCycleMission ? router.replace("/(tabs)/progress" as any) : nextMission
              ? router.replace({ pathname: "/action", params: { mission: JSON.stringify(nextMission) } } as any)
              : hasRemainingMissions
                ? router.replace("/(tabs)/today" as any)
                : void loadProfile().then((profile) => {
                    const plan = createSevenDayPlan(profile);
                    const finalMission = plan[plan.length - 1];
                    router.replace({
                      pathname: "/quiz",
                      params: {
                        cycleGate: "1",
                        cycleId: missionId,
                        skillId: profile.weeklySkill || skillId,
                        goal: profile.selectedGoals[0] || goal,
                        goals: JSON.stringify(profile.selectedGoals),
                        commitment: profile.commitment || "Every 7 days",
                        focusSkill: finalMission?.focusSkill || profile.weeklySkill || skillId,
                        missionTitle: finalMission?.title || taskTitle,
                        missionSteps: JSON.stringify(finalMission?.steps || []),
                        successCriteria: finalMission?.successCriteria || "",
                        reflectionPrompt: finalMission?.reflectionPrompt || "",
                      },
                    } as any);
                  }).catch(() => Alert.alert("Plan could not be opened", "Your result is saved. Return to Today and try again."))}
          >
            <Text style={styles.continueButtonText}>
              {!isCycleMission ? "View my saved progress" : nextMission ? "Start Next Mission" : hasRemainingMissions ? "Done for today — come back tomorrow" : "Take Cycle Quiz to Unlock"}
            </Text>

            <Text style={styles.arrow}>
              →
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View my progress"
            style={styles.todayButton}
            onPress={() =>
              router.push("/progress-screen" as any)
            }
          >
            <Text style={styles.todayButtonText}>
              View My Progress
            </Text>
          </Pressable>

        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: theme.background }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: theme.background, borderBottomColor: theme.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: saving }}
          onPress={() => router.back()}
          style={styles.backButton}
          disabled={saving}
        >
          <Text style={styles.backText}>
            ‹
          </Text>
        </Pressable>

        <Text style={styles.headerTitle}>
          RISE PROOF
        </Text>

        <View style={styles.headerSpace} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.emoji}>
          🔥
        </Text>

        <Text style={[styles.title, { color: theme.text }]}>
          Save your{"\n"}
          <Text style={styles.greenText}>
            progress.
          </Text>
        </Text>

        <Text style={[styles.subtitle, { color: theme.muted }]}>
          Record what changed. A written result is enough;
          photos and videos are optional. Every format earns the same reward.
        </Text>
        {!recordReady && !recordLoadError ? <ActivityIndicator accessibilityLabel="Opening your saved result" color={theme.accent} /> : null}
        {recordLoadError ? <Text accessibilityRole="alert" style={[styles.reviewText, { color: theme.text }]}>{recordLoadError}</Text> : null}

        <View style={[styles.taskCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.taskLabel}>
            TODAY’S TASK
          </Text>

          <Text style={[styles.taskTitle, { color: theme.text }]}>
            {formatCanadianCopy(taskTitle)}
          </Text>
        </View>

        <View style={[styles.xpInfoCard, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }]}>
          <View style={styles.xpInfoIcon}>
            <Text style={styles.xpInfoEmoji}>
              ⚡
            </Text>
          </View>

          <View style={styles.xpInfoContent}>
            <Text style={[styles.xpInfoTitle, { color: theme.text }]}>
              Keep a useful record
            </Text>

            <Text style={[styles.xpInfoText, { color: theme.muted }]}>
              Save an honest result you can compare with your next attempt.
            </Text>
          </View>
        </View>

        {guidedMission ? <View style={[styles.reviewCard, { backgroundColor: theme.surfaceStrong, borderColor: theme.controlBorder }]}>
          <Text style={[styles.reviewTitle, { color: theme.text }]}>Review your result</Text>
          <Text style={[styles.reviewText, { color: theme.muted }]}>{guidedMission.successCriteria}</Text>
          <Text style={[styles.reviewText, { color: theme.muted }]}>{guidedMission.coachTip || guidedMission.ifStuck || "Compare your attempt with the guide. Choose one specific part to improve next time."}</Text>
          <Text style={[styles.localNote, { color: theme.muted }]}>Use this guide to review your work. File checks do not judge the skill shown in a photo or video.</Text>
        </View> : null}
        <Text style={styles.sectionTitle}>
          Choose how to record it
        </Text>

        {!guidedMission ? <Pressable accessibilityRole="radio" accessibilityState={{ selected: proofType === "text", disabled: saving || pickerBusy }} disabled={saving || pickerBusy} onPress={() => { setProofType("text"); setAssetUri(""); setAssetDetails(null); setPickerError(""); setMatchesMission(false); setOwnsWork(false); }} style={[styles.reviewCard, { backgroundColor: theme.surface, borderColor: proofType === "text" ? theme.accent : theme.border }]}>
          <Text style={[styles.reviewTitle, { color: theme.text }]}>✍️ Written result</Text>
          <Text style={[styles.reviewText, { color: theme.muted }]}>Describe your attempt and what happened. No camera or photo permission needed.</Text>
        </Pressable> : null}

        <View style={styles.options}>
          <Pressable
            onPress={attachFromLibrary}
            style={({ pressed }) => [
              styles.optionCard, { backgroundColor: theme.surface, borderColor: theme.border },
              proofType === "photo" &&
                styles.optionSelected,
              pressed && styles.optionPressed,
            ]}
            disabled={saving || pickerBusy}
          >
            <View style={styles.optionIcon}>
              <Text style={styles.optionEmoji}>
                📸
              </Text>
            </View>

            <Text style={[styles.optionTitle, { color: theme.text }]}>
              Choose from phone
            </Text>

            <Text style={[styles.optionDescription, { color: theme.muted }]}>
              Photo, screenshot, or video
            </Text>

            <Text style={styles.reward}>
              Private on this device
            </Text>
          </Pressable>

          <Pressable
            onPress={chooseCameraMode}
            style={({ pressed }) => [
              styles.optionCard, { backgroundColor: theme.surface, borderColor: theme.border },
              proofType === "video" &&
                styles.optionSelected,
              pressed && styles.optionPressed,
            ]}
            disabled={saving || pickerBusy}
          >
            <View style={styles.optionIcon}>
              <Text style={styles.optionEmoji}>
                🎥
              </Text>
            </View>

            <Text style={[styles.optionTitle, { color: theme.text }]}>
              Use camera
            </Text>

            <Text style={[styles.optionDescription, { color: theme.muted }]}>
              Take a photo or record video
            </Text>

            <Text style={styles.reward}>
              Up to 60 seconds
            </Text>
          </Pressable>
        </View>

        {pickerBusy ? (
          <View style={styles.pickerStatus}>
            <ActivityIndicator color="#7AF5B8" />
            <Text style={styles.pickerStatusText}>Opening your phone...</Text>
          </View>
        ) : null}
        {pickerError ? <Text style={styles.errorText}>{pickerError}</Text> : null}

        {proofType && assetUri ? (
          <View style={styles.selectedProof}>
            <Text style={styles.selectedCheck}>
              ✓
            </Text>

            <Text style={[styles.selectedText, { color: theme.text }]}>
              {proofType === "video"
                ? "Video selected"
                : "Screenshot or photo selected"}
            </Text>
            <EvidencePreview key={assetUri} uri={assetUri} type={proofType === "video" ? "video" : "photo"} description={resultDescription} onUnavailable={() => { setAssetDetails(null); setPickerError("This attachment could not be opened. Choose another downloaded file."); }} />
            <Pressable accessibilityRole="button" accessibilityLabel="Remove or replace proof attachment" style={{ minHeight: 44, justifyContent: "center" }} disabled={saving || pickerBusy} onPress={() => void removeSelectedAsset()}>
              <Text style={styles.replaceText}>Remove or replace</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.reviewCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <DraftStatus saved={draft.hadSaved} status={draft.status} retry={draft.retry} />
          <Text style={styles.reviewEyebrow}>YOUR RESULT</Text>
          <Text style={[styles.reviewTitle, { color: theme.text }]}>{singleSummary ? "One summary of your practice" : "What does your attachment show?"}</Text>
          <Text style={[styles.reviewText, { color: theme.muted }]}>Name the attempt, a result you observed, and how it connects to “{formatCanadianCopy(taskTitle)}.” Include a count, time or concrete change when useful.</Text>
          <TextInput
            accessibilityLabel={singleSummary ? "Mission summary: attempt, result and next change" : "Describe how your attachment shows the mission result"}
            value={resultDescription}
            editable={!saving}
            onChangeText={singleSummary ? setReflection : setProofDescription}
            placeholder={singleSummary ? "In 2–3 sentences: what did you try, what happened, and what will you change next?" : `Describe what your attachment shows for “${taskTitle}”, including the result you recorded.`}
            placeholderTextColor={theme.muted}
            multiline
            maxLength={singleSummary ? 1200 : 500}
            style={[styles.reviewInput, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
          />
          {singleSummary ? <Text style={[styles.reviewText, { color: theme.muted }]}>Write once: 2–3 sentences naming the task, what happened and one next change. This is saved with your work.</Text> : <><Text style={[styles.reviewTitle, { color: theme.text }]}>What did you learn, and what will you try next?</Text>
          <TextInput accessibilityLabel="Mission reflection" value={reflection} editable={!saving} onChangeText={setReflection} placeholder="I tried… The result was… Next time I’ll change…" placeholderTextColor={theme.muted} multiline maxLength={1200} style={[styles.reviewInput, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]} /></>}
          <ReviewCheck checked={matchesMission} onPress={() => setMatchesMission((value) => !value)} text="This is an honest record of my attempt at this mission." />
          <ReviewCheck checked={ownsWork} onPress={() => setOwnsWork((value) => !value)} text="I created this work or have permission to submit it." />
          <View style={styles.reviewList}>{proofReview.checks.map((check) => <View key={check.id} style={styles.reviewRow}><Text style={[styles.reviewMark, check.passed && styles.reviewMarkPassed]}>{check.passed ? "✓" : "○"}</Text><View style={styles.reviewBody}><Text style={[styles.reviewCheckTitle, check.passed && styles.reviewCheckPassed]}>{check.label}</Text><Text style={[styles.reviewCheckDetail, { color: theme.muted }]}>{check.detail}</Text></View></View>)}</View>
          <Text style={[styles.localNote, { color: theme.muted }]}>File and summary checks support your own record. RISE does not verify technique, effort or whether the work was actually performed.</Text>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>
      <View style={[styles.footer, { marginBottom: insets.bottom + 8, backgroundColor: theme.background, borderTopColor: theme.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !recordReady || !proofReview.passed || saving || pickerBusy, busy: saving }}
          onPress={submitProof}
          style={({ pressed }) => [
            styles.submitButton,
            (!recordReady || !proofReview.passed || saving || pickerBusy) &&
              styles.submitButtonDisabled,
            pressed &&
              proofType &&
              !saving &&
              styles.buttonPressed,
          ]}
          disabled={!recordReady || !proofReview.passed || saving || pickerBusy}
        >
          <Text style={styles.submitText}>
            {!recordReady ? "Opening saved result…" : saving
              ? "Saving..."
              : proofReview.passed ? guidedMission ? "Save evidence → daily quiz" : "Save result + finish" : `Finish ${proofReview.checks.filter((check) => !check.passed).length} result checks`}
          </Text>

          <Text style={styles.arrow}>
            →
          </Text>
        </Pressable>

        <Text style={[styles.requiredText, { color: theme.muted }]}>
          Proof stays on this device in this version of RISE.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

function ReviewCheck({ checked, onPress, text }: { checked: boolean; onPress: () => void; text: string }) {
  const { theme } = useRiseAppearance();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={onPress} style={[styles.attestation, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }, checked && styles.attestationChecked]}><View style={[styles.checkBox, checked && styles.checkBoxChecked]}><Text style={styles.checkBoxText}>{checked ? "✓" : ""}</Text></View><Text style={[styles.attestationText, { color: theme.text }]}>{text}</Text></Pressable>;
}

function FeedbackChoice({selected, disabled, label, onPress}: {selected:boolean; disabled:boolean; label:string; onPress:()=>void}) {
  const {theme} = useRiseAppearance();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return <Pressable accessibilityRole="button" accessibilityState={{selected,disabled}} disabled={disabled} onPress={onPress} style={[styles.feedbackChip, {backgroundColor:selected ? theme.accent : theme.surfaceStrong,borderColor:selected ? theme.accent : theme.border}]}><Text style={[styles.feedbackChipText,{color:selected ? theme.accentInk : theme.text}]}>{label}</Text></Pressable>;
}

function createStyles(theme: RiseTheme) { return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },

  header: {
    minHeight: 68,
    flexShrink: 0,
    paddingBottom: 12,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.background,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.controlBorder,
  },

  backText: {
    fontSize: 30,
    color: theme.accent,
    marginTop: -4,
  },

  headerTitle: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 2,
    color: theme.accent,
  },

  headerSpace: {
    width: 42,
  },

  content: {
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 155,
  },

  emoji: {
    fontSize: 34,
    marginBottom: 15,
  },

  title: {
    fontSize: 39,
    lineHeight: 43,
    fontWeight: "900",
    color: theme.text,
    marginBottom: 14,
  },

  greenText: {
    color: theme.accent,
  },

  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    color: theme.muted,
    marginBottom: 22,
  },

  taskCard: {
    backgroundColor: theme.surface,
    borderRadius: 20,
    padding: 19,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: theme.controlBorder,
  },

  taskLabel: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
    color: theme.muted,
    marginBottom: 7,
  },

  taskTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.text,
  },

  xpInfoCard: {
    backgroundColor: theme.surfaceStrong,
    borderRadius: 18,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
    borderWidth: 1,
    borderColor: theme.controlBorder,
  },

  xpInfoIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: theme.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  xpInfoEmoji: {
    fontSize: 21,
  },

  xpInfoContent: {
    flex: 1,
  },

  xpInfoTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: theme.text,
    marginBottom: 3,
  },

  xpInfoText: {
    fontSize: 12,
    lineHeight: 17,
    color: theme.muted,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: theme.text,
    marginBottom: 12,
  },

  options: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
  },

  optionCard: {
    width: "48%",
    backgroundColor: theme.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: theme.controlBorder,
    marginBottom: 2,
  },

  optionSelected: {
    borderColor: theme.controlBorder,
    backgroundColor: theme.surfaceStrong,
  },

  optionPressed: {
    opacity: 0.7,
  },

  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: theme.surfaceStrong,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },

  optionEmoji: {
    fontSize: 24,
  },

  optionTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: theme.text,
    marginBottom: 5,
  },

  optionDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: theme.muted,
    minHeight: 35,
  },

  reward: {
    fontSize: 12,
    fontWeight: "900",
    color: theme.accent,
    marginTop: 10,
  },

  selectedProof: {
    marginTop: 15,
    padding: 12,
    borderRadius: 14,
    backgroundColor: theme.surfaceStrong,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.controlBorder,
  },

  selectedCheck: {
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: theme.accent,
    color: theme.accentInk,
    textAlign: "center",
    lineHeight: 23,
    fontWeight: "900",
    marginRight: 9,
  },

  selectedText: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.text,
    flex: 1,
  },
  preview: { width: "100%", height: 180, borderRadius: 12, marginTop: 12, backgroundColor: theme.surface },
  replaceText: { color: theme.accent, fontSize: 12, fontWeight: "800", marginTop: 10 },
  pickerStatus: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14 },
  pickerStatusText: { color: theme.muted, fontSize: 13, fontWeight: "700" },
  errorText: { color: theme.muted, fontSize: 12, lineHeight: 18, marginTop: 12 },
  reviewCard: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.controlBorder },
  reviewEyebrow: { color: theme.accent, fontSize: 9, fontWeight: "900", letterSpacing: 1.2 },
  reviewTitle: { color: theme.text, fontSize: 18, fontWeight: "900", marginTop: 7 },
  reviewText: { color: theme.muted, fontSize: 12, lineHeight: 18, marginTop: 6 },
  reviewInput: { minHeight: 84, borderRadius: 14, borderWidth: 1, borderColor: theme.controlBorder, backgroundColor: theme.background, color: theme.text, padding: 13, marginTop: 12, marginBottom: 11, textAlignVertical: "top", fontSize: 13, lineHeight: 19 },
  attestation: { flexDirection: "row", alignItems: "center", minHeight: 44, paddingVertical: 9 },
  attestationChecked: { opacity: 1 },
  checkBox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1, borderColor: theme.controlBorder, alignItems: "center", justifyContent: "center", marginRight: 10 },
  checkBoxChecked: { backgroundColor: theme.accent, borderColor: theme.controlBorder },
  checkBoxText: { color: theme.accentInk, fontWeight: "900" },
  attestationText: { color: theme.muted, fontSize: 12, lineHeight: 18, flex: 1 },
  reviewList: { marginTop: 12, borderTopWidth: 1, borderTopColor: "#1E3A31", paddingTop: 9 },
  reviewRow: { flexDirection: "row", paddingVertical: 6 },
  reviewMark: { color: theme.muted, width: 24, fontWeight: "900" },
  reviewMarkPassed: { color: theme.accent },
  reviewBody: { flex: 1 },
  reviewCheckTitle: { color: theme.muted, fontSize: 12, fontWeight: "800" },
  reviewCheckPassed: { color: theme.accent },
  reviewCheckDetail: { color: theme.muted, fontSize: 10, lineHeight: 15, marginTop: 2 },
  localNote: { color: theme.muted, fontSize: 9, lineHeight: 14, marginTop: 11 },

  bottomSpace: {
    height: 30,
  },

  submitButton: {
    minHeight: 58,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 30,
    backgroundColor: theme.background,
    borderWidth: 2,
    borderColor: theme.controlBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  submitButtonDisabled: {
    backgroundColor: theme.surfaceStrong,
    borderColor: theme.controlBorder,
  },

  submitText: {
    fontSize: 17,
    fontWeight: "900",
    color: theme.accent,
  },

  arrow: {
    fontSize: 22,
    color: theme.accent,
    marginLeft: 10,
  },

  buttonPressed: {
    opacity: 0.7,
  },

  skipButton: {
    alignItems: "center",
    marginTop: 16,
    paddingVertical: 8,
  },

  skipText: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.muted,
  },

  requiredText: {
    color: theme.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 8,
    paddingHorizontal: 12,
  },
  footer: {
    marginHorizontal: 18,
    flexShrink: 0,
    padding: 10,
    borderRadius: 28,
    backgroundColor: theme.background,
  },

  successContainer: {
    flex: 1,
    backgroundColor: theme.background,
  },

  successContent: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 110,
    paddingBottom: 50,
  },

  successCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: theme.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 25,
  },

  successCheck: {
    fontSize: 48,
    color: theme.accentInk,
    fontWeight: "900",
  },

  successTitle: {
    fontSize: 36,
    fontWeight: "900",
    color: theme.text,
    marginBottom: 8,
  },

  successSubtitle: {
    fontSize: 16,
    color: theme.muted,
    marginBottom: 30,
    textAlign: "center",
  },

  xpCard: {
    width: "100%",
    backgroundColor: theme.surfaceStrong,
    borderRadius: 22,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.controlBorder,
  },

  xpEmoji: {
    fontSize: 35,
    marginRight: 15,
  },

  xpContent: {
    flex: 1,
  },

  xpAmount: {
    fontSize: 22,
    fontWeight: "900",
    color: theme.accent,
  },

  xpText: {
    fontSize: 12,
    color: theme.muted,
    marginTop: 3,
  },

  coinCard: {
    width: "100%",
    backgroundColor: theme.surface,
    borderRadius: 22,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.controlBorder,
  },

  coinEmoji: {
    fontSize: 35,
    marginRight: 15,
  },

  coinContent: {
    flex: 1,
  },

  coinAmount: {
    fontSize: 19,
    fontWeight: "900",
    color: theme.text,
  },

  coinText: {
    fontSize: 12,
    color: theme.muted,
    marginTop: 3,
  },

  verifiedCard: {
    width: "100%",
    backgroundColor: theme.surface,
    borderRadius: 18,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
    borderWidth: 1,
    borderColor: theme.controlBorder,
  },

  verifiedIcon: {
    fontSize: 28,
    marginRight: 13,
  },

  verifiedContent: {
    flex: 1,
  },

  verifiedTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: theme.accent,
  },

  verifiedText: {
    fontSize: 12,
    color: theme.muted,
    marginTop: 3,
  },
  feedbackCard: { width: "100%", backgroundColor: theme.surface, borderRadius: 20, padding: 17, borderWidth: 1, borderColor: theme.controlBorder, marginBottom: 18 },
  feedbackEyebrow: { color: theme.accent, fontSize: 9, fontWeight: "900", letterSpacing: 1.1 },
  feedbackTitle: { color: theme.text, fontSize: 18, fontWeight: "900", marginTop: 7, marginBottom: 11 },
  feedbackQuestion: { color: theme.muted, fontSize: 12, fontWeight: "800", marginTop: 13, marginBottom: 8 },
  feedbackRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  feedbackChip: { minHeight: 44, borderRadius: 19, borderWidth: 1, borderColor: theme.controlBorder, paddingHorizontal: 12, paddingVertical: 9, alignItems: "center", justifyContent: "center" },
  feedbackChipActive: { backgroundColor: theme.accent, borderColor: theme.controlBorder },
  feedbackChipText: { color: theme.muted, fontSize: 11, fontWeight: "800" },
  feedbackChipTextActive: { color: theme.accentInk },
  feedbackSaving: { color: theme.muted, fontSize: 11, marginTop: 10 },

  continueButton: {
    width: "100%",
    height: 58,
    borderRadius: 30,
    backgroundColor: theme.background,
    borderWidth: 2,
    borderColor: theme.controlBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  continueButtonText: {
    color: theme.accent,
    fontSize: 17,
    fontWeight: "900",
  },

  todayButton: {
    marginTop: 16,
    alignItems: "center",
    paddingVertical: 8,
  },

  todayButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.muted,
  },
});
}
