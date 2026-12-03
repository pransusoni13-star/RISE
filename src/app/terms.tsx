import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import React from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LAUNCH_JURISDICTION, LEGAL_IDENTITY_READY, OPERATOR_LEGAL_NAME, OPERATOR_MAILING_ADDRESS } from "../constants/legal";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "../constants/support";
import { useRiseAppearance } from "../services/appearance";

const UPDATED = "November 30, 2026";

export default function TermsScreen() {
  const { theme } = useRiseAppearance();
  return <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}><ScrollView style={[styles.page, { backgroundColor: theme.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={[styles.back, { borderColor: theme.controlBorder }]}><Text allowFontScaling={false} style={[styles.backText, { color: theme.accent }]}>‹</Text></Pressable>
    <Text style={[styles.eyebrow, { color: theme.accent }]}>RISE TERMS OF USE</Text>
    <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>Clear rules for using RISE.</Text>
    <Text style={[styles.updated, { color: theme.muted }]}>Effective and last updated {UPDATED}</Text>
    <Text style={[styles.intro, { color: theme.text }]}>These Terms govern use of RISE: Daily Skill Missions. By creating a plan or account, you agree to these Terms and acknowledge the Privacy Policy and Safety Disclosure.</Text>

    <Section title="Eligibility and accounts">You must be at least 13 and legally able to agree to these Terms. If local law requires parental permission at your age, a parent or guardian must provide it. Give accurate account information, protect your password and sign-in links, and tell support promptly about suspected unauthorized access.</Section>
    <Section title="What RISE provides">RISE is an educational self-improvement and planning tool. It suggests missions, quizzes, projects, reminders, and progress markers. It is not medical, mental-health, legal, financial, religious, employment, or other professional advice. Use qualified professionals for high-stakes decisions and stop any activity that is unsafe for you.</Section>
    <Section title="Your licence to use RISE">RISE gives you a personal, limited, revocable, non-exclusive, non-transferable licence to use the service for lawful personal purposes. You may not copy, sell, reverse engineer, disrupt, scrape, or misuse the service except where applicable law expressly permits it.</Section>
    <Section title="Your content and proof">You keep ownership of your reflections, projects, and proof. You give RISE only the limited permission needed to store and process information you deliberately sync or submit to operate the service and support you. Proof photos and videos stay on your device in this release. Submit only content you created or have permission to use; do not submit confidential or unlawful material.</Section>
    <Section title="Acceptable use">Do not use RISE to harm, harass, deceive, discriminate, break the law, invade privacy, infringe intellectual property, bypass security, distribute malware, or create dangerous instructions. RISE may restrict or end access needed to protect users, the service, or legal rights.</Section>
    <Section title="Availability and changes">The service may contain errors, change, pause, or stop. RISE does not promise uninterrupted availability, permanent storage, or compatibility with every device. Important data should be exported before deleting an account or leaving the service.</Section>
    <Section title="Rewards and payment">The current release is free and does not accept payment. XP, ranks, streaks, and RISE Coins are progress markers only, have no cash value, cannot be transferred, and do not guarantee any outcome. Any future paid feature will require separate price, renewal, cancellation, and store disclosures before purchase.</Section>
    <Section title="Refunds and purchase consent">This release charges no price, has no in-app purchases or subscriptions, and collects no payment-card details. There is no RISE payment to refund or recurring subscription to cancel. If you believe you were charged for RISE, check the merchant on your receipt and contact support. Purchases billed by Apple are handled through Apple’s purchase and refund process, subject to eligibility and applicable law. RISE will disclose any future price, renewal, cancellation and refund terms and obtain the required purchase confirmation before introducing payments. Nothing here waives mandatory consumer rights.</Section>
    <Section title="External services">Links to Apple, YouTube, Google Maps, and other services open products controlled by those providers. Their terms and privacy practices apply. A link does not mean RISE endorses or controls the external content.</Section>
    <Section title="Results and disclaimers">RISE does not guarantee income, employment, grades, health, audience growth, virality, retention, or any specific result. To the fullest extent permitted by applicable law, the service is provided “as is” and “as available.” Nothing in these Terms excludes a right or remedy that cannot legally be excluded.</Section>
    <Section title="Responsibility and liability">You are responsible for deciding whether a mission is safe, lawful, and suitable. To the fullest extent permitted by applicable law, RISE is not liable for indirect, incidental, special, consequential, or lost-profit damages arising from use of the service. This limitation does not apply where prohibited or to liability that cannot legally be limited.</Section>
    <Section title="Deletion and ending use">You can stop using RISE at any time. Settings lets you erase local data and, when signed in, request deletion of the account and active-service records. RISE may suspend access for serious misuse, security risk, or legal necessity. Provisions that logically survive termination—including ownership, disclaimers, and lawful limitations—remain effective.</Section>
    <Section title="Changes and applicable law">{LEGAL_IDENTITY_READY
      ? `Material changes will be identified in the app or through another appropriate notice before they take effect. These Terms are governed by the laws of ${LAUNCH_JURISDICTION}, while mandatory consumer and privacy protections in your location continue to apply. The service is operated by ${OPERATOR_LEGAL_NAME}, ${OPERATOR_MAILING_ADDRESS}.`
      : "Material changes will be identified in the app or through another appropriate notice before they take effect. Mandatory consumer and privacy protections in your location continue to apply. The verified operator identity, mailing address, and launch jurisdiction must be configured before public App Store release."}</Section>
    <Section title="Contact">Questions about these Terms can be sent to {SUPPORT_EMAIL}. Never email a password, verification token, or private proof file.</Section>

    <Pressable accessibilityRole="link" onPress={() => router.push("/privacy" as never)} style={[styles.secondaryButton, { borderColor: theme.controlBorder }]}><Text style={[styles.secondaryText, { color: theme.text }]}>Read the Privacy Policy</Text></Pressable>
    <Pressable accessibilityRole="link" onPress={() => router.push("/legal" as never)} style={[styles.secondaryButton, { borderColor: theme.controlBorder }]}><Text style={[styles.secondaryText, { color: theme.text }]}>Read the Safety Disclosure</Text></Pressable>
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(SUPPORT_MAILTO).catch(() => Alert.alert("Email app unavailable", "Contact rise.app13@gmail.com from your email service."))} style={[styles.contactButton, { backgroundColor: theme.accent }]}><Text style={[styles.contactText, { color: theme.accentInk }]}>Contact support</Text></Pressable>
  </ScrollView></SafeAreaView>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { theme } = useRiseAppearance();
  return <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.controlBorder }]}><Text accessibilityRole="header" style={[styles.cardTitle, { color: theme.text }]}>{title}</Text><Text style={[styles.cardText, { color: theme.muted }]}>{children}</Text></View>;
}

