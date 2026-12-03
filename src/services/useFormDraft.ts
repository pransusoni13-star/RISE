import { createLatestMutationQueue } from "./latestMutations";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState } from "react-native";
import { useNavigation } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { formDrafts, getFormDraftGeneration, type DraftFields, type DraftResume } from "./formDrafts";
import { capturePrivateDataSession, isPrivateDataSessionCurrent, subscribeSessionChanges } from "./auth";
import { subscribeAppActivity } from "./appActivity";

type MutableFields<T extends DraftFields> = { [K in keyof T]: T[K] extends boolean ? boolean : T[K] extends number ? number : string };

/** Persist non-secret fields on each edit. Never pass passwords or auth tokens. */
export function useFormDraft<T extends DraftFields>(name: string, defaults: T, resume?: DraftResume, store: Pick<typeof formDrafts, "load" | "save" | "remove" | "suspendResume"> = formDrafts) {
  const [initial] = useState<MutableFields<T>>(() => defaults as MutableFields<T>);
  const resumeRef = useRef(resume);
  useEffect(() => { resumeRef.current = resume; }, [resume]);
  const [value, setValue] = useState(initial);
  const current = useRef(initial);
  const [runLatest] = useState(() => createLatestMutationQueue());
  const observed = useRef<Promise<void> | null>(null);
  const targetName = useRef("");
  const hydratedName = useRef("");
  const [loadedName, setLoadedName] = useState("");
  const [ready, setReady] = useState(false);
  const [hadSaved, setHadSaved] = useState(false);
  const [status, setStatus] = useState<"saved" | "saving" | "failed">("saved");
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(true);
  const tail = useRef<Promise<unknown>>(Promise.resolve());
  const clearing = useRef<Promise<void> | null>(null);
  const navigation = useNavigation();
  const session = useRef(capturePrivateDataSession());
  const epoch = useRef(getFormDraftGeneration());
  const [sessionValid, setSessionValid] = useState(true);
  useEffect(() => subscribeSessionChanges(() => setSessionValid(isPrivateDataSessionCurrent(session.current))), []);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true; epoch.current = getFormDraftGeneration();
    void store.load(name, initial).then(saved => {
      if (!active) return;
      current.current = saved || initial; hydratedName.current = name; setValue(current.current); setLoadError(false); setHadSaved(Boolean(saved)); setLoadedName(name); setReady(true); setStatus("saved");
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [name, initial, attempt, store]);
  const persist = useCallback((fields: MutableFields<T>) => {
    if (clearing.current) return Promise.reject(new Error("This draft is being cleared."));
    setStatus("saving"); targetName.current = name;
    const resumeSnapshot = resumeRef.current, writeEpoch = epoch.current;
    const operation = runLatest(() => {
      if (!isPrivateDataSessionCurrent(session.current)) return Promise.reject(new Error("Draft account changed."));
      return store.save(name, fields, resumeSnapshot, writeEpoch);
    });
    tail.current = operation;
    if (observed.current !== operation) {
      observed.current = operation;
      void operation.then(() => {
        if (mounted.current && !clearing.current && observed.current === operation && targetName.current === hydratedName.current) { setStatus("saved"); setHadSaved(true); }
      }).catch(() => { if (mounted.current && !clearing.current && observed.current === operation && targetName.current === hydratedName.current) setStatus("failed"); });
    }
    return operation;
  }, [name, store, runLatest]);
  const update = (fields: Partial<MutableFields<T>>) => {
    if (clearing.current) return Promise.reject(new Error("This draft is being cleared."));
    if (!mounted.current || !ready || loadedName !== name || !isPrivateDataSessionCurrent(session.current)) return Promise.reject(new Error("Wait for the saved draft to open."));
    current.current = { ...current.current, ...fields }; setValue(current.current);
    return persist(current.current);
  };
  const drain = useCallback(async () => {
    let operation: Promise<unknown>;
    do { operation = tail.current; await operation; } while (operation !== tail.current);
  }, []);
  const flush = useCallback(() => clearing.current || drain(), [drain]);
  usePreventRemove(ready && sessionValid && status !== "saved", ({ data }) => {
    if (!isPrivateDataSessionCurrent(session.current)) { navigation.dispatch(data.action); return; }
    void flush().then(() => navigation.dispatch(data.action)).catch(() => Alert.alert(
      "Draft not saved", "Your latest edits are not saved. Stay and free device storage, or leave without those edits. Any earlier saved draft remains.", [{ text: "Stay", style: "cancel" }, { text: "Leave latest edits", style: "destructive", onPress: () => navigation.dispatch(data.action) }]));
  });
  useEffect(() => subscribeAppActivity(state => {
    if (state !== "active") void flush().catch(() => undefined);
  }), [flush]);
  useEffect(() => {
    const leaveEpoch = epoch.current;
    return () => {
      if (AppState.currentState === "active") void drain().catch(() => undefined).then(() => store.suspendResume(name, leaveEpoch)).catch(() => undefined);
    };
  }, [name, store, drain]);
  const clear = () => {
    if (clearing.current) return clearing.current;
    if (!isPrivateDataSessionCurrent(session.current)) return Promise.reject(new Error("Draft account changed."));
    setStatus("saving");
    const operation = Promise.resolve().then(async () => {
      // Even a failed save must settle before a deliberate discard can remove it.
      await drain().catch(() => undefined);
      if (!isPrivateDataSessionCurrent(session.current)) throw new Error("Draft account changed.");
      await store.remove(name);
      observed.current = null; current.current = initial; tail.current = Promise.resolve();
      if (mounted.current) { setValue(initial); setStatus("saved"); setHadSaved(false); }
    }).catch(error => { if (mounted.current) setStatus("failed"); throw error; });
    clearing.current = operation;
    void operation.finally(() => { if (clearing.current === operation) clearing.current = null; }).catch(() => undefined);
    return operation;
  };
  return { value, ready: ready && loadedName === name, hadSaved, status, loadError, update, flush, clear, finish: async () => { const finishEpoch = epoch.current; await flush(); await store.suspendResume(name, finishEpoch); },
    retry: () => ready ? void persist(current.current).catch(() => undefined) : setAttempt(i => i + 1),
    field<K extends keyof MutableFields<T>>(key: K): [MutableFields<T>[K], (next: MutableFields<T>[K] | ((previous: MutableFields<T>[K]) => MutableFields<T>[K])) => void] {
      return [value[key], next => { const result = typeof next === "function" ? next(current.current[key]) : next;
        const fields = { ...current.current }; fields[key] = result; void update(fields).catch(() => undefined); }];
    },
  };
}
