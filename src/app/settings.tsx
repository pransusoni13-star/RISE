import { configuredPromotionAppId } from "../services/crossPromotion";
import React, { useEffect, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { loadProfile, RiseProfile } from "../services/personalization";
import { createRiseDataExport, deleteAllRiseData } from "../services/localData";
import { deleteCloudAccount, EXPECTED_API_VERSION, flushCloudSyncQueue, getCloudDataExport, getCurrentUser, getPendingSyncCount, getPublicConfig, getUsageAnalyticsConsent, logout, PublicApiConfig, recordProgressEvent, RiseUser, setUsageAnalyticsConsent } from "../services/auth";
import { cancelDailyReminder, getReminderState, ReminderState, ReminderTime, setDailyReminders } from "../services/reminders";
import { RiseAppearanceMode, useRiseAppearance } from "../services/appearance";
import { buildRiseInviteMessage } from "../services/shareRise";
import { applyDownloadedRiseUpdate, checkAndDownloadRiseUpdate, getRiseReleaseInfo } from "../services/appUpdates";

export default function SettingsScreen() {
  const { mode, setMode, theme } = useRiseAppearance();
  const releaseInfo = getRiseReleaseInfo();
  const [profile, setProfile] = useState<RiseProfile | null>(null);
  const [user, setUser] = useState<RiseUser | null>(null);
  const [usageAnalyticsOptIn, setUsageAnalyticsOptIn] = useState(false);
  const [reminder, setReminder] = useState<ReminderState>({ enabled: false, time: "20:00", times: ["20:00"], permission: "unavailable" });
  const [selectedReminderTimes, setSelectedReminderTimes] = useState<ReminderTime[]>(["20:00"]);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("RISE checks automatically when the app opens. You can also check now.");
  const [pendingSync, setPendingSync] = useState(0);
  const [syncBusy, setSyncBusy] = useState(false);
  const [serviceStatus, setServiceStatus] = useState<PublicApiConfig | null>(null);
  useEffect(() => { void loadProfile().then(setProfile).catch(() => Alert.alert("Plan could not be opened", "Your saved plan has not been changed. Reopen Settings to try again before changing your plan.")); }, []);
  useEffect(() => { void getCurrentUser().then(setUser); void getUsageAnalyticsConsent().then(setUsageAnalyticsOptIn); }, []);
  useEffect(() => { void getReminderState().then((saved) => { setReminder(saved); setSelectedReminderTimes(saved.times); }); }, []);
  useEffect(() => { void getPendingSyncCount().then(setPendingSync).catch(() => Alert.alert("Sync queue needs another try", "Your queued records have not been replaced. Reopen Settings or export your local data before retrying.")); }, []);
  useEffect(() => { void getPublicConfig().then(setServiceStatus); }, []);

  const retrySync = async () => {
    if (syncBusy) return;
    setSyncBusy(true);
    try {
      const result = await flushCloudSyncQueue();
      setPendingSync(result.pending);
      Alert.alert(result.pending ? "Some progress is still waiting" : "Progress is synced", result.pending ? "RISE kept the remaining updates safely on this phone and will retry when the service is available." : "Your queued profile and progress updates reached your account.");
    } finally { setSyncBusy(false); }
  };

  const saveReminders = async (enabled: boolean) => {
    if (reminderBusy) return;
    setReminderBusy(true);
    try {
      const next = await setDailyReminders(enabled, selectedReminderTimes);
      setReminder(next);
      setSelectedReminderTimes(next.times);
      if (enabled && !next.enabled && next.permission === "denied") {
        Alert.alert("Notifications are off", "Allow RISE notifications in your phone settings to receive daily check-ins. Your mission is still available in the app.");
      }
    } catch {
      Alert.alert("Reminder not saved", "Your previous reminder was not changed. Please try again.");
      setReminder(await getReminderState());
    } finally { setReminderBusy(false); }
  };

  const toggleReminderTime = (time: ReminderTime) => {
    if (reminderBusy) return;
    setSelectedReminderTimes((current) => current.includes(time)
      ? current.filter((value) => value !== time)
      : current.length < 3 ? [...current, time] : current);
  };

  const checkForAppUpdate = async () => {
    if (updateBusy) return;
    setUpdateBusy(true);
    setUpdateMessage("Checking for the newest RISE update…");
    try {
      const result = await checkAndDownloadRiseUpdate();
      if (result.status === "unavailable") {
        setUpdateMessage("Manual update checks work in an installed App Store or TestFlight build. Development and web previews update through their normal refresh.");
      } else if (result.status === "current") {
        setUpdateMessage("You already have the newest compatible RISE update.");
      } else {
        setUpdateMessage("The newest update is downloaded and ready.");
        Alert.alert("RISE update ready", "Restart now to use the newest update. Your saved plan and progress will stay in place.", [
          { text: "Later", style: "cancel" },
          { text: "Restart RISE", onPress: () => {
            void applyDownloadedRiseUpdate().catch(() => Alert.alert("Couldn’t restart RISE", "Your current version is still open. Close and reopen RISE to apply the downloaded update."));
          } },
        ]);
      }
    } catch {
      setUpdateMessage("RISE could not check right now. Your current version still works; check your connection and try again.");
    } finally { setUpdateBusy(false); }
  };

  const toggleUsageAnalytics = async () => {
    try { setUsageAnalyticsOptIn(await setUsageAnalyticsConsent(!usageAnalyticsOptIn)); }
    catch { Alert.alert("Could not update privacy choice", "Check your connection and try again."); }
  };

  const exportLocalData = async () => {
    try {
      const [local, synced] = await Promise.all([createRiseDataExport(), getCloudDataExport()]);
      const snapshot = { exportedAt: new Date().toISOString(), local, synced };
      await Share.share({
        title: "My RISE data",
        message: JSON.stringify(snapshot, null, 2),
      });
    } catch (error) {
      Alert.alert("Could not export data", error instanceof Error ? error.message : "Your saved RISE data was not changed. Please try again.");
    }
  };

  const inviteSomeone = async () => {
    try {
      const result = await Share.share({ title: "Try RISE", message: buildRiseInviteMessage() });
      if (result.action === Share.sharedAction && user && usageAnalyticsOptIn) {
        const now = Date.now();
        void recordProgressEvent({ clientEventId: `invite:${now}`, eventType: "invite_shared", skillSlug: "app" }).catch(() => undefined);
      }
    } catch {
      Alert.alert("Could not open sharing", "No message was sent. Please try again.");
    }
  };

  const deleteLocalAccount = () => Alert.alert(
    "Delete local RISE data?",
    `This permanently removes every RISE goal, mission, proof reference, reflection, badge, coin, preference, consent, and saved feedback item from this device.${user ? " You will also be signed out here. Your server account and synced records will remain unless you choose Delete Account Everywhere." : ""}`,
    [
      { text: "Cancel", style: "cancel" },
      { text: "Delete Everything", style: "destructive", onPress: async () => {
        try {
          await cancelDailyReminder();
          await deleteAllRiseData();
          if (user) await logout();
          setProfile(null);
          setUser(null);
          Alert.alert("Local RISE data deleted", user ? "Your on-device data was removed and you were signed out. Your server account still exists." : "Your on-device profile and progress were removed.", [{ text: "Start Over", onPress: () => { router.dismissAll(); router.replace("/" as never); } }]);
        } catch {
          Alert.alert("Could not finish deleting data", "Some local records may remain. Restart RISE, use Delete My RISE Data again, and verify that onboarding starts cleanly.");
        }
      } },
    ],
  );

  const deleteEverywhere = () => Alert.alert("Delete your RISE account?", "This permanently removes the server account and this device's RISE data. This cannot be undone.", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete Account", style: "destructive", onPress: async () => {
      try { await deleteCloudAccount(); await cancelDailyReminder(); await deleteAllRiseData(); router.dismissAll(); router.replace("/" as never); }
      catch { Alert.alert("Could not finish account deletion", "Check your connection and try again. Your account may still exist until the server confirms deletion."); }
    } },
  ]);

  return <ScrollView style={[styles.page, { backgroundColor: theme.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={[styles.back, { borderColor: theme.border }]}><Text style={[styles.backText, { color: theme.accent }]}>‹</Text></Pressable>
    <Text style={[styles.eyebrow, { color: theme.accent }]}>YOUR RISE</Text>
    <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
    <Text style={[styles.subtitle, { color: theme.muted }]}>Your plan, privacy, and on-device data in one place.</Text>

    <Text style={[styles.section, { color: theme.muted }]}>APPEARANCE</Text>
    <View style={[styles.planCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.cardTitle, { color: theme.text }]}>Choose how RISE looks</Text>
      <Text style={[styles.cardText, { color: theme.muted }]}>Your choice is saved on this device and applies immediately.</Text>
      <View style={styles.appearanceRow}>{(["dark", "light"] as RiseAppearanceMode[]).map((value) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: mode === value }} onPress={() => void setMode(value)} style={[styles.appearanceChoice, { borderColor: theme.border, backgroundColor: theme.background }, mode === value && { backgroundColor: theme.accent, borderColor: theme.accent }]}><Text style={[styles.appearanceText, { color: theme.text }, mode === value && { color: theme.accentInk }]}>{value === "dark" ? "Dark" : "Light"}</Text></Pressable>)}</View>
    </View>

    <View style={[styles.statusCard, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }]}>
      <View style={[styles.statusDot, pendingSync > 0 && styles.statusDotWaiting]} /><View style={styles.body}><Text style={[styles.cardTitle, { color: theme.text }]}>{user ? pendingSync > 0 ? `${pendingSync} update${pendingSync === 1 ? "" : "s"} waiting to sync` : "Account progress is synced" : "Private on-device mode"}</Text><Text style={[styles.cardText, { color: theme.muted }]}>{user ? pendingSync > 0 ? "Your work is safe on this phone. RISE retries automatically when the service is reachable." : "Goals, selected skills, mission completion, and quiz scores can sync. Proof files and reflections stay on this device." : "Sign in to sync skill and progress metadata. Proof photos and videos remain on this device."}</Text>{user && pendingSync > 0 ? <Pressable accessibilityRole="button" accessibilityState={{ disabled: syncBusy }} disabled={syncBusy} onPress={() => void retrySync()}><Text style={[styles.reminderLink, { color: theme.accent }]}>{syncBusy ? "Trying…" : "Try sync now"}</Text></Pressable> : null}</View>
    </View>
    <View style={[styles.serviceCard, { backgroundColor: theme.surface, borderColor: serviceStatus?.compatible ? theme.border : "#6A5730" }]}>
      <Text style={[styles.cardTitle, { color: theme.text }]}>{serviceStatus === null ? "Checking RISE service…" : serviceStatus.compatible ? "RISE service is current" : "RISE service update required"}</Text>
      <Text style={[styles.cardText, { color: theme.muted }]}>{serviceStatus === null ? "Your plan stays available while this check finishes." : serviceStatus.compatible ? `API ${serviceStatus.apiVersion} is connected${serviceStatus.email_delivery_ready ? " and private email delivery is ready." : ", but authenticated email delivery still needs setup."}` : `This app expects API ${EXPECTED_API_VERSION}; the connected service ${serviceStatus.apiVersion ? `reports ${serviceStatus.apiVersion}` : "did not report a compatible version"}. Your on-device plan remains safe.`}</Text>
    </View>

    <View style={[styles.planCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.cardTitle, { color: theme.text }]}>App update</Text>
      <Text style={[styles.cardText, { color: theme.muted }]}>{updateMessage}</Text>
      <Text style={[styles.releaseText, { color: theme.muted }]}>Version {releaseInfo.version} · build {releaseInfo.build} · {releaseInfo.channel}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: updateBusy }} disabled={updateBusy} onPress={() => void checkForAppUpdate()} style={[styles.primaryButton, { backgroundColor: theme.accent }]}><Text style={[styles.primaryButtonText, { color: theme.accentInk }]}>{updateBusy ? "Checking…" : "Check for updates"}</Text></Pressable>
    </View>

    <Text style={[styles.section, { color: theme.muted }]}>MY PERSONAL PLAN</Text>
    <View style={[styles.planCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.planLabel, { color: theme.muted }]}>DIRECTION</Text><Text style={[styles.planValue, { color: theme.text }]}>{profile?.customGoal || "Personal growth"}</Text>
      <Text style={[styles.planLabel, { color: theme.muted }]}>THREE-SKILL STACK</Text><Text style={[styles.planValue, { color: theme.text }]}>{profile?.focusSkills?.join(" · ") || profile?.weeklySkill || "Not chosen"}</Text>
      <Text style={[styles.planLabel, { color: theme.muted }]}>PACE</Text><Text style={[styles.planValue, { color: theme.text }]}>{profile?.availableTime || "30 minutes"} · {profile?.commitment || "Every 7 days"}</Text>
    </View>
    <Row title="Change direction and skills" text="Rebuild your personal mission cycle" onPress={() => router.push("/goals" as any)} />
    <Row title="Change available time" text="Choose 10, 20, 30, or 60 minutes" onPress={() => router.push({ pathname: "/schedule", params: {
      goals: JSON.stringify(profile?.selectedGoals || ["personal"]),
      customGoal: profile?.customGoal || "Personal growth",
      weeklySkill: profile?.weeklySkill || "Foundations",
      focusSkills: JSON.stringify(profile?.focusSkills || []),
      skillStartDate: profile?.skillStartDate,
      commitment: profile?.commitment,
      experience: profile?.experience,
      availableTime: profile?.availableTime,
    } } as any)} />

    <Text style={[styles.section, { color: theme.muted }]}>HELP & CONTROL</Text>
    {configuredPromotionAppId ? <Row title="Discover other apps" text="Optional partner advertisements, loaded only when you choose" onPress={() => router.push("/discover" as never)} /> : null}
    <Row title="Take the RISE Tour" text="See where everything is and jump directly to each feature" onPress={() => router.push("/tour" as any)} />
    <View style={[styles.planCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.cardTitle, { color: theme.text }]}>Daily check-in</Text>
      <Text style={[styles.cardText, { color: theme.muted }]}>{reminder.permission === "unavailable" ? "On the web, check in on Today. Phone reminders are available in the iOS and Android app." : reminder.enabled ? `On at ${reminder.times.join(", ")}. Tap a notification to open Today's mission.` : "Off. Choose a time and turn on a gentle phone reminder."}</Text>
      {reminder.permission !== "unavailable" ? <>
        <View style={styles.timeRow}>{(["08:00", "12:00", "18:00", "20:00"] as ReminderTime[]).map((time) => { const selected = selectedReminderTimes.includes(time); const atLimit = !selected && selectedReminderTimes.length >= 3; return <Pressable key={time} accessibilityRole="checkbox" accessibilityState={{ checked: selected, disabled: reminderBusy || atLimit }} accessibilityLabel={atLimit ? `Maximum three reminders selected; ${time} is unavailable` : `${selected ? "Remove" : "Add"} ${time} reminder`} onPress={() => toggleReminderTime(time)} disabled={reminderBusy || atLimit} style={[styles.timeChoice, { borderColor: theme.border }, selected && { backgroundColor: theme.accent, borderColor: theme.accent }, atLimit && styles.disabledButton]}><Text style={[styles.timeText, { color: selected ? theme.accentInk : theme.text }]}>{time}</Text></Pressable>; })}</View>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: reminderBusy || selectedReminderTimes.length === 0 }} disabled={reminderBusy || selectedReminderTimes.length === 0} onPress={() => void saveReminders(true)} style={[styles.primaryButton, { backgroundColor: theme.accent }, (reminderBusy || selectedReminderTimes.length === 0) && styles.disabledButton]}><Text style={[styles.primaryButtonText, { color: theme.accentInk }]}>{reminderBusy ? "Saving…" : reminder.enabled ? "Save reminder times" : "Turn reminders on"}</Text></Pressable>
        {reminder.enabled ? <Pressable accessibilityRole="button" onPress={() => void saveReminders(false)} disabled={reminderBusy}><Text style={[styles.reminderLink, { color: theme.accent }]}>Turn reminders off</Text></Pressable> : null}
        {reminder.permission === "denied" ? <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()}><Text style={styles.reminderLink}>Open phone notification settings</Text></Pressable> : null}
      </> : null}
      <Text style={[styles.cardText, { color: theme.muted }]}>Choose one to three times, then save. Focus modes and phone settings can delay or silence reminders.</Text>
    </View>
    {user ? <Row title={`Share improvement analytics: ${usageAnalyticsOptIn ? "On" : "Off"}`} text="Optional. Turning off excludes you from operator reports and deletes past usage-time and signup-time records; your own mission progress stays." onPress={() => void toggleUsageAnalytics()} /> : null}
    {user ? <><Row title="Synced Improvement" text="Quiz baselines, completed missions, and focused minutes" onPress={() => router.push("/account-progress" as any)} /><Row title="Sign Out" text={`Signed in as ${user.email}`} onPress={() => void logout().then(() => router.replace("/account" as never))} /></> : <Row title="Create or Sign In" text="Sync skills and improvement across devices" onPress={() => router.push("/account" as any)} />}
    <Row title="Popular Skill Quick Starts" text="Begin a proven starter path in one tap" onPress={() => router.push("/popular-skills" as any)} />
    <Row title="RISE Rewards" text="See your coin balance and honest reward rules" onPress={() => router.push("/rewards" as any)} />
    <Row title="Feedback & Improvements" text="Send a private bug report, idea, or confusing moment to RISE" onPress={() => router.push("/feedback" as any)} />
    <Row title="Invite Someone to RISE" text="Share only the public RISE page—never your goal, proof, or progress" onPress={() => void inviteSomeone()} />
    <Row title="Export My RISE Data" text="Review or save a portable copy through an app you choose" onPress={() => void exportLocalData()} />
    <Row title="Help Centre" text="Proof, safety, privacy, and trusted resources" onPress={() => router.push("/help" as any)} />
    <Row title="Privacy Policy" text="What RISE collects, why, providers, retention, and your rights" onPress={() => router.push("/privacy" as any)} />
    <Row title="Privacy Choices" text="Export, delete, opt out, permissions, and privacy support" onPress={() => router.push("/privacy-choices" as any)} />
    <Row title="Terms of Use" text="Service rules, ownership, acceptable use, and limits" onPress={() => router.push("/terms" as any)} />
    <Row title="Safety Disclosure" text="Proof limits, professional-advice limits, and safe use" onPress={() => router.push("/legal" as any)} />
    <Pressable accessibilityRole="button" accessibilityLabel="Delete all RISE data" onPress={deleteLocalAccount} style={({ pressed }) => [styles.deleteRow, pressed && { opacity: 0.7 }]}><View style={styles.body}><Text style={styles.deleteTitle}>Delete My RISE Data</Text><Text style={styles.cardText}>Permanently erase this on-device profile and start over</Text></View><Text style={styles.deleteArrow}>›</Text></Pressable>
    {user ? <Pressable accessibilityRole="button" accessibilityLabel="Delete RISE account and data" onPress={deleteEverywhere} style={({ pressed }) => [styles.deleteRow, pressed && { opacity: 0.7 }]}><View style={styles.body}><Text style={styles.deleteTitle}>Delete Account Everywhere</Text><Text style={styles.cardText}>Remove the server account and local RISE data</Text></View><Text style={styles.deleteArrow}>›</Text></Pressable> : null}

    <View style={styles.note}><Text style={styles.noteTitle}>Your proof stays yours</Text><Text style={styles.noteText}>Account sync sends progress metadata—not attached proof files. Exporting or inviting opens your device share sheet; RISE does not choose or contact a recipient. The invite contains only the public RISE page. No paid subscription is active in this release.</Text></View>
  </ScrollView>;
}

