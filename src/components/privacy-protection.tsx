import { useEffect } from "react";
import { Platform } from "react-native";
import { usePathname } from "expo-router";
import * as ScreenCapture from "expo-screen-capture";

// Serialize native changes so Strict Mode cleanup cannot undo a later enable.
let tail: Promise<unknown> = Promise.resolve();
let captureSession = 0;
function apply(task: () => Promise<unknown>) { tail = tail.then(task, task).catch(() => undefined); }

/** Native snapshot protection; ordinary learning/evidence screenshots remain allowed. */
export function PrivacyProtection() {
  const pathname = usePathname();
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    apply(() => ScreenCapture.enableAppSwitcherProtectionAsync(1));
    return () => apply(() => ScreenCapture.disableAppSwitcherProtectionAsync());
  }, []);
  useEffect(() => {
    if (Platform.OS === "web" || !["/account", "/recover", "/verify-email"].includes(pathname)) return;
    const key = `rise-credentials:${pathname}:${++captureSession}`;
    apply(() => ScreenCapture.preventScreenCaptureAsync(key));
    // Keep the outgoing credential screen protected during the native slide.
    // A unique key prevents an older release from unlocking a new visit.
    return () => { setTimeout(() => apply(() => ScreenCapture.allowScreenCaptureAsync(key)), 500); };
  }, [pathname]);
  return null;
}
