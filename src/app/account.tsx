import { formatCanadianDate } from "../services/canadianEnglish";
import { MotionError } from "../components/motion";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { claimFoundingMembership, getCachedCurrentUser, getCurrentUser, getEmailVerificationStatus, warmAccountService, isApiConfigured, login, register, requestEmailVerification, RiseUser } from "../services/auth";
import { hasSavedProfile, hydrateProfileFromCloud } from "../services/personalization";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { setupDestination } from "../services/setupNavigation";
import { hasCompletedRequiredTour } from "../services/tourState";
import { consentRepository } from "../services/consentRepository";

export default function AccountScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const apiReady = isApiConfigured();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"create" | "login">(params.mode === "login" ? "login" : "create");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [foundingCode, setFoundingCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkingSession, setCheckingSession] = useState(apiReady);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [existingUser, setExistingUser] = useState<RiseUser | null>(null);
  const [foundingOpen, setFoundingOpen] = useState(false);
  const [emailDeliveryReady, setEmailDeliveryReady] = useState(false);
  const [serviceCompatible, setServiceCompatible] = useState<boolean | null>(null);
  const [usageAnalyticsOptIn, setUsageAnalyticsOptIn] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null);
  const [serviceWaking, setServiceWaking] = useState(false);
  const signupStartedAt = useRef(0);
  const submitLock = useRef(false);
  const emailInput = useRef<TextInput>(null);
  const passwordInput = useRef<TextInput>(null);

  useEffect(() => {
    signupStartedAt.current = Date.now();
    if (!apiReady) return;
    let active = true;
    void getCachedCurrentUser().then(user => {
      if (!active) return;
      setExistingUser(user);
      setCheckingSession(false);
      if (user) void getCurrentUser().then(refreshed => { if (active) setExistingUser(refreshed); }).catch(() => undefined);
    }).catch(() => { if (active) setCheckingSession(false); });
    void warmAccountService().then((value) => { if (!active) return; setFoundingOpen(value.founding_redemption_enabled); setEmailDeliveryReady(value.email_delivery_ready); setServiceCompatible(value.compatible); }).catch(() => { if (active) { setFoundingOpen(false); setEmailDeliveryReady(false); setServiceCompatible(false); } });
    return () => { active = false; };
  }, [apiReady]);
  useEffect(() => {
    if (!existingUser) return;
    void getEmailVerificationStatus().then(setEmailVerified).catch(() => setEmailVerified(null));
  }, [existingUser]);
  useEffect(() => {
    const waiting = busy || checkingSession;
    const timer = setTimeout(() => setServiceWaking(waiting), waiting ? 4_000 : 0);
    return () => clearTimeout(timer);
  }, [busy, checkingSession]);
  const retryService = async () => {
    if (busy) return;
    setServiceCompatible(null); setNotice("Checking the account service…");
    const value = await warmAccountService();
    setServiceCompatible(value.compatible); setEmailDeliveryReady(value.email_delivery_ready); setFoundingOpen(value.founding_redemption_enabled);
    setNotice(value.compatible ? "Account service is ready." : "The account service is unavailable or incompatible. Try again later.");
  };
  const valid = /.+@.+\..+/.test(email.trim()) && password.length >= (mode === "create" ? 10 : 1) && (mode === "login" || displayName.trim().length >= 2 && acceptedTerms);

  const continueSetup = async () => {
    try {
      const [saved, consent, toured] = await Promise.all([hasSavedProfile(), consentRepository.hasCurrentConsent(), hasCompletedRequiredTour()]);
      router.replace(setupDestination(saved, consent, toured) as never);
    } catch { setError("Couldn’t open your plan. Try Continue again."); }
  };

  const submit = async () => {
    if (!valid || busy || submitLock.current) return;
    submitLock.current = true;
    Keyboard.dismiss(); setBusy(true); setError(""); setNotice("");
    try {
      const registration = mode === "create" ? await register({ email, password, displayName, foundingCode: foundingOpen ? foundingCode : undefined, usageAnalyticsOptIn, signupElapsedSeconds: usageAnalyticsOptIn && signupStartedAt.current ? Math.min(3600, Math.max(0, Math.round((Date.now() - signupStartedAt.current) / 1000))) : undefined }) : null;
      if (registration) await consentRepository.save();
      const user = registration?.user ?? await login(email, password);
      setExistingUser(user);
      if (registration && !registration.verificationEmailSent) {
        setEmailVerified(false);
        setNotice("Your account is ready. You can retry email verification later from Account.");
      }
      if (mode === "login") await hydrateProfileFromCloud();
      await continueSetup();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "RISE could not complete sign in.");
    } finally { submitLock.current = false; setBusy(false); }
  };

  const claim = async () => {
    if (!foundingCode.trim() || busy) return;
    setBusy(true); setError(""); setNotice("");
    try { setExistingUser(await claimFoundingMembership(foundingCode)); setFoundingCode(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not claim founding access."); }
    finally { setBusy(false); }
  };

  const sendVerification = async () => {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try { setNotice(await requestEmailVerification()); }
    catch {
      setError("RISE could not deliver a verification message to this address right now. Your account is still saved and usable. Try again later or contact rise.app13@gmail.com.");
    }
    finally { setBusy(false); }
  };

  if (checkingSession) {
    return <View style={styles.loadingPage}><View style={styles.brandMark}><Text style={styles.brandLetter}>R</Text></View><ActivityIndicator color="#7DE2AD" /><Text style={styles.loadingText}>{serviceWaking ? "Waking the secure RISE service…" : "Getting your space ready…"}</Text>{serviceWaking ? <Text accessibilityLiveRegion="polite" style={styles.wakingText}>The secure service can take a moment after inactivity. Keep RISE open—your request is still active.</Text> : null}</View>;
  }

  if (existingUser) {
    return <View style={styles.page}><ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <BackButton /><Brand /><Text style={styles.eyebrow}>GOOD TO SEE YOU</Text><Text style={styles.title}>Ready to continue, {firstName(existingUser.display_name)}?</Text>
      <Text style={styles.subtitle}>Your plan is waiting. Pick up where you left off or explore a fresh skill.</Text>
      {emailVerified === false ? <View style={styles.verifyCard}><Text style={styles.verifyTitle}>Verify your email</Text><Text style={styles.verifyText}>{emailDeliveryReady ? `Confirm ${existingUser.email} so account recovery and important security messages reach the right person.` : "Verification delivery is temporarily unavailable while RISE completes its authenticated sender setup. Your account and plan are still saved."}</Text>{emailDeliveryReady ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => void sendVerification()} style={styles.secondaryButton}><Text style={styles.secondaryText}>{busy ? "Sending…" : "Send verification email"}</Text></Pressable> : <Text style={styles.verifySupport}>Need help? rise.app13@gmail.com</Text>}</View> : null}
      {existingUser.is_founding_member ? <View style={styles.founderCard}><View style={styles.founderTop}><Text style={styles.founderLabel}>FOUNDING MEMBER</Text><Text style={styles.founderBadge}>FIRST 60</Text></View><Text style={styles.founderTitle}>You helped RISE begin.</Text><Text style={styles.founderText}>Your complimentary founding year is connected to {existingUser.email}{existingUser.founding_expires_at ? ` until ${formatCanadianDate(new Date(existingUser.founding_expires_at))}` : ""}.</Text></View> : null}
      {foundingOpen && !existingUser.is_founding_member ? <View style={styles.founderCard}><Text style={styles.founderLabel}>WAITLIST MEMBER?</Text><Text style={styles.founderTitle}>Claim your founding year.</Text><Text style={styles.founderText}>Enter the code sent to {existingUser.email}. It works only for that email.</Text><TextInput accessibilityLabel="Founding member code" value={foundingCode} onChangeText={setFoundingCode} autoCapitalize="none" autoCorrect={false} placeholder="Your founding code" placeholderTextColor="#94A69D" style={styles.founderInput} /><Pressable accessibilityRole="button" disabled={!foundingCode.trim() || busy} onPress={() => void claim()} style={styles.secondaryButton}><Text style={styles.secondaryText}>{busy ? "Checking…" : "Claim founding access"}</Text></Pressable></View> : null}

      {notice ? <View accessibilityRole="alert" style={styles.noticeCard}><Text style={styles.noticeText}>{notice}</Text></View> : null}
      {error ? <MotionError key={error} style={styles.errorCard}><Text style={styles.errorText}>{error}</Text></MotionError> : null}
      <Pressable accessibilityRole="button" onPress={() => void continueSetup()} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}><Text style={styles.primaryText}>Continue my plan</Text><Text style={styles.buttonArrow}>→</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => router.push("/popular-skills" as never)} style={styles.secondaryButton}><Text style={styles.secondaryText}>Explore popular skills</Text></Pressable>
    </ScrollView></View>;
  }

  return <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <BackButton /><Brand /><Text style={styles.eyebrow}>{mode === "create" ? "LET’S GET STARTED" : "RISE"}</Text>
      <Text style={styles.title}>{mode === "create" ? "Create your account" : "Welcome back"}</Text>
      <Text style={styles.subtitle}>{mode === "create" ? "Then choose a goal and take a quick tour." : "Your saved plan is waiting."}</Text>
      {apiReady && serviceCompatible === false ? <Pressable accessibilityRole="button" onPress={() => void retryService()} style={styles.secondaryButton}><Text style={styles.secondaryText}>Retry account connection</Text></Pressable> : null}
      {!apiReady ? <View style={styles.importantCard}><Text style={styles.importantLabel}>IMPORTANT · ON-DEVICE MODE</Text><Text style={styles.importantTitle}>Account sign-in is temporarily unavailable.</Text><Text style={styles.importantText}>Please try again when the account service is available. Existing saved work stays on your device.</Text></View> : <>
        {serviceCompatible === false ? <View style={styles.importantCard}><Text style={styles.importantLabel}>SERVICE UPDATE PENDING</Text><Text style={styles.importantTitle}>Account delivery may be temporarily limited.</Text><Text style={styles.importantText}>Your on-device plan is safe. RISE is waiting for the current account service to finish deploying before verification email and feedback delivery can be confirmed.</Text></View> : null}
        <View style={styles.tabs} accessibilityRole="tablist">
          <Pressable accessibilityRole="tab" accessibilityState={{ selected: mode === "create" }} onPress={() => { setMode("create"); setError(""); }} style={[styles.tab, mode === "create" && styles.tabActive]}><Text style={[styles.tabText, mode === "create" && styles.tabTextActive]}>Create account</Text></Pressable>
          <Pressable accessibilityRole="tab" accessibilityState={{ selected: mode === "login" }} onPress={() => { setMode("login"); setError(""); }} style={[styles.tab, mode === "login" && styles.tabActive]}><Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>Sign in</Text></Pressable>
        </View>
        {mode === "create" ? <Field label="YOUR NAME" value={displayName} onChangeText={setDisplayName} placeholder="What should RISE call you?" maxLength={80} autoComplete="name" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => emailInput.current?.focus()} /> : null}
        <Field inputRef={emailInput} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordInput.current?.focus()} label="EMAIL" value={email} onChangeText={setEmail} placeholder="you@example.com" maxLength={320} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <Field inputRef={passwordInput} returnKeyType="go" onSubmitEditing={() => void submit()} label="PASSWORD" value={password} onChangeText={setPassword} placeholder={mode === "create" ? "At least 10 characters" : "Your password"} maxLength={128} secureTextEntry={!showPassword} autoCapitalize="none" autoComplete={mode === "create" ? "new-password" : "current-password"} accessory={<Pressable accessibilityRole="button" accessibilityLabel={showPassword ? "Hide password" : "Show password"} hitSlop={12} onPress={() => setShowPassword((value) => !value)}><Text style={styles.showText}>{showPassword ? "Hide" : "Show"}</Text></Pressable>} hint={mode === "create" ? "Use 10+ characters. Use a memorable phrase." : undefined} />
        {mode === "create" ? <View style={styles.requiredCard}><Text style={styles.requiredLabel}>REQUIRED</Text><Pressable accessibilityRole="checkbox" accessibilityState={{ checked: acceptedTerms }} onPress={() => setAcceptedTerms((value) => !value)} style={styles.consentRow}><Text style={styles.consentCheck}>{acceptedTerms ? "☑" : "☐"}</Text><View style={styles.consentCopy}><Text style={styles.consentTitle}>I am 13 or older and agree to the Terms</Text><Text style={styles.consentText}>I acknowledge the Privacy Policy and understand that RISE is an educational tool, not professional advice.</Text></View></Pressable><View style={styles.inlinePolicies}><Pressable accessibilityRole="link" onPress={() => router.push("/terms" as never)}><Text style={styles.inlinePolicyText}>Terms</Text></Pressable><Text style={styles.policyDot}>·</Text><Pressable accessibilityRole="link" onPress={() => router.push("/privacy" as never)}><Text style={styles.inlinePolicyText}>Privacy</Text></Pressable><Text style={styles.policyDot}>·</Text><Pressable accessibilityRole="link" onPress={() => router.push("/legal" as never)}><Text style={styles.inlinePolicyText}>Safety</Text></Pressable></View></View> : null}
        {mode === "create" ? <View style={styles.optionalCard}><Text style={styles.optionalLabel}>OPTIONAL</Text><Pressable accessibilityRole="checkbox" accessibilityState={{ checked: usageAnalyticsOptIn }} onPress={() => setUsageAnalyticsOptIn((value) => !value)} style={styles.consentRow}><Text style={styles.consentCheck}>{usageAnalyticsOptIn ? "☑" : "☐"}</Text><View style={styles.consentCopy}><Text style={styles.consentTitle}>Help improve RISE</Text><Text style={styles.consentText}>Let RISE analyse account-linked mission activity, signup and use time, and invite-share counts. You can turn this off in Settings.</Text></View></Pressable></View> : null}
        {mode === "create" && foundingOpen ? <View style={styles.founderCard}><Text style={styles.founderLabel}>FIRST 60 WAITLIST MEMBERS</Text><Text style={styles.founderTitle}>Claim your founding year.</Text><Text style={styles.founderText}>Use the one-time code sent privately to the same email address. Codes cannot be transferred or reused.</Text><TextInput accessibilityLabel="Founding member code" value={foundingCode} onChangeText={setFoundingCode} maxLength={128} autoCapitalize="none" autoCorrect={false} placeholder="Optional founding code" placeholderTextColor="#94A69D" style={styles.founderInput} returnKeyType="done" onSubmitEditing={() => Keyboard.dismiss()} /></View> : null}
        {error ? <MotionError key={error} style={styles.errorCard}><Text style={styles.errorText}>{error}</Text></MotionError> : null}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !valid || busy }} disabled={!valid || busy} onPress={() => void submit()} style={({ pressed }) => [styles.primaryButton, (!valid || busy) && styles.disabled, pressed && styles.pressed]}><Text style={styles.primaryText}>{busy ? mode === "create" ? "Creating your account…" : "Signing in…" : mode === "create" ? "Create my account" : "Sign in"}</Text>{!busy ? <Text style={styles.buttonArrow}>→</Text> : null}</Pressable>
        {busy && serviceWaking ? <Text accessibilityLiveRegion="polite" style={styles.wakingText}>The account service may be waking up. If creation times out, try signing in before registering again.</Text> : null}
        {mode === "login" ? <Pressable accessibilityRole="link" onPress={() => router.push("/recover" as never)} style={styles.policyLink}><Text style={styles.policyText}>Forgot your password?</Text></Pressable> : null}
      </>}

      {!apiReady ? <Text style={styles.guestHint}>Account setup is unavailable. Please try again later.</Text> : null}
      <View style={styles.policyLinks}><Pressable accessibilityRole="link" onPress={() => router.push("/privacy" as never)} style={styles.policyLink}><Text style={styles.policyText}>Privacy</Text></Pressable><Text style={styles.policyDot}>·</Text><Pressable accessibilityRole="link" onPress={() => router.push("/terms" as never)} style={styles.policyLink}><Text style={styles.policyText}>Terms</Text></Pressable><Text style={styles.policyDot}>·</Text><Pressable accessibilityRole="link" onPress={() => router.push("/legal" as never)} style={styles.policyLink}><Text style={styles.policyText}>Safety</Text></Pressable></View>
      <Text style={styles.legal}>No payment collected · Delete or export data in Settings</Text>
    </ScrollView>
  </KeyboardAvoidingView>;
}