const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:"#010807"},content:{width:"100%",maxWidth:760,alignSelf:"center",padding:22,paddingTop:45,paddingBottom:60},back:{width:44,height:44,borderRadius:21,borderWidth:1,borderColor:"#29483B",alignItems:"center",justifyContent:"center",marginBottom:25},backText:{color:"#7AF5B8",fontSize:30,marginTop:-4},
  eyebrow:{color:"#7AF5B8",fontSize:10,fontWeight:"900",letterSpacing:1.4},title:{color:"#F5FFF9",fontSize:38,lineHeight:44,fontWeight:"900",marginTop:9},updated:{color:"#7A9B8A",fontSize:11,lineHeight:17,marginTop:8},intro:{color:"#D4EBDD",fontSize:15,lineHeight:23,marginTop:18,marginBottom:24},
  card:{backgroundColor:"#071B16",borderRadius:17,borderWidth:1,borderColor:"#1E3A31",padding:17,marginBottom:11},cardTitle:{color:"#F5FFF9",fontSize:15,fontWeight:"900",marginBottom:7},cardText:{color:"#BBD8C8",fontSize:13,lineHeight:20},
  contactButton:{minHeight:56,paddingVertical:12,paddingHorizontal:16,borderRadius:28,backgroundColor:"#7AF5B8",alignItems:"center",justifyContent:"center",marginTop:10},contactText:{color:"#010807",fontSize:14,fontWeight:"900"},secondaryButton:{minHeight:54,paddingVertical:12,paddingHorizontal:16,borderRadius:27,borderWidth:1,borderColor:"#315845",alignItems:"center",justifyContent:"center",marginTop:10},secondaryText:{color:"#CFF7DF",fontSize:13,fontWeight:"900"},
});
