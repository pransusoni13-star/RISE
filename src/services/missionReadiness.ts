import { reflectionQuality } from "./proofValidation";
import type { PersonalizedMission } from "./missionPlanner";
import type { MissionRecord } from "./missionRepository";

/** Display-only receipt. Completion is still enforced by missionCompletion. */
export function missionReadiness(mission: Pick<PersonalizedMission, "id" | "steps">, record?: MissionRecord | null) {
  const saved = record?.missionId === mission.id ? record : undefined;
  const steps = mission.steps.length > 0 && mission.steps.every((_, index) => saved?.completedSteps.includes(index));
  const proof = saved?.proof;
  const evidence = steps && reflectionQuality(saved?.reflection || "").passed && proof?.missionId === mission.id && Boolean(proof.uri.trim()) &&
    (proof.type === "photo" || proof.type === "video") && proof.review?.passed === true;
  const result = saved?.dailyQuiz;
  const quiz = evidence && result?.passed === true && result.total > 0 &&
    Number.isInteger(result.total) && Number.isInteger(result.score) &&
    result.score >= Math.ceil(result.total * .8) && result.score <= result.total;
  return [
    { id: "practice", label: "Practice steps", done: steps },
    { id: "evidence", label: "Summary & media", done: evidence },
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
  return started ? { stage: "practice", label: "Continue today’s practice" } as const : { stage: "learn", label: "Start today’s mission" } as const;
}
