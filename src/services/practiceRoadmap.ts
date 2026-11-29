import type { PersonalizedMission, RiseProfile } from "./missionPlanner";
import type { MissionRecord } from "./missionRepository";
import { practiceContextKey, summarizeMeasurements } from "./practiceResults";
import { cycleFeedback } from "./practiceCycle";

export const PRACTICE_STAGES = [
  {
    title: "Find your starting point",
    milestone: "Try one small task and notice an observable result.",
  },
  {
    title: "Build consistency",
    milestone:
      "Repeat the practice under comparable conditions and review one recurring difficulty.",
  },
  {
    title: "Use what you learned",
    milestone:
      "Try one different safe example or simulation without increasing effort or time.",
  },
  {
    title: "Compare and choose",
    milestone:
      "Compare with your starting result, then choose the next useful target.",
  },
] as const;

export function roadmapStage(profile: RiseProfile): 1 | 2 | 3 | 4 {
  return Math.max(
    1,
    Math.min(4, profile.roadmapStage || profile.practiceCycle || 1),
  ) as 1 | 2 | 3 | 4;
}

/** Snapshot the next cycle's strategy; never rewrite an in-flight task from new observations. */
export function nextPracticeFocus(
  profile: RiseProfile,
  plan: PersonalizedMission[],
  records: MissionRecord[],
): Partial<RiseProfile> {
  if (profile.goalLibraryVersion !== 2)
    return {
      roadmapStage: 1,
      practiceMode: "steady",
      practiceReason:
        "Start a fresh baseline for the updated practice library. Earlier observations remain in your history and are not mixed into a new exercise trend.",
    };
  const ids = new Set(plan.map((mission) => mission.id));
  const completed = records.filter((record) => record.status === "completed");
  const current = completed.filter((record) => ids.has(record.missionId));
  const feedback = cycleFeedback(current);
  const allowed = new Set(
    plan.map((mission) =>
      practiceContextKey(
        profile.customGoal,
        mission.focusSkill,
        mission.goal,
        profile.goalLibraryVersion || 1,
      ),
    ),
  );
  const summary = summarizeMeasurements(
    completed.filter(
      (record) =>
        record.measurement && allowed.has(record.measurement.contextKey),
    ),
  );
  const hasNewObservation = Boolean(
    summary && current.some((record) => record.measurement === summary.latest),
  );
  const stage = roadmapStage(profile);
  const advanced =
    plan.length > 0 && current.length === plan.length
      ? (Math.min(4, stage + 1) as 1 | 2 | 3 | 4)
      : stage;
  if (feedback.lastMissionUseful === false)
    return {
      ...feedback,
      roadmapStage: stage,
      practiceMode: "explore",
      practiceReason:
        "Recent tasks were not useful enough. The next cycle will test a more relevant example before moving on.",
    };
  if (
    feedback.lastDifficultyFeedback === "too_hard" ||
    (feedback.lastBlocker && feedback.lastBlocker !== "none")
  )
    return {
      ...feedback,
      roadmapStage: stage,
      practiceMode: "repair",
      practiceReason:
        "Your feedback points to an obstacle. The next cycle will review one difficult part within your chosen time budget.",
    };
  if (summary && hasNewObservation && summary.recentValues.length === 3) {
    const [a, b, c] = summary.recentValues;
    const direction = summary.latest.direction === "higher" ? 1 : -1;
    const earlier = (b - a) * direction;
    const latest = (c - b) * direction;
    if ((earlier < 0 && latest < 0) || (earlier === 0 && latest === 0))
      return { ...feedback, roadmapStage: stage, practiceMode: "repair",
        practiceReason: earlier === 0
          ? "Three comparable observations were unchanged. Review one specific difficulty within your current time budget."
          : "Two consecutive comparable changes moved away from your chosen direction. Review one variable under similar conditions." };
    if (earlier > 0 && latest > 0 && feedback.lastMissionUseful === true)
      return { ...feedback, roadmapStage: advanced, practiceMode: "transfer",
        practiceReason: "Two consecutive comparable changes improved and the practice felt useful. Try one different safe example while keeping effort and time steady." };
  }
  return {
    ...feedback,
    roadmapStage: advanced,
    practiceMode: "steady",
    practiceReason:
      "Keep building a useful practice habit. More comparable observations can guide the next change; completing a stage does not establish mastery.",
  };
}
