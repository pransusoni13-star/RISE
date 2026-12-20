import { reflectionQuality } from "./proofValidation";
import type { PersonalizedMission } from "./missionPlanner";
import type { MissionRecord } from "./missionRepository";

/** Display-only receipt. Completion is still enforced by missionCompletion. */
export function missionReadiness(mission: Pick<PersonalizedMission, "id" | "steps">, record?: MissionRecord | null) {
  const saved = record?.missionId === mission.id ? record : undefined;
  const count = mission.steps.filter((_, index) => saved?.completedSteps.includes(index)).length;
  const steps = count > 0 && count === mission.steps.length;
  const proof = saved?.proof;
  const evidence = steps && reflectionQuality(saved?.reflection || "").passed && proof?.missionId === mission.id && Boolean(proof.uri.trim()) &&
    (proof.type === "photo" || proof.type === "video") && proof.review?.passed === true;
  const result = saved?.dailyQuiz;
  const quiz = evidence && result?.passed === true && result.total > 0 &&
    Number.isInteger(result.total) && Number.isInteger(result.score) &&
    result.score >= Math.ceil(result.total * .8) && result.score <= result.total;
  return [
    { id: "practice", label: `Practice · ${count} of ${mission.steps.length} steps`, done: steps },
    { id: "evidence", label: "Summary + photo or video", done: evidence },
    { id: "quiz", label: "Daily quiz", done: quiz },
  ];
}


export function missionNextAction(mission: Pick<PersonalizedMission, "id" | "steps" | "dailyFlowVersion">, record?: MissionRecord | null) {
  if (record?.missionId === mission.id && record.status === "completed") return { stage: "complete", label: "Review today’s work" } as const;
  if (mission.dailyFlowVersion === 1) {
    const [practice, evidence] = missionReadiness(mission, record);
    if (evidence.done) return { stage: "quiz", label: "Finish today’s quiz" } as const;
    if (practice.done) return { stage: "evidence", label: "Add summary & evidence" } as const;
  }
  const started = record?.missionId === mission.id && record.status !== "not_started";
  if (!started) return { stage: "learn", label: "Start today’s mission" } as const;
  const next = mission.steps.findIndex((_, index) => !record.completedSteps.includes(index));
  const label = mission.dailyFlowVersion === 1 && next >= 0
    ? `Continue at step ${next + 1} of ${mission.steps.length}`
    : "Continue today’s practice";
  return { stage: "practice", label } as const;
}
