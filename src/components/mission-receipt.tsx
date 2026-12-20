import React from "react";
import { CompletionMark } from "./motion";
import { StyleSheet, Text, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";
import { missionReadiness } from "../services/missionReadiness";
import type { PersonalizedMission } from "../services/missionPlanner";
import type { MissionRecord } from "../services/missionRepository";

export function MissionReceipt({ mission, record }: { mission: PersonalizedMission; record?: MissionRecord | null }) {
  const { theme } = useRiseAppearance();
  if (mission.dailyFlowVersion !== 1) return null;
  const rows = missionReadiness(mission, record);
  const next = rows.findIndex(item => !item.done);
  return <View style={[styles.receipt, { borderColor: theme.border }]}>
    {rows.map((item, index) => {
      const state = item.done ? "Saved" : index === next ? "Next" : "Later";
      const colour = index === next ? theme.accent : item.done ? theme.text : theme.muted;
      return <View key={item.id} accessible accessibilityLabel={`${item.label}. ${state}`} style={styles.row}>
        <CompletionMark checked={item.done} />
        <Text style={[styles.label, { color: colour }]}>{item.label}</Text>
        <Text style={[styles.state, { color: colour }]}>{state}</Text>
      </View>;
    })}
  </View>;
}
const styles = StyleSheet.create({
  receipt: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 16, paddingTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 },
  label: { flex: 1, fontSize: 13, lineHeight: 19 },
  state: { fontSize: 12, lineHeight: 18, maxWidth: "33%" },
});
