import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { Platform } from "react-native";

export type RiseUpdateCheckResult =
  | { status: "current" }
  | { status: "ready" }
  | { status: "unavailable" };

export type RiseReleaseInfo = {
  version: string;
  build: string;
  channel: string;
  updateId: string | null;
};

export function getRiseReleaseInfo(): RiseReleaseInfo {
  // An OTA manifest can carry a different build number from the installed binary.
  const nativeBuild = Platform.OS === "ios" ? Constants.platform?.ios?.buildNumber : Platform.OS === "android" ? Constants.platform?.android?.versionCode?.toString() : undefined;
  const configuredBuild = Platform.OS === "ios" ? Constants.expoConfig?.ios?.buildNumber : Platform.OS === "android" ? Constants.expoConfig?.android?.versionCode?.toString() : undefined;
  return {
    version: Constants.expoConfig?.version || "1.0.0",
    build: nativeBuild || configuredBuild || "development",
    channel: Updates.channel || "development",
    updateId: Updates.updateId,
  };
}

let updateCheck: Promise<RiseUpdateCheckResult> | null = null;
export function checkAndDownloadRiseUpdate(): Promise<RiseUpdateCheckResult> {
  if (Platform.OS === "web" || !Updates.isEnabled) return Promise.resolve({ status: "unavailable" });
  if (updateCheck) return updateCheck;
  const operation = (async (): Promise<RiseUpdateCheckResult> => {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable && !check.isRollBackToEmbedded) return { status: "current" };
    const fetched = await Updates.fetchUpdateAsync();
    return fetched.isNew || fetched.isRollBackToEmbedded ? { status: "ready" } : { status: "current" };
  })();
  updateCheck = operation;
  void operation.finally(() => { if (updateCheck === operation) updateCheck = null; }).catch(() => undefined);
  return operation;
}

export async function applyDownloadedRiseUpdate(): Promise<void> {
  await Updates.reloadAsync();
}
