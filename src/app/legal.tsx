import { SafeAreaView } from "react-native-safe-area-context";
import React from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { deleteAllRiseData } from "../services/localData";
import { cancelDailyReminder } from "../services/reminders";
import { LAUNCH_JURISDICTION, LEGAL_IDENTITY_READY, OPERATOR_LEGAL_NAME, OPERATOR_MAILING_ADDRESS } from "../constants/legal";
import { SUPPORT_EMAIL } from "../constants/support";
import { logout } from "../services/auth";
import { useRiseAppearance } from "../services/appearance";

export default function LegalScreen() {
  const { theme } = useRiseAppearance();
  const deleteLocalData = () => Alert.alert(
    "Delete all RISE data?",
    "This permanently removes your goals, missions, proof references, XP, coins, and preferences from this device and signs out this device. A server account, if any, remains until you choose Delete Account Everywhere in Settings.",
    [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        try {
          await cancelDailyReminder();
          await deleteAllRiseData();
          await logout();
          Alert.alert("Local data deleted", "RISE removed its saved data and signed out this device. A server account, if any, still exists.", [{ text: "Start over", onPress: () => router.replace("/" as any) }]);
        } catch {
          Alert.alert("Could not finish deleting data", "Some local records may remain. Restart RISE, try deletion again, and verify that onboarding starts cleanly.");
        }
      } },
    ]
  );

  return <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}><ScrollView style={[styles.page, { backgroundColor: theme.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={[styles.back, { borderColor: theme.border }]}><Text style={[styles.backText, { color: theme.accent }]}>‹</Text></Pressable>
    <Text style={[styles.eyebrow, { color: theme.accent }]}>RISE • SAFETY DISCLOSURE</Text>
    <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>Use RISE safely.</Text>
    <Text style={[styles.updated, { color: theme.muted }]}>Safety disclosure version November 16, 2026 • this supplements, but does not replace, the Privacy Policy and Terms of Use</Text>

    <Section title="What RISE stores">
      RISE stores your plan, mission state, reflections, rewards, and proof references on this device. If you create an account, the service also stores your email, display name, protected password hash, selected goals and skills, mission and quiz events, focused minutes, and founding-member status so progress can sync. RISE does not upload the attached proof photo or video in this release.
    </Section>
    <Section title="Photos, camera, and video">
      RISE asks for access only after you choose an upload or camera action. The selected local file URI and proof type are stored so the app can remember completion. Do not attach private information you do not want retained on this device.
    </Section>
    <Section title="Daily reminders">
      Phone reminders are optional and scheduled on your device after you choose a time and grant notification permission. Their text does not reveal your goal or proof. You can turn them off in Settings. Browser check-ins appear only while using the website; RISE does not send remote push notifications in this release.
    </Section>
    <Section title="What proof review means">
      The main task flow lets you confirm completed steps and save your win without a note or attachment. This is a self-reported record, not independent verification of ability. If you choose the optional photo/video flow, RISE also checks attachment metadata, explanation and reflection format. Those checks do not authenticate the media or replace human review. Notes, written results and attached media stay on this device and are not included in progress sync.
    </Section>
    <Section title="Optional faith and belief preferences">
      If you choose the Faith & Spirituality path, RISE can remember the tradition and personal guidance words you voluntarily enter. This sensitive preference uses device-protected storage in the native app and session-only memory on the website. It is optional, is not used for advertising, and can be deleted with the control below. If you tap a spiritual video search, the selected tradition and mission topic are sent to YouTube; your private guidance words are not included in that search.
    </Section>
    <Section title="External resources">
      YouTube and Google Maps links are supporting resources. Opening them leaves RISE and is governed by that provider’s terms and privacy practices. RISE does not claim ownership of third-party content.
    </Section>
    <Section title="Wellness, fitness, finance, and learning">
      Missions are educational and motivational suggestions, not medical, legal, financial, or professional advice. Stop any activity that feels unsafe and use qualified professionals for high-stakes decisions.
    </Section>
    <Section title="Your work">
      You keep ownership of the work and proof you create. Only submit material you created or have permission to use. Do not upload confidential, copyrighted, or identifying content without authorization.
    </Section>
    <Section title="Acceptable use">
      Do not use RISE to harm, harass, deceive, discriminate, break a law, violate another person’s privacy, or create dangerous instructions. You are responsible for checking that a mission is safe and lawful in your location.
    </Section>
    <Section title="Rewards and results">
      XP and RISE Coins are in-app progress markers with no cash value. RISE cannot promise employment, income, grades, health outcomes, audience growth, or any other specific result.
    </Section>
    <Section title="Account usage and optional comparison">
      If you create an account, RISE records chosen skills, mission and quiz events, and focused minutes so your own progress can sync. Sharing that activity with the operator’s improvement report, plus signup time and approximate foreground app-use duration, is optional and off by default. You can turn it off in Settings; you leave operator reports and past timing records are removed, while your own mission history remains. Reports never include proof files, written results or reflection text. Competitive rankings and new leaderboard enrollment are disabled because progress is self-reported. You can remove a previously saved ranking preference in Your Progress.
    </Section>
    <Section title="Feedback and offline sync">
      Signed-in members can explicitly send a feedback note, category, rating, app version, and account email to the RISE service. The service stores the submission and sends a notification to the private RISE support inbox so the team can respond; a copy also remains on the device. Guest feedback stays on the device and is not opened in another app. Feedback notifications do not include proof files, reflections, passwords, or analytics. When account progress cannot reach the service, RISE keeps a bounded on-device queue and retries later. Proof files and reflection text are not placed in that sync queue.
    </Section>
    <Section title="Payments, subscriptions, and refunds">
      RISE does not currently sell subscriptions or accept payments. No screen in this version starts billing or automatic renewal. Any future paid version must show exact pricing and terms, use the applicable store purchase system, support restoration and cancellation, and publish promotion and refund rules. RISE Coins have no monetary value.
    </Section>
    <Section title="Cookies, analytics, and email">
      The current native app does not set advertising cookies, include an analytics SDK, or send marketing email. A cookie banner or unsubscribe link would be misleading today. If the future website or app adds non-essential cookies, analytics, advertising, or email marketing, RISE must add the required notice, consent, and opt-out controls before enabling them.
    </Section>
    <Section title="Operator and contact details">
      {LEGAL_IDENTITY_READY
        ? `${OPERATOR_LEGAL_NAME}, ${OPERATOR_MAILING_ADDRESS}, operates RISE from ${LAUNCH_JURISDICTION}. For support, privacy questions, or a deletion problem, contact ${SUPPORT_EMAIL}. Never send passwords or sign-in codes.`
        : `For support, privacy questions, or a deletion problem, contact ${SUPPORT_EMAIL}. Never send passwords or sign-in codes. The verified operator identity, mailing address, and launch jurisdiction must be configured before public App Store release.`}
    </Section>
    <Section title="Age and family safety">
      RISE is intended for people age 13 and older and is not offered in the App Store Kids Category. It does not include verified parental consent. Distribution to children would require age-appropriate notices, high-privacy defaults, parental controls where required, and a formal child-safety assessment.
    </Section>
    <Section title="Your choices">
      You can deny camera or photo permission and change it in device Settings. Settings lets you export a readable copy of local and synced records through your device share sheet. You can delete local data, and signed-in users can delete their server account and local data from Settings without contacting support. Email-verification links are single-use and expire after 24 hours. Password-reset links are single-use, expire after 30 minutes, and revoke refresh sessions when used. Existing access tokens expire within 15 minutes.
    </Section>
    <Pressable accessibilityRole="button" style={[styles.deleteButton, { borderColor: theme.mode === "dark" ? "#8B4D49" : "#B9564D" }]} onPress={deleteLocalData}><Text style={[styles.deleteText, { color: theme.mode === "dark" ? "#FFB4A8" : "#8F221B" }]}>Delete all local RISE data</Text></Pressable>
    <Pressable accessibilityRole="button" style={[styles.helpButton, { backgroundColor: theme.surfaceStrong }]} onPress={() => router.push("/help" as any)}><Text style={[styles.helpText, { color: theme.accent }]}>Open Help Center →</Text></Pressable>
    <Pressable accessibilityRole="link" style={[styles.policyButton, { borderColor: theme.border }]} onPress={() => router.push("/privacy" as any)}><Text style={[styles.policyText, { color: theme.text }]}>Read the Privacy Policy →</Text></Pressable>
    <Pressable accessibilityRole="link" style={[styles.policyButton, { borderColor: theme.border }]} onPress={() => router.push("/terms" as any)}><Text style={[styles.policyText, { color: theme.text }]}>Read the Terms of Use →</Text></Pressable>
    {!LEGAL_IDENTITY_READY ? <View style={[styles.notice, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }]}>
      <Text style={[styles.noticeTitle, { color: theme.accent }]}>Release readiness notice</Text>
      <Text style={[styles.noticeText, { color: theme.text }]}>The operator identity and launch jurisdiction are not configured. Public App Store submission is blocked until they are supplied and the final policies are reviewed for the launch countries and audience.</Text>
    </View> : null}
  </ScrollView></SafeAreaView>;
}

function Section({ title, children }: { title: string; children: string }) {
  const { theme } = useRiseAppearance();
  return <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}><Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text><Text style={[styles.cardText, { color: theme.muted }]}>{children}</Text></View>;
}

