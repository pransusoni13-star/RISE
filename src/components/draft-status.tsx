import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";
export function DraftStatus({ status, retry, saved = false }: { saved?: boolean; status: "saved" | "saving" | "failed"; retry: () => void }) {
  const { theme } = useRiseAppearance();
  return <View style={{ marginVertical: 6 }}>
    <Text accessibilityLiveRegion={status === "failed" ? "polite" : "none"} style={{ color: theme.muted, fontSize: 12, lineHeight: 18 }}>{status === "saved" ? saved ? "Draft saved on this device" : "Changes save on this device" : status === "saving" ? "Saving draft…" : "Draft not saved. Check available device storage."}</Text>
    {status === "failed" ? <Pressable accessibilityRole="button" onPress={retry} style={{ minHeight: 44, justifyContent: "center" }}><Text style={{ color: theme.accent }}>Retry saving draft</Text></Pressable> : null}
  </View>;
}
