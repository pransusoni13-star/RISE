import AsyncStorage from "@react-native-async-storage/async-storage";
import { isMemberDataLocked, capturePrivateDataSession, isPrivateDataSessionCurrent, getCachedCurrentUser } from "./auth";
import { createSerializedMutationQueue } from "./serializedMutations";

export type DraftResume = { pathname: "/proof" | "/project" | "/feedback" | "/quick-start" | "/tour" | "/quiz" | "/goals"; params?: Record<string, string> };
const allowedResumeParams: Record<DraftResume["pathname"], string[]> = { "/proof": ["missionId"], "/project": ["goals", "focusSkill"], "/feedback": [], "/quick-start": [], "/tour": [], "/quiz": ["dailyMissionId"], "/goals": [] };
export function validDraftResume(value: unknown): value is DraftResume {
  if (!value || typeof value !== "object") return false;
  const resume = value as DraftResume;
  return Object.hasOwn(allowedResumeParams, resume.pathname) && (!resume.params || (typeof resume.params === "object" && !Array.isArray(resume.params) && Object.entries(resume.params).every(([key, value]) => allowedResumeParams[resume.pathname].includes(key) && typeof value === "string" && value.length <= 1200)));
}
export type DraftFields = Record<string, string | number | boolean>;
const queue = createSerializedMutationQueue();
let paused = false;
let pauseDepth = 0;
let generation = 0;
const pending = new Set<Promise<unknown>>();
const scope = async () => {
  if (await isMemberDataLocked()) throw new Error("Sign in to the account that owns this draft.");
  return (await AsyncStorage.getItem("RISE_LOCAL_OWNER")) || (await getCachedCurrentUser())?.id || "guest";
};
const storageKey = (owner: string, name: string) => {
  if (!name || name.length > 1200) throw new Error("Invalid draft name.");
  return `RISE_FORM_DRAFT:${encodeURIComponent(owner)}:${encodeURIComponent(name)}`;
};
export function validateDraftFields<T extends DraftFields>(value: unknown, defaults: T): value is T {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const fields = value as Record<string, unknown>;
  return Object.keys(fields).length === Object.keys(defaults).length && Object.keys(defaults).every(key =>
    Object.hasOwn(fields, key) && typeof fields[key] === typeof defaults[key] &&
    (typeof fields[key] !== "string" || fields[key].length <= 10000) &&
    (typeof fields[key] !== "number" || Number.isFinite(fields[key])));
}
function tracked<T>(operation: Promise<T>) {
  pending.add(operation);
  void operation.finally(() => pending.delete(operation)).catch(() => undefined);
  return operation;
}
export const formDrafts = {
  async load<T extends DraftFields>(name: string, defaults: T): Promise<T | null> {
    const capturedGeneration = generation;
    const session = capturePrivateDataSession();
    const owner = await scope();
    const raw = await AsyncStorage.getItem(storageKey(owner, name));
    if (capturedGeneration !== generation || !isPrivateDataSessionCurrent(session) || owner !== await scope()) throw new Error("Draft owner or data changed.");
    if (raw === null) return null;
    if (raw.length > 24000) throw new Error("Saved draft is too large to open safely. It has not been replaced.");
    const saved = JSON.parse(raw);
    if (saved?.version !== 1 || !validateDraftFields(saved.fields, defaults)) throw new Error("Saved draft could not be read. It has not been replaced.");
    return saved.fields as T;
  },
  save<T extends DraftFields>(name: string, fields: T, resume?: DraftResume, expectedGeneration = generation) {
    const captured = expectedGeneration;
    const session = capturePrivateDataSession();
    const ownerAtStart = scope();
    void ownerAtStart.catch(() => undefined);
    return tracked(queue(async () => {
      if (paused || captured !== generation) throw new Error("Draft saving was interrupted by data deletion.");
      const owner = await ownerAtStart;
      if (!isPrivateDataSessionCurrent(session) || owner !== await scope()) throw new Error("Draft owner changed.");
      if (Object.keys(fields).some(key => /password|token|secret|(?:api.?key)|(?:verification.?code)/i.test(key))) throw new Error("Credentials cannot be saved as form drafts.");
      if (!validateDraftFields(fields, fields)) throw new Error("Invalid draft fields.");
      const raw = JSON.stringify({ version: 1, fields, updatedAt: Date.now(), ...(resume && validDraftResume(resume) ? { resume } : {}) });
      if (raw.length > 24000) throw new Error("This draft is too large to save.");
      if (paused || captured !== generation || !isPrivateDataSessionCurrent(session)) throw new Error("Draft saving was interrupted by an account or data change.");
      await AsyncStorage.setItem(storageKey(owner, name), raw);
    }));
  },
  async latestResume(): Promise<DraftResume | null> {
    const capturedGeneration = generation;
    const session = capturePrivateDataSession(), owner = await scope();
    const prefix = `RISE_FORM_DRAFT:${encodeURIComponent(owner)}:`;
    const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
    let latest: { updatedAt: number; resume: DraftResume } | null = null;
    for (let offset = 0; offset < keys.length; offset += 16) {
      if (capturedGeneration !== generation || !isPrivateDataSessionCurrent(session)) throw new Error("Draft owner or data changed.");
      const entries = await AsyncStorage.multiGet(keys.slice(offset, offset + 16));
      for (const [, raw] of entries) {
        if (!raw || raw.length > 24000) continue;
        try {
          const saved = JSON.parse(raw);
          if (saved?.version === 1 && Number.isFinite(saved.updatedAt) && validDraftResume(saved.resume) && (!latest || saved.updatedAt > latest.updatedAt)) latest = { updatedAt: saved.updatedAt, resume: saved.resume };
        } catch { /* Keep unreadable drafts available for export/recovery. */ }
      }
    }
    if (capturedGeneration !== generation || !isPrivateDataSessionCurrent(session) || owner !== await scope()) throw new Error("Draft owner or data changed.");
    return latest?.resume || null;
  },

  suspendResume(name: string, expectedGeneration = generation) {
    const session = capturePrivateDataSession();
    return tracked(queue(async () => {
      if (!canWriteFormDraft(expectedGeneration)) return;
      const key = storageKey(await scope(), name), raw = await AsyncStorage.getItem(key);
      if (!raw || raw.length > 24000 || !canWriteFormDraft(expectedGeneration) || !isPrivateDataSessionCurrent(session)) return;
      const saved = JSON.parse(raw);
      if (saved?.version !== 1) return;
      delete saved.resume;
      await AsyncStorage.setItem(key, JSON.stringify(saved));
    }));
  },
  remove(name: string) {
    const session = capturePrivateDataSession();
    const ownerAtStart = scope();
    void ownerAtStart.catch(() => undefined);
    return tracked(queue(async () => {
      const owner = await ownerAtStart;
      if (!isPrivateDataSessionCurrent(session) || owner !== await scope()) throw new Error("Draft owner changed.");
      await AsyncStorage.removeItem(storageKey(owner, name));
    }));
  },
};

/** Prevent late form writes from resurrecting data during explicit deletion. */
export async function pauseFormDraftWrites() {
  paused = true; pauseDepth += 1; generation += 1;
  await Promise.allSettled([...pending]);
  let resumed = false;
  return () => { if (!resumed) { resumed = true; pauseDepth -= 1; paused = pauseDepth > 0; } };
}

export const getFormDraftGeneration = () => generation;
export const canWriteFormDraft = (epoch: number) => !paused && epoch === generation;
export const getFormDraftOwner = scope;
export const runFormDraftMutation = <T>(task: () => Promise<T>) => tracked(queue(task));
