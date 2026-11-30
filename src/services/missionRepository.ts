import AsyncStorage from "@react-native-async-storage/async-storage";
import { createSerializedMutationQueue } from "./serializedMutations";
import { isPracticeMeasurement, type PracticeMeasurement } from "./practiceResults";

const STORAGE_KEY = "RISE_MISSION_RECORDS";
const runMutation = createSerializedMutationQueue();

export type MissionStatus =
  | "not_started"
  | "in_progress"
  | "proof_required"
  | "proof_submitted"
  | "completed";

export type ProofMetadata = {
  uri: string;
  type: "photo" | "video" | "text";
  missionId: string;
  submittedAt: string;
  sourceUri?: string;
  description?: string;
  review?: {
    passed: boolean;
    checkedAt: string;
    checks: { id: string; label: string; passed: boolean; detail: string }[];
  };
};

export type MissionFeedback = {
  difficulty?: "too_easy" | "right" | "too_hard";
  useful?: boolean;
  blocker?: "time" | "instructions" | "tools" | "confidence" | "none";
  submittedAt: string;
};

export type MissionRecord = {
  missionId: string;
  status: MissionStatus;
  completedSteps: number[];
  chosenResult?: string;
  reflection?: string;
  proof?: ProofMetadata;
  startedAt?: string;
  completedAt?: string;
  feedback?: MissionFeedback;
  measurement?: PracticeMeasurement;
  dailyQuiz?: { score: number; total: number; passed: boolean; submittedAt: string };
};

function readableOptionalFields(record: Partial<MissionRecord>): boolean {
  if (record.dailyQuiz !== undefined) {
    const q = record.dailyQuiz;
    if (!q || !Number.isInteger(q.score) || !Number.isInteger(q.total) || q.total < 1 || q.total > 30 || q.score < 0 || q.score > q.total || typeof q.passed !== "boolean" || q.passed !== (q.score >= Math.ceil(q.total * 0.8)) || typeof q.submittedAt !== "string" || !Number.isFinite(Date.parse(q.submittedAt))) return false;
  }
  if (record.measurement !== undefined && !isPracticeMeasurement(record.measurement)) return false;
  if ([record.chosenResult, record.reflection, record.startedAt, record.completedAt].some(value => value !== undefined && typeof value !== "string")) return false;
  const proof = record.proof;
  if (proof !== undefined) {
    if (!proof || typeof proof !== "object" || !["photo","video","text"].includes(proof.type) ||
      [proof.uri,proof.missionId,proof.submittedAt].some(value => typeof value !== "string") ||
      proof.missionId !== record.missionId || (proof.description !== undefined && typeof proof.description !== "string") || (proof.sourceUri !== undefined && typeof proof.sourceUri !== "string")) return false;
    const review = proof.review;
    if (review !== undefined && (!review || typeof review.passed !== "boolean" || typeof review.checkedAt !== "string" ||
      !Array.isArray(review.checks) || !review.checks.every(check => check && typeof check.passed === "boolean" &&
        [check.id,check.label,check.detail].every(value => typeof value === "string")))) return false;
  }
  const feedback = record.feedback;
  if (feedback !== undefined && (!feedback || typeof feedback.submittedAt !== "string" ||
    (feedback.difficulty !== undefined && !["too_easy","right","too_hard"].includes(feedback.difficulty)) ||
    (feedback.useful !== undefined && typeof feedback.useful !== "boolean") ||
    (feedback.blocker !== undefined && !["time","instructions","tools","confidence","none"].includes(feedback.blocker)))) return false;
  return true;
}

async function loadAll(): Promise<Record<string, MissionRecord>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) return Object.create(null);
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Saved mission history could not be read. It has not been replaced.");
  }
  for (const [id, value] of Object.entries(parsed)) {
    const record = value as Partial<MissionRecord> | null;
    if (record && !readableOptionalFields(record)) throw new Error("Saved mission details need recovery. They have not been replaced.");
    if (!record || record.missionId !== id || !["not_started", "in_progress", "proof_required", "proof_submitted", "completed"].includes(record.status || "") || !Array.isArray(record.completedSteps) || !record.completedSteps.every(step => Number.isInteger(step) && step >= 0)) {
      throw new Error("Saved mission history needs recovery. It has not been replaced.");
    }
  }
  return Object.assign(Object.create(null), parsed);
}

async function saveAll(records: Record<string, MissionRecord>) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export const missionRepository = {
  async get(missionId: string): Promise<MissionRecord> {
    const records = await loadAll();
    return records[missionId] || {
      missionId,
      status: "not_started",
      completedSteps: [],
    };
  },

  async list(): Promise<MissionRecord[]> {
    return Object.values(await loadAll());
  },

  async patch(missionId: string, changes: Partial<MissionRecord>): Promise<MissionRecord> {
    return runMutation(async () => {
      const records = await loadAll();
      const current = records[missionId] || {
        missionId,
        status: "not_started" as MissionStatus,
        completedSteps: [],
      };
      const next = { ...current, ...changes, missionId };
      records[missionId] = next;
      await saveAll(records);
      return next;
    });
  },
};
