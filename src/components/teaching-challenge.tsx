import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { CycleQuestion } from "../services/cycleQuiz";
import { teachingFeedback, type TeachingAttempt } from "../services/guidedTeaching";
import { useRiseAppearance } from "../services/appearance";
import { formatCanadianCopy } from "../services/canadianEnglish";
import { RiseButton } from "./rise-ui";

export function TeachingChallenge({ question, hints, onPassed, value, onChange }: { question: CycleQuestion; hints: string[]; onPassed?: () => void; value: TeachingAttempt; onChange: (fields: Partial<TeachingAttempt>) => void }) {
  const { theme } = useRiseAppearance();
  const feedback = value.checked ? teachingFeedback(question, value.selected) : null;
  const save = onChange;
  return <View style={{ gap: 12 }}>
    <Text accessibilityRole="header" style={[styles.question, { color: theme.text }]}>{formatCanadianCopy(question.question)}</Text>
    <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
      {question.options.map((option, index) => <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: value.selected === index, disabled: value.checked }} disabled={value.checked} onPress={() => save({ selected: index })} style={[styles.option, { borderColor: value.selected === index ? theme.accent : theme.controlBorder, backgroundColor: value.selected === index ? theme.surfaceStrong : theme.surface }]}>
        <Text style={[styles.body, { color: theme.text }]}>{value.selected === index ? "● " : "○ "}{formatCanadianCopy(option)}</Text>
      </Pressable>)}
    </View>
    {feedback ? <View accessibilityLiveRegion="polite" style={[styles.feedback, { borderColor: theme.accent }]}><Text style={[styles.question, { color: theme.text }]}>{feedback.title}</Text><Text style={[styles.body, { color: theme.text }]}>{formatCanadianCopy(feedback.detail)}</Text><Text style={[styles.body, { color: theme.muted }]}>{feedback.next}</Text></View> : null}
    {feedback?.passed ? onPassed ? <RiseButton label="Try it yourself" onPress={onPassed} /> : <Text style={[styles.body, { color: theme.accent }]}>Earlier idea revisited. Use it in today’s attempt.</Text> : <RiseButton label={feedback ? "Try again" : "Check my prediction"} disabled={!feedback && value.selected < 0} onPress={() => save(feedback ? { selected: -1, checked: false } : { checked: true, attempts: Math.min(1000, value.attempts + 1) })} />}
    {!value.checked && value.hint < hints.length ? <RiseButton variant="secondary" label={value.hint ? "Show the explanation" : "Give me a hint"} onPress={() => save({ hint: Math.min(2, value.hint + 1) })} /> : null}
    {value.hint > 0 ? <Text style={[styles.body, { color: theme.muted }]}>{formatCanadianCopy(hints[value.hint - 1] || question.explanation)}</Text> : null}
  </View>;
}
const styles = StyleSheet.create({ question: { fontSize: 16, lineHeight: 23, fontWeight: "600" }, body: { fontSize: 14, lineHeight: 22 }, option: { minHeight: 48, padding: 12, borderRadius: 8, borderWidth: 1, justifyContent: "center" }, feedback: { borderLeftWidth: 3, paddingLeft: 12, gap: 6 } });
