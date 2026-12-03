import { formatCanadianCopy } from "../services/canadianEnglish";
import { PracticeArt } from "../components/practice-visuals";
import { MotionEntrance } from "../components/motion";
import { formDrafts } from "../services/formDrafts";
import { useFormDraft } from "../services/useFormDraft";
import { DraftStatus } from "../components/draft-status";
import { createQuizAttemptId, quizDraftKey, readQuizDraft } from "../services/quizDraft";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { submitDailyMissionQuiz } from "../services/missionCompletion";
import { LoadFailure, LoadPending } from "../components/load-failure";
import type { PersonalizedMission } from "../services/missionPlanner";
import { CycleQuestion, getCycleQuestions, getQuizRank, QuizLearningContext } from "../services/cycleQuiz";
import { addSkillXP, addXP, getNextRecommendation } from "../services/progressEngine";
import { progressRepository } from "../services/progressRepository";
import { createSevenDayPlan, loadProfile, updateProfile } from "../services/personalization";
import { missionRepository } from "../services/missionRepository";
import { recordProgressEvent } from "../services/auth";
import { missionLessonQuiz, missionQuizParams } from "../services/missionLesson";
import { useRiseAppearance } from "../services/appearance";

type QuizResult = {
  score: number;
  percentage: number;
  earnedXP: number;
  skillId: string;
  goal: string;
  passed: boolean;
  badge?: string;
  answers: number[];
};

type Recommendation = {
  title: string;
  description: string;
  skillId: string | null;
  why?: string;
  difficulty?: "Easy" | "Medium" | "Hard" | "Insane";
  type?: "learning" | "quiz" | "mission" | "project" | "review";
};

const PRACTICE_REWARD = 25;

const routeString = (value: string | string[] | undefined, fallback = "") =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;

const parseSteps = (value: string | string[] | undefined): string[] => {
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((step): step is string => typeof step === "string").slice(0, 6)
      : [];
  } catch {
    return [];
  }
};

