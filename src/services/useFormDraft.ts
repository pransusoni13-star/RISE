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
        if (mounted.current && observed.current === operation && targetName.current === hydratedName.current) { setStatus("saved"); setHadSaved(true); }
      }).catch(() => { if (mounted.current && observed.current === operation && targetName.current === hydratedName.current) setStatus("failed"); });
    }
    return operation;
  }, [name, store, runLatest]);
  const update = (fields: Partial<MutableFields<T>>) => {
    if (!mounted.current || !ready || loadedName !== name || !isPrivateDataSessionCurrent(session.current)) return Promise.reject(new Error("Wait for the saved draft to open."));
    current.current = { ...current.current, ...fields }; setValue(current.current);
    return persist(current.current);
  };
  const flush = useCallback(async () => {
    let operation: Promise<unknown>;
    do { operation = tail.current; await operation; } while (operation !== tail.current);
  }, []);
  usePreventRemove(ready && sessionValid && status !== "saved", ({ data }) => {
    if (!isPrivateDataSessionCurrent(session.current)) { navigation.dispatch(data.action); return; }
    void flush().then(() => navigation.dispatch(data.action)).catch(() => Alert.alert(
      "Draft not saved", "Your latest edits are not saved. Stay and free device storage, or leave without those edits. Any earlier saved draft remains.", [{ text: "Stay", style: "cancel" }, { text: "Leave latest edits", style: "destructive", onPress: () => navigation.dispatch(data.action) }]));
  });
  useEffect(() => subscribeAppActivity(state => {
    if (state !== "active") void flush().catch(() => undefined);
  }), [flush]);
  useEffect(() => () => { if (AppState.currentState === "active") void store.suspendResume(name, epoch.current).catch(() => undefined); }, [name, store]);
  const clear = async () => {
    await store.remove(name);
    observed.current = null; current.current = initial; setValue(initial); setStatus("saved"); setHadSaved(false);
    tail.current = Promise.resolve();
  };
  return { value, ready: ready && loadedName === name, hadSaved, status, loadError, update, flush, clear, finish: () => store.suspendResume(name, epoch.current),
    retry: () => ready ? void persist(current.current).catch(() => undefined) : setAttempt(i => i + 1),
    field<K extends keyof MutableFields<T>>(key: K): [MutableFields<T>[K], (next: MutableFields<T>[K] | ((previous: MutableFields<T>[K]) => MutableFields<T>[K])) => void] {
      return [value[key], next => { const result = typeof next === "function" ? next(current.current[key]) : next;
        const fields = { ...current.current }; fields[key] = result; void update(fields).catch(() => undefined); }];
    },
  };
}
