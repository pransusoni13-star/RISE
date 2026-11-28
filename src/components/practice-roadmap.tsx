import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";
import type {
  RiseProfile,
  PersonalizedMission,
} from "../services/missionPlanner";
import type { MissionRecord } from "../services/missionRepository";
import {
  nextPracticeFocus,
  PRACTICE_STAGES,
  roadmapStage,
} from "../services/practiceRoadmap";

export function PracticeRoadmap({
  profile,
  plan,
  records,
}: {
  profile: RiseProfile;
  plan: PersonalizedMission[];
  records: MissionRecord[];
}) {
  const { theme } = useRiseAppearance(),
    [open, setOpen] = useState(false);
  const stage = roadmapStage(profile),
    next = nextPracticeFocus(profile, plan, records);
  return (
    <View
      style={{
        marginTop: 22,
        padding: 18,
        borderWidth: 1,
        borderColor: theme.border,
        borderRadius: 18,
        gap: 10,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{ color: theme.text, fontSize: 18, fontWeight: "700" }}
      >
        Your longer-term path
      </Text>
      <Text style={{ color: theme.accent, fontSize: 15 }}>
        Stage {stage} of 4 · {PRACTICE_STAGES[stage - 1].title}
      </Text>
      <Text style={{ color: theme.muted, fontSize: 14, lineHeight: 22 }}>
        {PRACTICE_STAGES[stage - 1].milestone}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ minHeight: 48, justifyContent: "center" }}
      >
        <Text style={{ color: theme.accent, fontSize: 14 }}>
          {open ? "Hide the full path −" : "See milestones and next focus +"}
        </Text>
      </Pressable>
      {open ? (
        <>
          {PRACTICE_STAGES.map((item, index) => (
            <View key={item.title} style={{ paddingVertical: 10, gap: 5 }}>
              <Text
                style={{
                  color: index + 1 === stage ? theme.accent : theme.text,
                  fontSize: 15,
                  fontWeight: "700",
                }}
              >
                {index + 1}. {item.title}
                {index + 1 === stage ? " · Now" : ""}
              </Text>
              <Text
                style={{ color: theme.muted, fontSize: 14, lineHeight: 22 }}
              >
                {item.milestone}
              </Text>
            </View>
          ))}
          <Text style={{ color: theme.text, fontSize: 14, lineHeight: 22 }}>
            Next-cycle suggestion: {next.practiceReason}
          </Text>
          <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 21 }}>
            A stage can take more than one cycle. This is a practice plan, not a
            skill grade or a guaranteed timeline.
          </Text>
        </>
      ) : null}
    </View>
  );
}