const displayName = (value: string) => value.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function QuizScreen() {
  const { theme } = useRiseAppearance();
  const params = useLocalSearchParams();
  const cycleGate = params.cycleGate === "1";
  const cycleId = routeString(params.cycleId, "current-cycle");
  const skillId = routeString(params.skillId, "foundations");
  const primaryGoal = routeString(params.goal, "personal");
  const selectedGoals = routeString(params.goals, JSON.stringify([primaryGoal]));

  const learningContext = useMemo<QuizLearningContext>(() => ({
    focusSkill: routeString(params.focusSkill, displayName(skillId)),
    missionTitle: routeString(params.missionTitle, routeString(params.task)),
    missionSteps: parseSteps(params.missionSteps),
    successCriteria: routeString(params.successCriteria),
    reflectionPrompt: routeString(params.reflectionPrompt),
  }), [params.focusSkill, params.missionSteps, params.missionTitle, params.reflectionPrompt, params.successCriteria, params.task, skillId]);

  const dailyMissionId = routeString(params.dailyMissionId);
  const [dailyMission, setDailyMission] = useState<PersonalizedMission | null>(null);
  const [dailyError, setDailyError] = useState(false);
  useEffect(() => {
    if (!dailyMissionId) return;
    let active = true;
    void loadProfile().then(profile => {
      const mission = createSevenDayPlan(profile).find(m => m.id === dailyMissionId && m.dailyFlowVersion === 1);
      if (!mission) throw new Error("Mission changed");
      if (active) setDailyMission(mission);
    }).catch(() => { if (active) setDailyError(true); });
    return () => { active = false; };
  }, [dailyMissionId]);
  const questions = useMemo<CycleQuestion[]>(
    () => dailyMission ? (() => { const p = missionQuizParams(dailyMission); return missionLessonQuiz(p.goal, p.focusSkill, p.lessonSeed, p.lessonTopic, dailyMission.day); })() : !cycleGate && (params.lessonVersion === "1" || params.lessonVersion === "2" || params.lessonVersion === "3")
      ? missionLessonQuiz(primaryGoal, learningContext.focusSkill || skillId, routeString(params.lessonSeed, `${primaryGoal}:${skillId}`), routeString(params.lessonTopic) || undefined, params.lessonVersion === "3" ? Number(routeString(params.lessonDay)) : undefined)
      : getCycleQuestions(primaryGoal, `${primaryGoal} ${selectedGoals}`, learningContext),
    [dailyMission, learningContext, primaryGoal, selectedGoals, cycleGate, params.lessonVersion, params.lessonSeed, params.lessonTopic, params.lessonDay, skillId],
  );

  const submitting = useRef(false);
  const attemptId = useRef(0);
  const draft = useFormDraft(quizDraftKey(dailyMissionId || `${cycleId}:${primaryGoal}:${skillId}`, questions), { index: 0, selected: -1, answers: "[]" }, dailyMissionId ? { pathname: "/quiz", params: { dailyMissionId } } : undefined);
  let draftInvalid = false;
  let restored = { index: 0, selected: null as number | null, answers: [] as number[], score: 0 };
  try { restored = readQuizDraft(draft.value, questions); } catch { draftInvalid = true; }
  const { index: currentQuestion, selected: selectedAnswer, answers, score } = restored;
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);

  const questionItem = questions[currentQuestion];
  const requiredCorrect = Math.ceil(questions.length * 0.8);

  const handleAnswer = (index: number) => {
    if (selectedAnswer !== null || saving) return;
    const next = [...answers]; next[currentQuestion] = index;
    void draft.update({ selected: index, answers: JSON.stringify(next) }).catch(() => undefined);
  };

  const finishQuiz = async () => {
    if (submitting.current || selectedAnswer === null) return;
    submitting.current = true;
    const submissionTime = createQuizAttemptId();
    if (!attemptId.current) attemptId.current = submissionTime;
    setSaving(true);

    const finalAnswers = [...answers];
    finalAnswers[currentQuestion] = selectedAnswer;
    const finalScore = score + (selectedAnswer === questionItem.answer ? 1 : 0);
    const percentage = Math.round((finalScore / questions.length) * 100);
    const passed = (!cycleGate && !dailyMissionId) || percentage >= 80;
    const earnedXP = cycleGate ? (passed ? 100 : 0) : dailyMissionId && !passed ? 0 : Math.round(PRACTICE_REWARD * (percentage / 100));
    const earnedCoins = earnedXP > 0 ? Math.max(5, Math.round(earnedXP / 5)) : 0;
    const masteryRank = getQuizRank(percentage);

    try {
      await draft.flush();
      const dailyResult = dailyMissionId ? await submitDailyMissionQuiz(dailyMissionId, finalAnswers) : null;
      if (cycleGate) {
        const profile = await loadProfile();
        const plan = createSevenDayPlan(profile);
        const records = await missionRepository.list();
        const complete = plan.length > 0
          && cycleId === plan[plan.length - 1].id
          && plan.every((mission) => records.some((record) => record.missionId === mission.id && record.status === "completed"));
        if (!complete) {
          Alert.alert("Finish your cycle first", "Complete each mission and its proof review before taking the final rank trial.");
          return;
        }
      }

      let alreadyRewarded = false;
      const progress = await progressRepository.update(current => {
        let progress = current;
        const source = cycleGate ? `cycle-quiz:${cycleId}` : dailyMissionId ? `daily-quiz:${dailyMissionId}` : `practice-quiz:${primaryGoal}:${skillId}`;
        alreadyRewarded = progress.events.some((event) => event.type === "quiz" && event.metadata?.source === source && event.amount > 0);

        if (!alreadyRewarded && ((!cycleGate && !dailyMissionId) || passed)) {
          progress = addXP(progress, earnedXP, "quiz", cycleGate ? `Rank trial passed — ${percentage}%` : `Mastery check — ${percentage}%`, cycleGate ? 50 : earnedCoins, {
            skillId,
            goal: primaryGoal,
            score: percentage,
            difficulty: "Rank Trial",
            source,
            passed,
            rank: masteryRank.name,
        });
        progress = addSkillXP(progress, skillId, earnedXP, primaryGoal);
      } else {
        progress = addXP(progress, 0, "quiz", `Mastery review — ${percentage}%`, 0, {
          skillId,
          goal: primaryGoal,
          score: percentage,
          difficulty: "Rank Trial",
          source,
          passed,
          rank: masteryRank.name,
        });
      }

      return progress;
      });

      const earnedBadge = cycleGate && passed ? `${displayName(skillId)} ${masteryRank.name}` : undefined;
      const badge = alreadyRewarded ? undefined : earnedBadge;
      const nextRecommendation = getNextRecommendation(progress, primaryGoal) as Recommendation;

      if (earnedBadge) {
        const profile = await loadProfile();
        await updateProfile({ cycleBadges: Array.from(new Set([...(profile.cycleBadges || []), earnedBadge])) });
      }
      await recordProgressEvent({
        clientEventId: `quiz:${attemptId.current}`,
        eventType: "quiz_completed",
        skillSlug: skillId.trim().toLowerCase().replace(/\s+/g, "-"),
        value: percentage,
        metadata: { goal: primaryGoal, passed, cycleGate, difficulty: "Rank Trial", rank: masteryRank.name },
      }).catch(() => undefined);

      setQuizResult({
        score: finalScore,
        percentage,
        earnedXP: (alreadyRewarded ? 0 : earnedXP) + (dailyResult?.xp || 0),
        skillId,
        goal: primaryGoal,
        passed,
        badge,
        answers: finalAnswers,
      });
      setRecommendation(nextRecommendation);
      if (dailyMissionId && dailyResult?.passed) await formDrafts.remove(`proof:${dailyMissionId}`).catch(() => undefined);
      await draft.clear().catch(() => undefined);
      setFinished(true);
    } catch {
      Alert.alert("Couldn’t save your trial", "Your answers are still here. Please try saving again.");
      console.warn("Quiz progress save failed");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  const nextQuestion = () => {
    if (selectedAnswer === null || saving) return;
    if (currentQuestion === questions.length - 1) {
      void finishQuiz();
      return;
    }
    void draft.update({ index: currentQuestion + 1, selected: -1 }).catch(() => undefined);
  };

  const resetTrial = () => {
    attemptId.current = createQuizAttemptId();
    void draft.update({ index: 0, selected: -1, answers: "[]" }).catch(() => undefined);
    setFinished(false);
    setQuizResult(null);
  };

  if (dailyMissionId && dailyError) return <LoadFailure title="Open your current quiz from Today" />;
  if (dailyMissionId && !dailyMission) return <LoadPending />;

  if (draft.loadError || draftInvalid) return <LoadFailure title="Your saved quiz could not be opened" onRetry={draft.retry} />;
  if (!draft.ready) return <LoadPending />;

  if (finished && quizResult) {
    const rank = getQuizRank(quizResult.percentage);
    const missed = questions.map((item, index) => ({ item, answer: quizResult.answers[index] })).filter(({ item, answer }) => answer !== item.answer);

    return (
      <ScrollView style={[styles.page, { backgroundColor: theme.background }]} contentContainerStyle={styles.resultContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.eyebrow, { color: theme.accent }]}>{quizResult.passed ? "QUIZ COMPLETE" : "REVIEW YOUR ANSWERS"}</Text>
        <Text style={[styles.resultTitle, { color: theme.text }]}>{quizResult.passed ? cycleGate ? rank.name : "Quiz complete" : "Learn from this attempt"}</Text>
        <Text style={[styles.resultSubtitle, { color: theme.muted }]}>{quizResult.score} of {questions.length} correct · {quizResult.percentage}%</Text>

        {cycleGate ? <>
        <View style={[styles.rankCard, { backgroundColor: theme.surface, borderColor: quizResult.passed ? theme.accent : theme.border }]}>
          <View style={[styles.rankMark, { borderColor: theme.accent }]}><Text style={[styles.rankMarkText, { color: theme.accent }]}>{rank.name.slice(0, 1)}</Text></View>
          <View style={styles.rankBody}>
            <Text style={[styles.rankLabel, { color: theme.accent }]}>{quizResult.passed ? "QUIZ COMPLETE" : "REVIEW AND RETRY"}</Text>
            <Text style={[styles.rankName, { color: theme.text }]}>{rank.name} rank</Text>
            <Text style={[styles.rankHelp, { color: theme.muted }]}>{rank.nextName ? `${Math.max(0, (rank.nextMinimum || 100) - quizResult.percentage)} points to ${rank.nextName}` : "Every answer correct"}</Text>
          </View>
        </View>

        <View style={[styles.rankTrack, { backgroundColor: theme.surfaceStrong }]}><View style={[styles.rankFill, { backgroundColor: theme.accent, width: `${quizResult.percentage}%` as `${number}%` }]} /></View>
        </> : null}
        <MotionEntrance>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14 }}>
            {quizResult.passed ? <PracticeArt kind="trophy" size={84} /> : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.rewardText, { color: theme.text, marginTop: 0 }]}>{quizResult.passed ? quizResult.earnedXP > 0 ? `+${quizResult.earnedXP} XP earned` : "Result saved · reward already claimed" : (cycleGate || dailyMissionId) ? `${requiredCorrect} correct answers are needed to finish this quiz` : "Your result is saved. Review the explanations below."}</Text>
              {quizResult.passed ? <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 20, marginTop: 6 }}>Keep what you learned for your next attempt.</Text> : null}
            </View>
          </View>
        </MotionEntrance>

        {quizResult.badge ? <View style={[styles.badgeCard, { backgroundColor: theme.surfaceStrong }]}><Text style={[styles.eyebrow, { color: theme.accent }]}>NEW RISE BADGE</Text><Text style={[styles.badgeTitle, { color: theme.text }]}>{quizResult.badge}</Text></View> : null}

        <Text style={[styles.sectionTitle, { color: theme.text }]}>{missed.length ? "Review your answers" : "Clean run"}</Text>
        <Text style={[styles.sectionHelp, { color: theme.muted }]}>{missed.length ? "Review the exact idea behind every missed answer." : "You explained and applied every idea in this trial."}</Text>
        {missed.map(({ item, answer }, index) => (
          <View key={item.question} style={[styles.reviewCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.reviewNumber, { color: theme.accent }]}>REVIEW {index + 1}</Text>
            <Text style={[styles.reviewQuestion, { color: theme.text }]}>{formatCanadianCopy(item.question)}</Text>
            <Text style={[styles.reviewAnswer, { color: theme.muted }]}>Your answer: {formatCanadianCopy(typeof answer === "number" ? item.options[answer] : "No answer")}</Text>
            <Text style={[styles.reviewCorrect, { color: theme.text }]}>Best answer: {formatCanadianCopy(item.options[item.answer])}</Text>
            <Text style={[styles.reviewWhy, { color: theme.muted }]}>{formatCanadianCopy(item.explanation)}</Text>
          </View>
        ))}

        {cycleGate ? <>
        <View style={[styles.nextCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.eyebrow, { color: theme.accent }]}>NEXT TRAINING MOVE</Text>
          <Text style={[styles.nextTitle, { color: theme.text }]}>{formatCanadianCopy(recommendation?.title ?? "Apply what you learned")}</Text>
          <Text style={[styles.nextText, { color: theme.muted }]}>{formatCanadianCopy(recommendation?.description ?? "Use the review above in one focused attempt.")}</Text>
        </View>

        </> : null}

        <Pressable accessibilityRole="button" style={({ pressed }) => [styles.primaryButton, { backgroundColor: theme.accent }, pressed && styles.pressed]} onPress={async () => {
          if ((cycleGate || dailyMissionId) && !quizResult.passed) return resetTrial();
          if (cycleGate) {
            const profile = await loadProfile();
            const goals = profile.selectedGoals.length ? profile.selectedGoals : [primaryGoal, "personal"];
            router.replace({ pathname: "/focus", params: { goal: goals[0], secondaryGoal: goals[1] || "personal", goals: JSON.stringify(goals), customGoal: profile.customGoal } } as any);
            return;
          }
          router.replace("/(tabs)/today" as never);
        }}><Text style={[styles.primaryButtonText, { color: theme.accentInk }]}>{(cycleGate || dailyMissionId) && !quizResult.passed ? "Review and retry" : cycleGate ? "Choose my next skills" : "Back to today’s mission"}</Text></Pressable>

        {!cycleGate && missed.length ? <Pressable accessibilityRole="button" style={({ pressed }) => [styles.secondaryButton, { borderColor: theme.border }, pressed && styles.pressed]} onPress={resetTrial}><Text style={[styles.secondaryButtonText, { color: theme.text }]}>Retry quiz</Text></Pressable> : null}
        <Pressable accessibilityRole="button" style={({ pressed }) => [styles.textButton, pressed && styles.pressed]} onPress={() => router.push({ pathname: "/progress-screen", params: { goal: primaryGoal, goals: selectedGoals } } as any)}><Text style={[styles.textButtonText, { color: theme.accent }]}>View my progress</Text></Pressable>
      </ScrollView>
    );
  }

  const isCorrect = selectedAnswer === questionItem.answer;
  const liveScore = score + (selectedAnswer !== null && isCorrect ? 1 : 0);
  const progress = ((currentQuestion + (selectedAnswer !== null ? 1 : 0)) / questions.length) * 100;

  return (
    <ScrollView style={[styles.page, { backgroundColor: theme.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <DraftStatus status={draft.status} saved={draft.hadSaved} retry={draft.retry} />
      <Text style={[styles.eyebrow, { color: theme.accent }]}>{cycleGate ? "CYCLE QUIZ" : dailyMissionId ? "DAILY QUIZ · REQUIRED" : "MISSION QUIZ"}</Text>
      <Text style={[styles.title, { color: theme.text }]}>Check what you learned.</Text>
      <Text style={[styles.subtitle, { color: theme.muted }]}>{questions.length} questions · answers explained</Text>

      <View style={styles.statusRow}>
        <View style={[styles.skillPill, { backgroundColor: theme.surfaceStrong }]}><Text style={[styles.skillPillText, { color: theme.text }]} numberOfLines={1}>{displayName(learningContext.focusSkill || skillId)}</Text></View>
        <Text style={[styles.scoreNow, { color: theme.muted }]}>{liveScore} correct</Text>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: theme.surfaceStrong }]}><View style={[styles.progressFill, { backgroundColor: theme.accent, width: `${progress}%` as `${number}%` }]} /></View>
      <View style={styles.progressLabels}><Text style={[styles.progressText, { color: theme.muted }]}>QUESTION {currentQuestion + 1} OF {questions.length}</Text><Text style={[styles.progressText, { color: theme.muted }]}>{cycleGate ? `${requiredCorrect}/${questions.length} TO CLEAR` : "LEARN · APPLY · PROVE"}</Text></View>

      <View style={[styles.questionCard, { backgroundColor: theme.surface, borderColor: selectedAnswer === null ? theme.border : isCorrect ? theme.accent : theme.border }]}>
        <Text style={[styles.focusLabel, { color: theme.accent }]}>{questionItem.focus.toUpperCase()}</Text>
        <Text style={[styles.question, { color: theme.text }]}>{formatCanadianCopy(questionItem.question)}</Text>
        <View style={styles.options}>
          {questionItem.options.map((option, index) => {
            const selected = selectedAnswer === index;
            const correct = index === questionItem.answer;
            const revealed = selectedAnswer !== null;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled: revealed || saving }}
                key={`${index}-${option}`}
                onPress={() => handleAnswer(index)}
                disabled={revealed || saving}
                style={({ pressed }) => [
                  styles.option,
                  { backgroundColor: theme.background, borderColor: theme.border },
                  revealed && correct && { backgroundColor: theme.surfaceStrong, borderColor: theme.accent },
                  revealed && selected && !correct && styles.wrongOption,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.optionKey, { borderColor: revealed && correct ? theme.accent : theme.border }]}><Text style={[styles.optionKeyText, { color: revealed && correct ? theme.accent : theme.muted }]}>{String.fromCharCode(65 + index)}</Text></View>
                <Text style={[styles.optionText, { color: revealed && correct ? theme.text : theme.muted }, selected && { color: theme.text }]}>{formatCanadianCopy(option)}</Text>
              </Pressable>
            );
          })}
        </View>

        {selectedAnswer !== null ? (
          <View accessibilityRole="alert" style={[styles.coachNote, { backgroundColor: theme.surfaceStrong, borderColor: isCorrect ? theme.accent : theme.border }]}>
            <Text style={[styles.coachLabel, { color: isCorrect ? theme.accent : theme.text }]}>{isCorrect ? "MASTERED" : "TRAINING NOTE"}</Text>
            {!isCorrect ? <Text style={[styles.correctLine, { color: theme.text }]}>Best answer: {formatCanadianCopy(questionItem.options[questionItem.answer])}</Text> : null}
            <Text style={[styles.coachText, { color: theme.muted }]}>{formatCanadianCopy(questionItem.explanation)}</Text>
          </View>
        ) : null}
      </View>

      {selectedAnswer !== null ? <Pressable accessibilityRole="button" accessibilityState={{ disabled: saving }} disabled={saving} style={({ pressed }) => [styles.primaryButton, { backgroundColor: theme.accent }, pressed && styles.pressed, saving && styles.disabled]} onPress={nextQuestion}><Text style={[styles.primaryButtonText, { color: theme.accentInk }]}>{saving ? "Saving…" : currentQuestion === questions.length - 1 ? "See results" : "Next question"}</Text></Pressable> : <Text style={[styles.chooseHint, { color: theme.muted }]}>Choose the strongest answer to continue.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { padding: 22, paddingTop: 58, paddingBottom: 80 },
  resultContent: { padding: 22, paddingTop: 58, paddingBottom: 80 },
  eyebrow: { fontSize: 10, fontWeight: "900", letterSpacing: 1.5 },
  title: { fontSize: 35, lineHeight: 41, fontWeight: "900", letterSpacing: -1, marginTop: 8 },
  subtitle: { fontSize: 15, lineHeight: 22, marginTop: 9, marginBottom: 24 },
  statusRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  skillPill: { flexShrink: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  skillPillText: { fontSize: 11, fontWeight: "900", letterSpacing: .4 },
  scoreNow: { fontSize: 11, fontWeight: "800" },
  progressTrack: { height: 5, borderRadius: 999, overflow: "hidden", marginTop: 14 },
  progressFill: { height: "100%", borderRadius: 999 },
  progressLabels: { flexDirection: "row", justifyContent: "space-between", marginTop: 8, marginBottom: 20 },
  progressText: { fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  questionCard: { borderRadius: 22, borderWidth: 1, padding: 19 },
  focusLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 1.4, marginBottom: 10 },
  question: { fontSize: 22, lineHeight: 29, fontWeight: "800", letterSpacing: -.25 },
  options: { marginTop: 20, gap: 9 },
  option: { minHeight: 58, borderRadius: 14, borderWidth: 1, padding: 12, flexDirection: "row", alignItems: "center", gap: 11 },
  wrongOption: { backgroundColor: "rgba(196, 72, 72, .10)", borderColor: "#B95B5B" },
  optionKey: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  optionKeyText: { fontSize: 11, fontWeight: "900" },
  optionText: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: "600" },
  coachNote: { borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 15 },
  coachLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 1.2 },
  correctLine: { fontSize: 13, lineHeight: 19, fontWeight: "800", marginTop: 8 },
  coachText: { fontSize: 13, lineHeight: 20, marginTop: 6 },
  primaryButton: { minHeight: 55, borderRadius: 15, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, marginTop: 18 },
  primaryButtonText: { fontSize: 14, fontWeight: "900" },
  secondaryButton: { minHeight: 52, borderRadius: 15, borderWidth: 1, alignItems: "center", justifyContent: "center", marginTop: 10 },
  secondaryButtonText: { fontSize: 13, fontWeight: "800" },
  textButton: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 4 },
  textButtonText: { fontSize: 13, fontWeight: "800" },
  chooseHint: { textAlign: "center", fontSize: 12, marginTop: 16 },
  resultTitle: { fontSize: 28, lineHeight: 34, fontWeight: "900", letterSpacing: -1.2, marginTop: 7 },
  resultSubtitle: { fontSize: 14, marginTop: 5, marginBottom: 20 },
  rankCard: { borderRadius: 22, borderWidth: 1, padding: 18, flexDirection: "row", alignItems: "center", gap: 15 },
  rankMark: { width: 62, height: 62, borderRadius: 18, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  rankMarkText: { fontSize: 28, fontWeight: "900" },
  rankBody: { flex: 1 },
  rankLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 1.2 },
  rankName: { fontSize: 21, fontWeight: "900", marginTop: 4 },
  rankHelp: { fontSize: 11, marginTop: 4 },
  rankTrack: { height: 6, borderRadius: 999, overflow: "hidden", marginTop: 15 },
  rankFill: { height: "100%", borderRadius: 999 },
  rewardText: { fontSize: 13, fontWeight: "800", marginTop: 11 },
  badgeCard: { borderRadius: 16, padding: 15, marginTop: 18 },
  badgeTitle: { fontSize: 17, fontWeight: "900", marginTop: 6 },
  sectionTitle: { fontSize: 22, fontWeight: "900", letterSpacing: -.4, marginTop: 27 },
  sectionHelp: { fontSize: 13, lineHeight: 19, marginTop: 5, marginBottom: 11 },
  reviewCard: { borderRadius: 16, borderWidth: 1, padding: 15, marginBottom: 10 },
  reviewNumber: { fontSize: 9, fontWeight: "900", letterSpacing: 1.2 },
  reviewQuestion: { fontSize: 15, lineHeight: 21, fontWeight: "800", marginTop: 7 },
  reviewAnswer: { fontSize: 12, lineHeight: 18, marginTop: 9, textDecorationLine: "line-through" },
  reviewCorrect: { fontSize: 12, lineHeight: 18, fontWeight: "800", marginTop: 5 },
  reviewWhy: { fontSize: 12, lineHeight: 18, marginTop: 7 },
  nextCard: { borderRadius: 18, borderWidth: 1, padding: 17, marginTop: 10 },
  nextTitle: { fontSize: 18, lineHeight: 23, fontWeight: "900", marginTop: 7 },
  nextText: { fontSize: 13, lineHeight: 20, marginTop: 7 },
  pressed: { opacity: .72 },
  disabled: { opacity: .52 },
});
