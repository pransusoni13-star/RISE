import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";
import { missionReadiness } from "../services/missionReadiness";
import type { PersonalizedMission } from "../services/missionPlanner";
import type { MissionRecord } from "../services/missionRepository";

export function MissionReceipt({ mission, record }: { mission: PersonalizedMission; record?: MissionRecord | null }) {
  const { theme } = useRiseAppearance();
  if (mission.dailyFlowVersion !== 1) return null;
  return <View style={[styles.receipt, { borderColor: theme.border }]}>
    {missionReadiness(mission, record).map((item) => <View key={item.id} accessible accessibilityLabel={`${item.label}: ${item.done ? "saved" : "still needed"}`} style={styles.row}>
      <Text style={[styles.mark, { color: item.done ? theme.accent : theme.muted }]}>{item.done ? "✓" : "○"}</Text>
      <Text style={[styles.label, { color: item.done ? theme.text : theme.muted }]}>{item.label}</Text>
      <Text style={[styles.state, { color: theme.muted }]}>{item.done ? "Saved" : "Needed"}</Text>
    </View>)}
  </View>;
}
const styles = StyleSheet.create({
  receipt: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 16, paddingTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 },
  mark: { fontSize: 15, width: 18 },
  label: { flex: 1, fontSize: 12, lineHeight: 18 },
  state: { fontSize: 11, lineHeight: 18 },
});