function Brand() { return <View style={styles.brand}><View style={styles.brandMark}><Text style={styles.brandLetter}>R</Text></View><Text style={styles.logo}>RISE</Text></View>; }
function BackButton() { return <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.headerBack}><Text allowFontScaling={false} style={styles.headerBackText}>‹</Text></Pressable>; }
function firstName(name: string) { return name.trim().split(/\s+/)[0] || "there"; }

function Field(props: React.ComponentProps<typeof TextInput> & { label: string; hint?: string; accessory?: React.ReactNode; inputRef?: React.Ref<TextInput> }) {
  const { label, hint, accessory, inputRef, ...inputProps } = props;
  return <View style={styles.field}><Text style={styles.fieldLabel}>{label}</Text><View style={styles.inputShell}><TextInput ref={inputRef} returnKeyType="done" onSubmitEditing={() => Keyboard.dismiss()} {...inputProps} accessibilityLabel={label} placeholderTextColor="#94A69D" style={styles.input} />{accessory ? <View style={styles.accessory}>{accessory}</View> : null}</View>{hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}</View>;
}

const styles = StyleSheet.create({
  requiredCard:{backgroundColor:"#10241B",borderWidth:1,borderColor:"#4E8A6D",borderRadius:14,padding:14,marginBottom:12},requiredLabel:{color:"#7DE2AD",fontSize:10,fontWeight:"700",letterSpacing:1.4,marginBottom:9},optionalCard:{backgroundColor:"#121212",borderWidth:1,borderColor:"#345044",borderRadius:14,padding:14,marginBottom:18},optionalLabel:{color:"#9FE8BF",fontSize:10,fontWeight:"700",letterSpacing:1.4,marginBottom:9},consentRow:{flexDirection:"row",alignItems:"flex-start",gap:11},consentCheck:{color:"#7DE2AD",fontSize:23,lineHeight:26},consentCopy:{flex:1},consentTitle:{color:"#F1F7F3",fontSize:14,fontWeight:"800",lineHeight:19},consentText:{color:"#B8C7BF",fontSize:12,lineHeight:18,marginTop:4},inlinePolicies:{flexDirection:"row",alignItems:"center",justifyContent:"flex-end",gap:8,marginTop:8},inlinePolicyText:{minHeight:44,textAlignVertical:"center",paddingVertical:12,color:"#AEE8C8",fontSize:11,fontWeight:"800"},verifySupport:{color:"#7DE2AD",fontSize:12,fontWeight:"800",marginTop:10},
  page:{flex:1,backgroundColor:"#090909"},loadingPage:{flex:1,backgroundColor:"#090909",alignItems:"center",justifyContent:"center",gap:14,paddingHorizontal:30},loadingText:{color:"#92A49B",fontSize:13},wakingText:{color:"#AFC4B8",fontSize:11,lineHeight:17,textAlign:"center",marginTop:8,marginBottom:8},content:{width:"100%",maxWidth:560,alignSelf:"center",padding:24,paddingTop:16,paddingBottom:60},headerBack:{width:44,height:44,borderRadius:20,borderWidth:1,borderColor:"#29483B",alignItems:"center",justifyContent:"center",marginBottom:18},headerBackText:{color:"#7DE2AD",fontSize:28,marginTop:-4},brand:{flexDirection:"row",alignItems:"center",marginBottom:18},brandMark:{width:32,height:32,borderRadius:10,backgroundColor:"#7DE2AD",alignItems:"center",justifyContent:"center",marginBottom:0},brandLetter:{color:"#07110D",fontSize:16,fontWeight:"700"},logo:{color:"#F6F8F5",fontSize:16,fontWeight:"800",letterSpacing:3,marginLeft:10},beta:{borderWidth:1,borderColor:"#314039",borderRadius:6,paddingHorizontal:6,paddingVertical:3,marginLeft:8},betaText:{color:"#84968D",fontSize:8,fontWeight:"800",letterSpacing:.8},eyebrow:{color:"#7DE2AD",fontSize:10,fontWeight:"800",letterSpacing:1.5},title:{color:"#F6F8F5",fontSize:28,lineHeight:34,fontWeight:"700",letterSpacing:-.8,marginTop:11},subtitle:{color:"#C5D1CB",fontSize:15,lineHeight:23,fontWeight:"600",marginTop:12,marginBottom:18},tabs:{flexDirection:"row",backgroundColor:"#121212",borderWidth:1,borderColor:"#1F2D27",borderRadius:12,padding:4,marginBottom:22},tab:{flex:1,minHeight:42,borderRadius:9,alignItems:"center",justifyContent:"center"},tabActive:{backgroundColor:"#1B2C24"},tabText:{color:"#8FA198",fontSize:12,fontWeight:"700"},tabTextActive:{color:"#F2F8F4"},field:{marginBottom:17},fieldLabel:{color:"#D5E0DA",fontSize:11,fontWeight:"700",letterSpacing:.7,marginBottom:8},inputShell:{minHeight:54,borderRadius:12,borderWidth:1,borderColor:"#395046",backgroundColor:"#121212",flexDirection:"row",alignItems:"center"},input:{minHeight:52,color:"#F6F8F5",paddingHorizontal:15,fontSize:14,flex:1},accessory:{paddingRight:15},showText:{color:"#7DE2AD",fontSize:12,fontWeight:"800"},fieldHint:{color:"#A4B4AC",fontSize:11,fontWeight:"600",lineHeight:17,marginTop:7},importantCard:{backgroundColor:"#10241B",borderWidth:2,borderColor:"#4E8A6D",borderRadius:16,padding:18,marginBottom:20},importantLabel:{color:"#7DE2AD",fontSize:10,fontWeight:"700",letterSpacing:1.3},importantTitle:{color:"#F1FFF6",fontSize:18,lineHeight:23,fontWeight:"700",marginTop:8},importantText:{color:"#C5D9CD",fontSize:13,lineHeight:20,fontWeight:"600",marginTop:7},verifyCard:{backgroundColor:"#10241B",borderWidth:1,borderColor:"#315845",borderRadius:16,padding:17,marginBottom:18},verifyTitle:{color:"#E8FFF2",fontSize:16,fontWeight:"800"},verifyText:{color:"#A9C9B8",fontSize:12,lineHeight:18,marginTop:6},founderCard:{backgroundColor:"#17170F",borderWidth:1,borderColor:"#3B3923",borderRadius:16,padding:17,marginVertical:7,marginBottom:20},founderLockedCard:{backgroundColor:"#15170F",borderWidth:1,borderColor:"#514A2A",borderRadius:16,padding:17,marginVertical:8,marginBottom:20},lockedHeader:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},lockedBadge:{color:"#EAD47B",fontSize:9,fontWeight:"700",letterSpacing:1,borderWidth:1,borderColor:"#6A6035",borderRadius:6,paddingHorizontal:7,paddingVertical:4},founderTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},founderLabel:{color:"#F0D778",fontSize:10,fontWeight:"700",letterSpacing:1.2},founderBadge:{color:"#B9AA70",fontSize:9,fontWeight:"800"},founderTitle:{color:"#FFF9E8",fontSize:17,fontWeight:"800",marginTop:8},founderText:{color:"#D0C8AA",fontSize:12,lineHeight:19,fontWeight:"600",marginTop:6},founderInput:{height:48,borderRadius:11,borderWidth:1,borderColor:"#4A472E",backgroundColor:"#0C1511",color:"#F5FFF9",paddingHorizontal:13,fontSize:13,marginTop:13},noticeCard:{backgroundColor:"#10241B",borderWidth:1,borderColor:"#4E8A6D",borderRadius:12,padding:13,marginBottom:15},noticeText:{color:"#CFF4DE",fontSize:12,lineHeight:18,fontWeight:"700"},errorCard:{backgroundColor:"#241412",borderWidth:1,borderColor:"#5B302C",borderRadius:12,padding:13,marginBottom:15},errorText:{color:"#FFB5AA",fontSize:12,lineHeight:18,fontWeight:"600"},primaryButton:{minHeight:56,borderRadius:12,backgroundColor:"#7DE2AD",alignItems:"center",justifyContent:"center",flexDirection:"row",gap:10,marginTop:4},pressed:{opacity:.82,transform:[{scale:.995}]},disabled:{opacity:.36},primaryText:{color:"#07110D",fontSize:14,fontWeight:"700"},buttonArrow:{color:"#07110D",fontSize:18,fontWeight:"700"},secondaryButton:{minHeight:52,paddingVertical:12,borderRadius:12,borderWidth:1,borderColor:"#34483E",alignItems:"center",justifyContent:"center",marginTop:11},secondaryText:{color:"#E0EEE6",fontSize:13,fontWeight:"800"},guestHint:{color:"#A3B3AA",fontSize:11,lineHeight:17,fontWeight:"600",textAlign:"center",marginTop:10},guestHintStrong:{color:"#DFF8E9",fontWeight:"700"},policyLinks:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:9,marginTop:8},policyLink:{minHeight:46,alignItems:"center",justifyContent:"center"},policyText:{color:"#C1D8CB",fontSize:11,fontWeight:"800"},policyDot:{color:"#567064"},legal:{color:"#93A59B",fontSize:10,fontWeight:"600",lineHeight:16,textAlign:"center",marginTop:4},
});
