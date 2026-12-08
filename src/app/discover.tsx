import React, { Component, useState } from "react";
import { Alert, Linking, Platform, ScrollView, Text, View } from "react-native";
import { useIsFocused } from "expo-router/react-navigation";
import { CrossIndieBanner } from "../../vendor/crossindie-sdk-runtime/lib";
import { useRiseAppearance } from "../services/appearance";
import { acceptablePromotion, configuredPromotionAppId, CROSSINDIE_PRIVACY_URL } from "../services/crossPromotion";
import { RiseButton } from "../components/rise-ui";

class PromotionBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function DiscoverApps() {
  const { theme } = useRiseAppearance();
  const focused = useIsFocused();
  const [requested, setRequested] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const available = Boolean(configuredPromotionAppId && Platform.OS === "ios");
  const openPrivacy = () => { void Linking.openURL(CROSSINDIE_PRIVACY_URL).catch(() => Alert.alert("Could not open privacy notice", "Check your connection and try again.")); };
  return <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={{ padding: 20, gap: 16 }}>
    <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 24, lineHeight: 31, fontWeight: "600" }}>Discover other apps</Text>
    {!available ? <Text style={{ color: theme.muted, fontSize: 15, lineHeight: 23 }}>Partner promotions are not active in this version. Your missions and rewards are unchanged.</Text> : <>
      <Text style={{ color: theme.text, fontSize: 15, lineHeight: 23 }}>Optional advertisements from other independent developers. Viewing a promotion helps Rize earn placement in their apps. There are no coins or mission rewards for viewing or tapping ads.</Text>
      <Text style={{ color: theme.muted, fontSize: 14, lineHeight: 22 }}>When you load a promotion, CrossIndie receives the app’s public ID, platform, bundle ID, language and ad interactions. Its servers receive your IP address and say they keep a one-way hash for fraud prevention and frequency limits. This integration does not send your Rize account, email, goals, notes or media.</Text>
      <RiseButton variant="secondary" label="Read CrossIndie’s privacy notice" onPress={openPrivacy} />
      {!requested ? <RiseButton label="Load a partner promotion" onPress={() => { setUnavailable(false); setRequested(true); }} /> : <>
        <RiseButton variant="secondary" label="Stop partner promotions" onPress={() => setRequested(false)} />
        {unavailable ? <Text accessibilityLiveRegion="polite" style={{ color: theme.muted, fontSize: 14, lineHeight: 22 }}>No suitable promotion is available. You can continue using Rize.</Text> : focused ? <View style={{ alignItems: "center", paddingVertical: 16 }}><PromotionBoundary><CrossIndieBanner appId={configuredPromotionAppId!} category="mobile_app" format="card" packageName="com.riseapp13.riseapp" visible={focused} closeable onNoAd={() => setUnavailable(true)} onError={() => setUnavailable(true)} onAdLoaded={ad => { if (!acceptablePromotion(ad)) setUnavailable(true); }} /></PromotionBoundary></View> : null}
      </>}
    </>}
  </ScrollView>;
}
