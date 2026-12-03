import { formatCanadianCopy } from "../services/canadianEnglish";
import { MotionAccordion } from "./motion";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";
import type { missionPracticeFocus, MissionLesson } from "../services/missionLesson";
import { visualLesson } from "../services/practiceEngagement";
import { LessonPicture } from "./practice-visuals";

/** Mounted with the mission ID as its key so each new lesson starts unrevealed. */
export function LessonPractice({ lesson, finishLine, practiceFocus }: { lesson: MissionLesson; finishLine: string; practiceFocus: ReturnType<typeof missionPracticeFocus> }) {
  const { theme } = useRiseAppearance();
  const [revealed, setRevealed] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const picture = visualLesson(lesson.title);
  return <View style={[styles.lesson, { borderColor: theme.border }]}>
    <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{formatCanadianCopy(lesson.title)}</Text>
    {picture ? <>
      <LessonPicture model={picture} />
      <MotionAccordion label="Read the short guide" open={guideOpen} onToggle={() => setGuideOpen(value => !value)}>
        <Text style={[styles.body, { color: theme.text }]}>{formatCanadianCopy(lesson.idea)}</Text>
      </MotionAccordion>
    </> : <Text style={[styles.body, { color: theme.text }]}>{formatCanadianCopy(lesson.idea)}</Text>}
    <View style={[styles.recall, { borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.accent }]}>{formatCanadianCopy(practiceFocus.title)}</Text>
      <Text style={[styles.body, { color: theme.text }]}>{formatCanadianCopy(practiceFocus.task)}</Text>
      <Text style={[styles.body, { color: theme.muted }]}>{formatCanadianCopy(practiceFocus.prompt)}</Text>
    </View>
    <View style={[styles.recall, { borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.accent }]}>Try from memory</Text>
      <Text style={[styles.body, { color: theme.text }]}>{formatCanadianCopy(lesson.recall)}</Text>
      <MotionAccordion label="Compare with an example" open={revealed} onToggle={() => setRevealed(value => !value)}>
        <Text style={[styles.example, { color: theme.muted }]}>{formatCanadianCopy(lesson.example)}</Text>
        <Text style={[styles.example, { color: theme.text }]}>What would you change in your own attempt?</Text>
      </MotionAccordion>
    </View>
    <View style={[styles.finish, { borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.muted }]}>Today’s finish line</Text>
      <Text style={[styles.body, { color: theme.text }]}>{finishLine}</Text>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  lesson: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 18, marginBottom: 18 },
  title: { fontSize: 19, lineHeight: 26, fontWeight: "600", letterSpacing: -.3 },
  body: { fontSize: 14, lineHeight: 22, marginTop: 8 },
  recall: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 18, paddingTop: 16 },
  label: { fontSize: 12, lineHeight: 18, fontWeight: "600" },
  disclosure: { minHeight: 44, justifyContent: "center", paddingVertical: 10 },
  link: { fontSize: 13, lineHeight: 20, fontWeight: "600" },
  example: { fontSize: 14, lineHeight: 22, marginBottom: 10 },
  finish: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, marginTop: 4 },
});
