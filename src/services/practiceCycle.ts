import type { RiseProfile } from "./missionPlanner";
import type { MissionRecord } from "./missionRepository";

export function cycleFeedback(records: MissionRecord[]): Partial<RiseProfile> {
  const feedback = records
    .filter((record) => record.status === "completed" && record.feedback)
    .map((record) => record.feedback!);
  const difficulties = feedback.map((item) => item.difficulty).filter(Boolean);
  const usefulness = feedback.filter(
    (item) => typeof item.useful === "boolean",
  );
  const blockers = feedback.map((item) => item.blocker).filter(Boolean);
  const patch: Partial<RiseProfile> = {};
  for (const value of ["too_hard", "right", "too_easy"] as const) {
    if (
      difficulties.filter((item) => item === value).length >
      difficulties.length / 2
    )
      patch.lastDifficultyFeedback = value;
  }
  if (
    usefulness.filter((item) => item.useful === true).length >
    usefulness.length / 2
  )
    patch.lastMissionUseful = true;
  if (
    usefulness.filter((item) => item.useful === false).length >
    usefulness.length / 2
  )
    patch.lastMissionUseful = false;
  for (const value of [
    "time",
    "instructions",
    "tools",
    "confidence",
    "none",
  ] as const) {
    if (blockers.filter((item) => item === value).length > blockers.length / 2)
      patch.lastBlocker = value;
  }
  return patch;
}

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function canStartNextCycle(
  lastCompletedAt: string | undefined,
  now = new Date(),
): boolean {
  if (!lastCompletedAt) return false;
  const completed = new Date(lastCompletedAt);
  return (
    Number.isFinite(completed.getTime()) &&
    now.getTime() > completed.getTime() &&
    dayKey(now) !== dayKey(completed)
  );
}

export function nextPracticeCycle(
  profile: RiseProfile,
  lastCompletedAt: string | undefined,
  now = new Date(),
): Partial<RiseProfile> {
  if (!canStartNextCycle(lastCompletedAt, now))
    throw new Error("Your cycle is saved. The next one opens tomorrow.");
  return {
    skillStartDate: now.toISOString(),
    goalLibraryVersion: 2,
    dailyFlowVersion: 1,
    practiceCycle: Math.max(1, Math.floor(profile.practiceCycle || 1)) + 1,
  };
}
