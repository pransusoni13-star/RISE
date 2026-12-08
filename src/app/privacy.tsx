import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import React from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LEGAL_IDENTITY_READY, OPERATOR_LEGAL_NAME, OPERATOR_MAILING_ADDRESS } from "../constants/legal";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "../constants/support";
import { useRiseAppearance } from "../services/appearance";

const UPDATED = "December 8, 2026";

export default function PrivacyScreen() {
  const { theme } = useRiseAppearance();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}><ScrollView style={[styles.page, { backgroundColor: theme.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={[styles.back, { borderColor: theme.controlBorder }]}>
        <Text allowFontScaling={false} style={[styles.backText, { color: theme.accent }]}>‹</Text>
      </Pressable>
      <Text style={[styles.eyebrow, { color: theme.accent }]}>RISE PRIVACY POLICY</Text>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>Privacy in plain language.</Text>
      <Text style={[styles.updated, { color: theme.muted }]}>Effective and last updated {UPDATED}</Text>
      <Text style={[styles.intro, { color: theme.text }]}>
        This policy explains how RISE: Daily Skill Missions handles information. It applies to the RISE mobile app, website, and account service.
      </Text>

      <Section title="Who is responsible">
        {LEGAL_IDENTITY_READY
          ? `${OPERATOR_LEGAL_NAME}, located at ${OPERATOR_MAILING_ADDRESS}, operates RISE and is responsible for the information described here. For privacy questions, access requests, complaints, or deletion help, email ${SUPPORT_EMAIL}. Do not send passwords, sign-in codes, or private proof files by email.`
          : `RISE is responsible for the information described here. For privacy questions, access requests, complaints, or deletion help, email ${SUPPORT_EMAIL}. Do not send passwords, sign-in codes, or private proof files by email. The operator’s verified legal name and mailing address must be configured before public App Store release.`}
      </Section>
      <Section title="Information kept on your device">
        Plans created before account setup was required, mission steps, written results, reflections, feedback copies, rewards, queued sync updates, and proof-file references are stored on your device. On iPhone, chosen proof media is copied into RISE’s private app storage so you can reopen it. Device backups may include app data according to your device and backup-provider settings. JSON exports include records and media references, not copies of the media files. Written results, reflections, proof photos and videos are not uploaded by RISE. Optional faith or belief preferences use protected device storage in the native app and session-only memory on the website.
      </Section>
      <Section title="Information processed for an account">
        If you create an account, RISE processes your email address, display name, a protected password hash, email-verification status, selected goals and skills, schedule preferences, mission and quiz activity, focused minutes, progress scores, membership status, and feedback you explicitly submit. This information is used to provide sign-in, account recovery, progress syncing, personalization, and support. If the service is temporarily unavailable, eligible profile and progress updates remain queued on your device and retry later.
      </Section>
      <Section title="Why RISE processes information">
        RISE processes required account and progress information to provide the service you request, keep accounts secure, respond to support, and comply with applicable law. Optional usage analytics requires your separate consent and remains off by default. RISE does not use proof files, reflections, or account information for targeted advertising.
      </Section>
      <Section title="Optional analytics and personal progress">
        Usage analytics is off by default. If you opt in, RISE analyses account-linked mission activity, signup duration, approximate foreground-use duration and invite-share counts so the operator can improve onboarding and missions. Turning it off removes past signup timing, app-session timing and invite-share events from the active account service. Ordinary account progress remains for syncing and is excluded from optional operator activity analytics when consent is off. Progress is self-reported; competitive rankings and new leaderboard enrollment are disabled in this release. Members who previously joined can remove that earlier consent in Your Progress.
      </Section>
      <Section title="Cookies and device storage">
        RISE uses browser or device storage for requested features such as sign-in, saved plans, consent and appearance. Unfinished goal setup, quizzes, project checklists, proof notes, feedback and tour steps can be saved locally as you edit. Sensitive focus preferences use protected device storage on iOS and session memory on the web. Saved media stays in the app’s private device storage; choosing a replacement may retain the earlier local file until you delete local data. It does not set advertising cookies or embed third-party video trackers in this release. Optional usage analytics remains off until you separately opt in. Read Cookies &amp; Device Storage for storage purposes, persistence and controls.
      </Section>
      <Section title="Permissions">
        RISE requests photo, camera, microphone, or notification access only when you use a related feature. You can deny or change these permissions in device settings. Notifications are optional on-device reminders and are not guaranteed to arrive.
      </Section>
      <Section title="Service providers and external links">
        Render hosts the account API; a configured PostgreSQL database stores account records; Resend or a configured authenticated SMTP provider delivers transactional account and feedback email; Vercel hosts the public website; Expo/EAS provides app builds and updates; and Apple provides TestFlight and App Store distribution. These providers may process service data and technical records in countries outside your province or country under their own infrastructure and contractual safeguards. YouTube, Google Maps, and other resources open outside RISE and follow their own privacy policies. RISE does not sell personal information or share it for cross-context behavioural advertising.
      </Section>
      <Section title="Optional partner promotions">
        Partner promotions are disabled by default. If Discover other apps is available in Settings, promotions load only after you choose to load one. CrossIndie then receives the app’s public publisher ID, platform, bundle ID, language and ad interactions. Its servers receive your IP address; its privacy notice says a one-way hash is used for fraud prevention and frequency limits. This integration does not send your RISE account, email, goals, notes, photos or videos to CrossIndie. You can stop promotions or leave the screen without losing missions or rewards. Read the provider’s current notice at https://crossindie.com/privacy before loading a promotion.
      </Section>
      <Section title="Security and retention">
        RISE uses short-lived access tokens, revocable refresh sessions, protected password hashes, input limits, and encrypted HTTPS connections in production. No service can promise absolute security. Account, progress, and submitted feedback records are kept while the account is active. Verification links expire after 24 hours, password-reset links after 30 minutes, access tokens within 15 minutes, and refresh sessions after the configured period of no more than 90 days. In-app account deletion removes the active account and associated active-service records. Infrastructure logs and encrypted backups may remain until each provider’s normal retention cycle completes. A limited record may be retained only where required for security or law.
      </Section>
      <Section title="Your choices">
        Settings lets you export local and synced account information, turn optional analytics on or off, delete local data, and delete your account. Signing out locks retained member data until the same account signs in again. A different account cannot take over that data; the original owner must sign in and explicitly clear it first. Exports can include private goals and reflections, so share them only with people or apps you trust. You may contact support to request access, correction, deletion, portability help, consent withdrawal, or to challenge RISE’s handling of your information. Withdrawing an optional choice does not block the core app. Rights vary by location and RISE will not discriminate for using a legal privacy right.
      </Section>
      <Section title="Privacy incidents and complaints">
        RISE investigates suspected privacy incidents, limits harm, preserves an incident record where required, and notifies affected people and regulators when applicable law requires it. Contact privacy support if you believe information was lost, accessed, or disclosed improperly. You may also complain to the privacy regulator in your location.
      </Section>
      <Section title="Age and safety">
        RISE is intended for people age 13 and older and is not offered in Apple’s Kids Category. It does not knowingly offer accounts to children who cannot provide valid consent in their region. A parent or guardian should contact support if they believe a child supplied information without appropriate consent.
      </Section>
      <Section title="Changes">
        RISE may update this policy when features, providers, or laws change. The effective date above will change, and material changes will be explained in the app or through another appropriate notice before they take effect.
      </Section>

      <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(SUPPORT_MAILTO).catch(() => Alert.alert("Email app unavailable", "Contact rise.app13@gmail.com from your email service."))} style={[styles.contactButton, { backgroundColor: theme.accent }]}>
        <Text style={[styles.contactText, { color: theme.accentInk }]}>Contact privacy support</Text>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={() => router.push("/privacy-choices" as never)} style={[styles.secondaryButton, { borderColor: theme.controlBorder }]}>
        <Text style={[styles.secondaryText, { color: theme.text }]}>Open Privacy Choices</Text>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={() => router.push("/cookies" as never)} style={[styles.secondaryButton, { borderColor: theme.controlBorder }]}>
        <Text style={[styles.secondaryText, { color: theme.text }]}>Cookies &amp; Device Storage</Text>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={() => router.push("/terms" as never)} style={[styles.secondaryButton, { borderColor: theme.controlBorder }]}>
        <Text style={[styles.secondaryText, { color: theme.text }]}>Read the Terms of Use</Text>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={() => router.push("/support" as never)} style={[styles.secondaryButton, { borderColor: theme.controlBorder }]}>
        <Text style={[styles.secondaryText, { color: theme.text }]}>Open Support Centre</Text>
      </Pressable>
    </ScrollView></SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { theme } = useRiseAppearance();
  return <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.controlBorder }]}><Text accessibilityRole="header" style={[styles.cardTitle, { color: theme.text }]}>{title}</Text><Text style={[styles.cardText, { color: theme.muted }]}>{children}</Text></View>;
}

