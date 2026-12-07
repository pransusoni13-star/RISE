import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";
import { formatCanadianCopy } from "../services/canadianEnglish";
import { RiseButton } from "./rise-ui";

export function TeachingExample({ title, day, example }: { title: string; day: number; example: string }) {
  const { theme } = useRiseAppearance();
  const [covered, setCovered] = useState(false);
  const [count, setCount] = useState(0);
  return <View style={{ gap: 10, marginTop: 8 }}>
    <Text style={[styles.body, { color: theme.text }]}>{covered ? "Explain the idea without looking. Then uncover it and check the gap." : formatCanadianCopy(example)}</Text>
    {title === "Recall before you reread" ? <RiseButton variant="secondary" label={covered ? "Uncover & check" : "Cover & recall"} onPress={() => setCovered(value => !value)} /> : null}
    {title === "Make the result testable" && (day === 2 || day === 5) ? <View style={[styles.demo, { borderColor: theme.border }]}>
      <Text accessibilityLiveRegion="polite" accessibilityLabel={`Demo count: ${count}`} style={{ color: theme.text, fontSize: 28, lineHeight: 36, fontWeight: "600" }}>{count}</Text>
      <RiseButton variant="secondary" label="Add 1" disabled={count >= 10} onPress={() => setCount(value => Math.min(10, value + 1))} />
      <RiseButton variant="secondary" label="Reset demo" onPress={() => setCount(0)} />
      <Text style={[styles.small, { color: theme.muted }]}>Demo only. Resets when you leave; no points are awarded.</Text>
    </View> : null}
    {title === "Change one thing in the frame" ? <View style={{ gap: 10 }}>
      {[true, false].map(distracted => <View key={String(distracted)} accessible accessibilityLabel={distracted ? "Illustration A: a subject and a bright background distraction." : "Illustration B: the same subject without the background distraction."} style={{ gap: 5 }}>
        <Text style={[styles.small, { color: theme.muted }]}>{distracted ? "A · Competing background" : "B · One clear subject"}</Text>
        <View style={styles.frame}><View style={styles.subject} />{distracted ? <View style={styles.distraction} /> : null}</View>
      </View>)}
      <Text style={[styles.small, { color: theme.muted }]}>Composition illustration, not a photograph. Compare where your eye goes first.</Text>
    </View> : null}
  </View>;
}
const styles = StyleSheet.create({ body: { fontSize: 14, lineHeight: 22 }, small: { fontSize: 12, lineHeight: 18 }, demo: { borderWidth: 1, borderRadius: 8, padding: 12, gap: 10 }, frame: { height: 90, borderRadius: 8, backgroundColor: "#EBF0E8", justifyContent: "center", alignItems: "center" }, subject: { width: 36, height: 44, borderRadius: 6, backgroundColor: "#10221C" }, distraction: { position: "absolute", right: 16, top: 10, width: 45, height: 22, backgroundColor: "#45916D", borderRadius: 4 } });