function Row({ title, text, onPress }: { title: string; text: string; onPress: () => void }) {
  const { theme } = useRiseAppearance();
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, { backgroundColor: theme.surface, borderColor: theme.border }, pressed && { opacity: 0.7 }]}><View style={styles.body}><Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text><Text style={[styles.cardText, { color: theme.muted }]}>{text}</Text></View><Text style={[styles.arrow, { color: theme.accent }]}>›</Text></Pressable>;
}

const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:"#010807"},content:{padding:22,paddingTop:45,paddingBottom:55},back:{width:42,height:42,borderRadius:21,borderWidth:1,borderColor:"#29483B",alignItems:"center",justifyContent:"center",marginBottom:24},backText:{color:"#7AF5B8",fontSize:30,marginTop:-4},eyebrow:{color:"#7AF5B8",fontSize:10,fontWeight:"900",letterSpacing:1.4},title:{color:"#F5FFF9",fontSize:38,fontWeight:"900",marginTop:8},subtitle:{color:"#BBD8C8",fontSize:15,lineHeight:22,marginTop:8,marginBottom:22},
  statusCard:{flexDirection:"row",backgroundColor:"rgba(122,245,184,0.08)",borderWidth:1,borderColor:"rgba(122,245,184,0.25)",borderRadius:18,padding:16,marginBottom:10},serviceCard:{borderWidth:1,borderRadius:18,padding:16,marginBottom:24},statusDot:{width:10,height:10,borderRadius:5,backgroundColor:"#7AF5B8",marginTop:5,marginRight:11},statusDotWaiting:{backgroundColor:"#FFCF70"},body:{flex:1},cardTitle:{color:"#F5FFF9",fontSize:14,fontWeight:"900"},cardText:{color:"#9FC3AF",fontSize:12,lineHeight:18,marginTop:4},section:{color:"#8FB6A2",fontSize:10,fontWeight:"900",letterSpacing:1.3,marginTop:8,marginBottom:10},planCard:{backgroundColor:"#071B16",borderRadius:18,borderWidth:1,borderColor:"#1E3A31",padding:16,marginBottom:10},planLabel:{color:"#6F9883",fontSize:9,fontWeight:"900",letterSpacing:1.1,marginTop:9},planValue:{color:"#E8F8EF",fontSize:13,lineHeight:19,fontWeight:"800",marginTop:4},row:{minHeight:70,flexDirection:"row",alignItems:"center",backgroundColor:"#071B16",borderRadius:17,borderWidth:1,borderColor:"#1E3A31",padding:15,marginBottom:9},arrow:{color:"#7AF5B8",fontSize:24,marginLeft:10},note:{backgroundColor:"#0D2F22",borderRadius:17,padding:16,marginTop:17},noteTitle:{color:"#FFCF70",fontSize:13,fontWeight:"900"},noteText:{color:"#DFFDEE",fontSize:12,lineHeight:19,marginTop:6},
  deleteRow:{minHeight:70,flexDirection:"row",alignItems:"center",backgroundColor:"rgba(120,35,35,0.12)",borderRadius:17,borderWidth:1,borderColor:"#603F3C",padding:15,marginBottom:9},deleteTitle:{color:"#FFB4A8",fontSize:14,fontWeight:"900"},deleteArrow:{color:"#FFB4A8",fontSize:24,marginLeft:10},
  timeRow:{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:14,marginBottom:8},timeChoice:{paddingHorizontal:12,paddingVertical:10,borderRadius:12,borderWidth:1,borderColor:"#315544"},timeChoiceSelected:{backgroundColor:"#1A6B45",borderColor:"#7AF5B8"},timeText:{color:"#F5FFF9",fontWeight:"800",fontSize:12},reminderLink:{color:"#7AF5B8",fontWeight:"800",fontSize:13,marginTop:7,marginBottom:7},
  appearanceRow:{flexDirection:"row",gap:10,marginTop:14},appearanceChoice:{flex:1,minHeight:46,borderRadius:14,borderWidth:1,alignItems:"center",justifyContent:"center"},appearanceText:{fontSize:14,fontWeight:"900"},
  primaryButton:{minHeight:48,borderRadius:14,alignItems:"center",justifyContent:"center",paddingHorizontal:16,marginTop:12},primaryButtonText:{fontSize:14,fontWeight:"900"},disabledButton:{opacity:0.45},releaseText:{fontSize:10,fontWeight:"700",marginTop:8},
});
