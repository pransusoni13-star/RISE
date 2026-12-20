import React, { useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { formatCanadianCopy } from "../services/canadianEnglish";
import { useRiseAppearance } from "../services/appearance";
import type { missionPracticeFocus, MissionLesson } from "../services/missionLesson";
import { practiceArtwork, visualLesson } from "../services/practiceEngagement";
import { teachingDefaults, teachingLesson, validTeachingDraft, reviewTeachingPatch } from "../services/guidedTeaching";
import { useFormDraft } from "../services/useFormDraft";
import { quizDraftKey } from "../services/quizDraft";
import type { CycleQuestion } from "../services/cycleQuiz";
import { MotionAccordion } from "./motion";
import { PracticeArt } from "./practice-visuals";
import { RiseButton } from "./rise-ui";
import { DraftStatus } from "./draft-status";
import { TeachingExample } from "./teaching-example";
import { TeachingChallenge } from "./teaching-challenge";
import { RhythmPractice } from "./rhythm-practice";

/** Content-keyed drafts preserve practice without changing required daily quiz identities. */
export function LessonPractice({ lesson, finishLine, practiceFocus, missionId, day, onPractise, review, needsSupport, taskLabel }: { lesson: MissionLesson; finishLine: string; practiceFocus: ReturnType<typeof missionPracticeFocus>; missionId: string; day: number; needsSupport?: boolean; taskLabel?: string; onPractise: () => void; review?: { day: number; id: string; question: CycleQuestion; reflection?: string; photoUri?: string } }) {
  const { theme } = useRiseAppearance();
  const { fontScale } = useWindowDimensions();
  const [guideOpen, setGuideOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const model = teachingLesson(lesson, day, missionId);
  const draft = useFormDraft(quizDraftKey(`teaching:${missionId}:${model.example}`, [model.challenge, ...(review ? [review.question] : [])]), { ...teachingDefaults, hint: needsSupport ? 1 : 0 });
  const valid = validTeachingDraft(draft.value, model.challenge, review?.question.options.length);
  const picture = visualLesson(lesson.title);
  const copy = (text: string) => formatCanadianCopy(text);
  const stage = draft.value.stage;
  return <View style={[styles.lesson, { borderColor: theme.border }]}>
    <Text style={[styles.label, { color: theme.muted }]}>{["1 OF 3 · SEE AN EXAMPLE", "2 OF 3 · MAKE A PREDICTION", "3 OF 3 · YOUR TURN"][valid ? stage : 0]}</Text>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Text accessibilityRole="header" style={[styles.title, { color: theme.text, flex: 1 }]}>{copy(lesson.title)}</Text>{fontScale <= 1.3 ? <PracticeArt kind={picture?.steps?.[0]?.artwork ?? practiceArtwork(lesson.title)} size={72} /> : null}</View>
    {picture?.safety ? <Text style={[styles.safety, { color: theme.text, borderColor: theme.controlBorder }]}>{copy(picture.safety)}</Text> : null}
    {draft.loadError || !valid ? <Text style={[styles.body, { color: theme.text }]}>Your lesson position could not be opened. Your task and saved work are unchanged.</Text> : !draft.ready ? <Text style={[styles.body, { color: theme.muted }]}>Opening your lesson…</Text> : <>
      {stage === 0 ? <>
        <Text style={[styles.label, { color: theme.accent }]}>Worked example</Text>
        <TeachingExample title={lesson.title} day={lesson.sequenceDay ?? day} example={model.example} />
        {lesson.title === "Slow enough to notice" && (lesson.sequenceDay === 1 || lesson.sequenceDay === 7) ? <RhythmPractice /> : null}
        <View style={styles.action}><RiseButton label="Make a prediction" onPress={() => { void draft.update({ stage: 1 }).catch(() => undefined); }} /></View>
      </> : stage === 1 ? <View style={styles.action}><TeachingChallenge value={draft.value} onChange={fields => { void draft.update(fields).catch(() => undefined); }} question={model.challenge} hints={model.hints} onPassed={() => { void draft.update({ stage: 2 }).catch(() => undefined); }} /></View> : <>
        <Text style={[styles.body, { color: theme.text }]}>{copy(practiceFocus.task)}</Text>
        {model.practice ? <Text style={[styles.body, { color: theme.muted }]}>{copy(model.practice)}</Text> : null}
        <Text style={[styles.label, { color: theme.accent, marginTop: 16 }]}>Look for this result</Text>
        <Text style={[styles.body, { color: theme.text }]}>{copy(finishLine)}</Text>
        <Text style={[styles.body, { color: theme.muted }]}>{copy(practiceFocus.prompt)}</Text>
        {review ? <MotionAccordion label={`Quick review · Day ${review.day}`} open={reviewOpen} onToggle={() => setReviewOpen(value => !value)}><Text style={[styles.body, { color: theme.muted }]}>Recall this earlier idea, then use it in today’s work.</Text>{review.photoUri ? <PracticeArt kind="practice" photoUri={review.photoUri} size={120} /> : null}{review.reflection?.trim() ? <Text style={[styles.body, { color: theme.text }]}>Your earlier note: {review.reflection.trim().slice(0, 500)}{review.reflection.trim().length > 500 ? "…" : ""}</Text> : null}<TeachingChallenge value={{ selected: draft.value.reviewSelected, checked: draft.value.reviewChecked, hint: draft.value.reviewHint, attempts: draft.value.reviewAttempts }} onChange={fields => { void draft.update(reviewTeachingPatch(fields)).catch(() => undefined); }} question={review.question} hints={["Try to recall the earlier idea before opening its guide.", review.question.explanation]} /></MotionAccordion> : null}
        <View style={styles.action}><RiseButton label={taskLabel || "Start today’s task"} onPress={onPractise} /></View>
      </>}
      <MotionAccordion label="Guide & example" open={guideOpen} onToggle={() => setGuideOpen(value => !value)}><Text style={[styles.body, { color: theme.text }]}>{copy(lesson.idea)}</Text><Text style={[styles.body, { color: theme.muted }]}>{copy(model.example)}</Text><Text style={[styles.body, { color: theme.text }]}>{copy(lesson.recall)}</Text></MotionAccordion>
    </>}
    <DraftStatus status={draft.status} saved={draft.hadSaved} retry={draft.retry} />
    {draft.loadError || !valid ? <RiseButton variant="secondary" label={draft.loadError ? "Retry opening lesson" : "Reset example practice"} onPress={() => { if (draft.loadError) draft.retry(); else void draft.clear().catch(() => undefined); }} /> : null}
    {stage !== 2 || !draft.ready || !valid ? <RiseButton variant="secondary" label={taskLabel || "Go to my task"} onPress={onPractise} /> : null}

  </View>;
}
const styles = StyleSheet.create({ lesson: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 16, marginBottom: 18, gap: 6 }, title: { fontSize: 19, lineHeight: 26, fontWeight: "600", letterSpacing: -.3 }, body: { fontSize: 14, lineHeight: 22, marginTop: 8 }, label: { fontSize: 12, lineHeight: 18, fontWeight: "600" }, action: { marginTop: 16 }, safety: { borderLeftWidth: 3, paddingLeft: 10, marginTop: 8, fontSize: 14, lineHeight: 22 }, small: { fontSize: 12, lineHeight: 18, marginTop: 8 } });
