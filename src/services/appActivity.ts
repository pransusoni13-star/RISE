import { AppState, Platform, type AppStateStatus } from "react-native";

/** AppState also covers Control Center; web exit events are best-effort only. */
export function subscribeAppActivity(listener: (state: AppStateStatus) => void) {
  let previous = AppState.currentState;
  const publish = (state: AppStateStatus) => { if (state !== previous) { previous = state; listener(state); } };
  const subscription = AppState.addEventListener("change", publish);
  const hidden = () => publish("background");
  const visible = () => publish(document.visibilityState === "hidden" ? "background" : "active");
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.addEventListener("pagehide", hidden);
    window.addEventListener("pageshow", visible);
    document.addEventListener("visibilitychange", visible);
  }
  return () => {
    subscription.remove();
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.removeEventListener("pagehide", hidden);
      window.removeEventListener("pageshow", visible);
      document.removeEventListener("visibilitychange", visible);
    }
  };
}
