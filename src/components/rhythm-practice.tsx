import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";
import { RiseButton } from "./rise-ui";

// Keep only this attempt in memory. A long pause starts a fresh count so an
// interruption (e.g. opening a guide) cannot become a misleading timing result.
function addTap(taps: number[], time: number) {
  const previous = taps[taps.length - 1];
  if (!taps.length || time <= previous || time - previous > 5000) return [time];
  return taps.length === 4 ? taps : [...taps, time];
}

function feedback(taps: number[]) {
  const gaps = taps.slice(1).map((time, i) => Math.round(time - taps[i]));
  const longest = Math.max(...gaps);
  const ends = gaps.flatMap((gap, i) => gap === longest ? [i + 2] : []);
  const tip = ends.length === 3
    ? "All three gaps matched. Try the same pace again."
    : `The longest ${ends.length === 1 ? "gap came" : "gaps came"} before ${ends.length === 1 ? "beat" : "beats"} ${ends.join(" and ")}.`;
  return `Your gaps were about ${gaps.join(", ")} milliseconds. ${tip}`;
}

/** Optional timing demo. No microphone, stored measurements, scores or timers. */
export function RhythmPractice() {
  const { theme } = useRiseAppearance();
  const [taps, setTaps] = useState<number[]>([]);
  const finished = taps.length === 4;
  const press = () => {
    if (finished) { setTaps([]); return; }
    const time = performance.now();
    setTaps(previous => addTap(previous, time));
  };

  return <View style={styles.demo}>
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Practice taps"
      accessibilityValue={{ min: 0, max: 4, now: taps.length }} style={styles.beats}>
      {[1, 2, 3, 4].map(beat => <View key={beat} style={[
        styles.beat, { borderColor: beat <= taps.length ? theme.accent : theme.controlBorder,
          backgroundColor: beat <= taps.length ? theme.accent : theme.surface },
      ]}>
        <Text style={[styles.number, { color: beat <= taps.length ? theme.accentInk : theme.text }]}>{beat}</Text>
      </View>)}
    </View>
    <RiseButton variant="secondary" label={finished ? "Reset taps" : `Tap beat ${taps.length + 1} of 4`} onPress={press} />
    <Text accessibilityLiveRegion="polite" style={[styles.detail, { color: theme.muted }]}>
      {finished ? feedback(taps) : "Optional · Tap four times at a steady pace to compare the gaps."}
    </Text>
  </View>;
}

const styles = StyleSheet.create({
  demo: { gap: 8 },
  beats: { flexDirection: "row", gap: 6 },
  beat: { flex: 1, minHeight: 32, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  number: { fontSize: 14, lineHeight: 22, fontWeight: "600" },
  detail: { fontSize: 13, lineHeight: 20 },
});
