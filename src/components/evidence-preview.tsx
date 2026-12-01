import React, { useCallback, useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useEvent } from "expo";
import { VideoView, useVideoPlayer } from "expo-video";
import { subscribeAppActivity } from "../services/appActivity";
import { useRiseAppearance } from "../services/appearance";

export function EvidencePreview({ uri, type, description, onUnavailable }: { uri: string; type: "photo" | "video"; description?: string; onUnavailable?: () => void }) {
  const { theme } = useRiseAppearance();
  const [failed, setFailed] = useState(false);
  if (failed || !/^(?:file:\/\/|content:\/\/|ph:\/\/|blob:|data:(?:image|video)\/)/i.test(uri))
    return <Text accessibilityRole="alert" style={{ color: theme.text, fontSize: 14, lineHeight: 21 }}>This evidence could not be opened. Choose another file if you are still submitting this task.</Text>;
  return <View style={{ width: "100%", marginTop: 12 }}>
    {type === "photo" ? <Image accessibilityLabel={description || "Your mission photo"} accessible source={{ uri }} resizeMode="contain" style={{ width: "100%", height: 220, borderRadius: 12 }} onError={() => { setFailed(true); onUnavailable?.(); }} />
      : <VideoEvidence uri={uri} description={description} onUnavailable={() => { setFailed(true); onUnavailable?.(); }} />}
  </View>;
}

function VideoEvidence({ uri, description, onUnavailable }: { uri: string; description?: string; onUnavailable: () => void }) {
  const player = useVideoPlayer(uri, instance => { instance.staysActiveInBackground = false; instance.showNowPlayingNotification = false; instance.audioMixingMode = "auto"; });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  const { theme } = useRiseAppearance();
  useEffect(() => { if (status === "error") onUnavailable(); }, [status, onUnavailable]);
  useEffect(() => subscribeAppActivity(state => { if (state !== "active") { try { player.pause(); } catch { /* Released player. */ } } }), [player]);
  useFocusEffect(useCallback(() => () => { try { player.pause(); } catch { /* Already released on unmount. */ } }, [player]));
  return <View>
    <VideoView accessibilityLabel={description || "Your mission video; playback controls"} player={player} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} style={{ width: "100%", height: 220, borderRadius: 12 }} />
    {status === "loading" ? <Text accessibilityLiveRegion="polite" style={{ color: theme.muted, fontSize: 12, marginTop: 6 }}>Opening your video…</Text> : null}
  </View>;
}