const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:"#010807"},content:{width:"100%",maxWidth:760,alignSelf:"center",padding:22,paddingTop:45,paddingBottom:60},back:{width:44,height:44,borderRadius:21,borderWidth:1,borderColor:"#29483B",alignItems:"center",justifyContent:"center",marginBottom:25},backText:{color:"#7AF5B8",fontSize:30,marginTop:-4},
  eyebrow:{color:"#7AF5B8",fontSize:10,fontWeight:"900",letterSpacing:1.4},title:{color:"#F5FFF9",fontSize:38,lineHeight:44,fontWeight:"900",marginTop:9},updated:{color:"#7A9B8A",fontSize:11,lineHeight:17,marginTop:8},intro:{color:"#D4EBDD",fontSize:15,lineHeight:23,marginTop:18,marginBottom:24},
  card:{backgroundColor:"#071B16",borderRadius:17,borderWidth:1,borderColor:"#1E3A31",padding:17,marginBottom:11},cardTitle:{color:"#F5FFF9",fontSize:15,fontWeight:"900",marginBottom:7},cardText:{color:"#BBD8C8",fontSize:13,lineHeight:20},
  contactButton:{minHeight:56,paddingVertical:12,paddingHorizontal:16,borderRadius:28,backgroundColor:"#7AF5B8",alignItems:"center",justifyContent:"center",marginTop:12},contactText:{color:"#010807",fontSize:14,fontWeight:"900"},secondaryButton:{minHeight:54,paddingVertical:12,paddingHorizontal:16,borderRadius:27,borderWidth:1,borderColor:"#315845",alignItems:"center",justifyContent:"center",marginTop:10},secondaryText:{color:"#CFF7DF",fontSize:13,fontWeight:"900"},
});
