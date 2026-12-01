import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { AccessibilityInfo, AppState } from "react-native";
import { subscribeAppActivity } from "./appActivity";
const MotionContext = createContext({ reduce: true, active: false, animate: false });
export function MotionPolicyProvider({ children }: { children: React.ReactNode }) {
  const [reduce, setReduce] = useState(true);
  const [active, setActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (alive) setReduce(value); }).catch(() => undefined);
    const change = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    const activity = subscribeAppActivity(state => setActive(state === "active"));
    return () => { alive = false; change.remove(); activity(); };
  }, []);
  const value = useMemo(() => ({ reduce, active, animate: !reduce && active }), [reduce, active]);
  return React.createElement(MotionContext.Provider, { value }, children);
}
export function useMotionPolicy() { return useContext(MotionContext); }
export function useResumeRevision() {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let previous = AppState.currentState;
    return subscribeAppActivity(state => { if (state === "active" && previous !== "active") setRevision(value => value + 1); previous = state; });
  }, []);
  return revision;
}
