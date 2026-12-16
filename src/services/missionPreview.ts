import type { PersonalizedMission } from "./missionPlanner";

/** Show the action, rather than a timer-only preamble, on the Today card. */
export function missionPreview(mission: PersonalizedMission): string {
  const action = mission.steps[mission.dailyFlowVersion === 1 ? 1 : 0] || mission.description;
  const withoutTimer = action.replace(/^Set a \d+-minute limit\. Do only one small attempt from this task:\s*/i, "");
  const withoutGoal = withoutTimer.replace(/^Work toward “[^”]+” through [^.]+\.\s*/, "");
  return withoutGoal.split(/(?<=[.!?])\s+/)[0] || action;
}