const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:"#010807"},content:{padding:22,paddingTop:45,paddingBottom:50},back:{width:40,height:40,borderRadius:20,borderWidth:1,borderColor:"#29483B",alignItems:"center",justifyContent:"center",marginBottom:25},backText:{color:"#7AF5B8",fontSize:28,marginTop:-4},
  eyebrow:{color:"#7AF5B8",fontSize:10,fontWeight:"900",letterSpacing:1.4},title:{color:"#F5FFF9",fontSize:38,fontWeight:"900",marginTop:9},updated:{color:"#7A9B8A",fontSize:11,lineHeight:17,marginTop:8,marginBottom:24},
  card:{backgroundColor:"#071B16",borderRadius:17,borderWidth:1,borderColor:"#1E3A31",padding:16,marginBottom:11},cardTitle:{color:"#F5FFF9",fontSize:15,fontWeight:"900",marginBottom:7},cardText:{color:"#BBD8C8",fontSize:13,lineHeight:20},
  notice:{backgroundColor:"rgba(122,245,184,0.08)",borderRadius:17,borderWidth:1,borderColor:"rgba(122,245,184,0.22)",padding:16,marginTop:8},noticeTitle:{color:"#7AF5B8",fontSize:14,fontWeight:"900",marginBottom:6},noticeText:{color:"#DFFDEE",fontSize:12,lineHeight:19},
  deleteButton:{height:52,borderRadius:26,borderWidth:1,borderColor:"#8B4D49",alignItems:"center",justifyContent:"center",marginTop:10},deleteText:{color:"#FFB4A8",fontSize:13,fontWeight:"900"},
  helpButton:{height:52,borderRadius:26,backgroundColor:"#11382B",alignItems:"center",justifyContent:"center",marginTop:10,marginBottom:12},helpText:{color:"#7AF5B8",fontSize:13,fontWeight:"900"},
  policyButton:{height:52,borderRadius:26,borderWidth:1,borderColor:"#315845",alignItems:"center",justifyContent:"center",marginBottom:12},policyText:{color:"#D5F7E3",fontSize:13,fontWeight:"900"},
});
