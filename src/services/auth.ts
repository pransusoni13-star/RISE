import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { discardQueuedUsageAnalytics, getPendingSyncCount, listSyncOutbox, queueProfile, queueProgressEvent, removeSyncOutboxItem } from "./syncOutbox";
import { createSessionBoundary } from "./sessionBoundary";
import { createSerializedMutationQueue } from "./serializedMutations";

const API_URL = (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/$/, "");
export const EXPECTED_API_VERSION = "1.2.0";
const ACCESS_KEY = "RISE_AUTH_ACCESS";
const REFRESH_KEY = "RISE_AUTH_REFRESH";
const USER_KEY = "RISE_AUTH_USER";
const LOCAL_OWNER_KEY = "RISE_LOCAL_OWNER";

export type RiseUser = {
  id: string;
  email: string;
  display_name: string;
  is_founding_member: boolean;
  founding_expires_at: string | null;
};

type AuthResponse = {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  user: RiseUser;
  verification_email_sent?: boolean;
};

export type RegistrationResult = { user: RiseUser; verificationEmailSent: boolean };

export type CloudProfile = {
  selected_goals: string[];
  custom_goal: string;
  weekly_skill: string;
  focus_skills: string[];
  commitment: string;
  available_time: string;
  experience: string;
};

export type PopularSkill = {
  slug: string;
  name: string;
  category: string;
  description: string;
  default_goal: string;
  popularity_rank: number;
};

export type ProgressDashboard = {
  user: RiseUser;
  skills: { skill_slug: string; baseline_score: number | null; latest_score: number | null; improvement_points: number | null; missions_completed: number; minutes_logged: number }[];
  total_missions: number;
  total_minutes: number;
};

export type LeaderboardSnapshot = { opted_in: boolean; rank: number | null; participants: number; missions: number; period: "month"; period_start: string };

let webSession: AuthResponse | null = null;
let sessionSuspended = false;
const sessionBoundary = createSessionBoundary();
const serializeSession = createSerializedMutationQueue();
const sessionListeners = new Set<() => void>();
const activeRequests = new Set<AbortController>();
export function subscribeSessionChanges(listener: () => void) { sessionListeners.add(listener); return () => { sessionListeners.delete(listener); }; }
function notifySessionChanges() { for (const listener of sessionListeners) listener(); }
function invalidateSessionWork() { sessionSuspended = true; sessionBoundary.invalidate(); for (const controller of activeRequests) controller.abort(); notifySessionChanges(); }
function assertCurrentSession(generation: number) { if (!sessionBoundary.isCurrent(generation)) throw new Error("Your session changed. Please try again after signing in."); }

export async function isMemberDataLocked(): Promise<boolean> {
  const owner = await AsyncStorage.getItem(LOCAL_OWNER_KEY);
  if (!owner) return false;
  if (sessionSuspended) return true;
  const stored = await getStored(USER_KEY);
  try { return !stored || JSON.parse(stored).id !== owner; } catch { return true; }
}
let usageAnalyticsConsent = false;
let usageAnalyticsEnabledAt = 0;
let lastSuccessfulApiRequestAt = 0;
const API_WARM_WINDOW_MS = 10 * 60 * 1000;
const COLD_START_TIMEOUT_MS = 75_000;
const WARM_REQUEST_TIMEOUT_MS = 20_000;

function isSafeReleaseApiUrl(): boolean {
  try {
    const parsed = new URL(API_URL);
    const host = parsed.hostname.toLowerCase();
    return parsed.protocol === "https:" && host !== "localhost" && host !== "127.0.0.1" && !host.endsWith(".local") && !/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(host);
  } catch { return false; }
}

export const isApiConfigured = () => Boolean(API_URL) && (__DEV__ || isSafeReleaseApiUrl());

async function getStored(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    if (!webSession) return null;
    if (key === ACCESS_KEY) return webSession.access_token;
    if (key === REFRESH_KEY) return webSession.refresh_token;
    if (key === USER_KEY) return JSON.stringify(webSession.user);
    return null;
  }
  return SecureStore.getItemAsync(key);
}

async function storeSession(session: AuthResponse | null, generation = sessionBoundary.capture()): Promise<void> {
  return serializeSession(async () => {
  assertCurrentSession(generation);
  if (!session) { usageAnalyticsConsent = false; usageAnalyticsEnabledAt = 0; }
  if (Platform.OS === "web") {
    webSession = session;
    sessionSuspended = !session;
    notifySessionChanges();
    return;
  }
  if (!session) {
    await Promise.all([SecureStore.deleteItemAsync(ACCESS_KEY), SecureStore.deleteItemAsync(REFRESH_KEY), SecureStore.deleteItemAsync(USER_KEY)]);
    notifySessionChanges();
    return;
  }
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_KEY, session.access_token),
    SecureStore.setItemAsync(REFRESH_KEY, session.refresh_token),
    SecureStore.setItemAsync(USER_KEY, JSON.stringify(session.user)),
  ]);
  if (sessionBoundary.isCurrent(generation)) { sessionSuspended = false; notifySessionChanges(); }
  });
}

async function claimLocalDataForUser(userId: string): Promise<void> {
  const currentOwner = await AsyncStorage.getItem(LOCAL_OWNER_KEY);
  if (currentOwner && currentOwner !== userId) throw new Error("Private data belongs to another account on this device. Sign in to that account and clear its local data in Settings before switching. Your reflections and proof have not been removed.");
  await AsyncStorage.setItem(LOCAL_OWNER_KEY, userId);
}

function errorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "detail" in body && typeof body.detail === "string") return body.detail;
  return fallback;
}

class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function rawRequest<T>(path: string, init: RequestInit = {}, accessToken?: string | null): Promise<T> {
  if (!isApiConfigured()) throw new Error("RISE account service needs a public HTTPS API for this build.");
  const controller = new AbortController();
  activeRequests.add(controller);
  // Give a sleeping low-cost host time to wake, but fail a warm request quickly
  // enough for the member to retry instead of staring at a frozen screen.
  const isRecentlyWarm = Date.now() - lastSuccessfulApiRequestAt < API_WARM_WINDOW_MS;
  const timeout = setTimeout(() => controller.abort(), isRecentlyWarm ? WARM_REQUEST_TIMEOUT_MS : COLD_START_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}), ...init.headers },
      signal: controller.signal,
    });
    const body = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(errorMessage(body, `Request failed (${response.status})`), response.status);
    lastSuccessfulApiRequestAt = Date.now();
    return body as T;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error(isRecentlyWarm ? "RISE took too long to respond. If you were creating an account, try signing in before registering again." : "RISE could not wake the account service. Check your connection and try once more.");
    if (error instanceof TypeError) throw new Error("RISE could not connect. Check your internet connection and try again.");
    throw error;
  } finally {
    clearTimeout(timeout);
    activeRequests.delete(controller);
  }
}

let pendingRefresh: Promise<AuthResponse | null> | null = null;

async function refreshSession(): Promise<AuthResponse | null> {
  if (pendingRefresh) return pendingRefresh;
  const operation = performRefresh();
  pendingRefresh = operation;
  try { return await operation; }
  finally { if (pendingRefresh === operation) pendingRefresh = null; }
}

async function performRefresh(): Promise<AuthResponse | null> {
  const generation = sessionBoundary.capture();
  const refreshToken = await getStored(REFRESH_KEY);
  if (!refreshToken) return null;
  try {
    const session = await rawRequest<AuthResponse>("/auth/refresh", { method: "POST", body: JSON.stringify({ refresh_token: refreshToken }) });
    assertCurrentSession(generation);
    await storeSession(session, generation);
    return session;
  } catch (error) {
    // Temporary network failures must not erase a recoverable session.
    if (error instanceof ApiError && error.status === 401) {
      if (sessionBoundary.isCurrent(generation)) await storeSession(null, generation);
      return null;
    }
    throw error;
  }
}

async function authenticatedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const generation = sessionBoundary.capture();
  let accessToken = await getStored(ACCESS_KEY);
  assertCurrentSession(generation);
  if (!accessToken) throw new Error("Sign in to sync your RISE progress.");
  try {
    const result = await rawRequest<T>(path, init, accessToken);
    assertCurrentSession(generation);
    return result;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    assertCurrentSession(generation);
    const session = await refreshSession();
    if (!session) throw new ApiError("Your session expired. Sign in again.", 401);
    accessToken = session.access_token;
    assertCurrentSession(generation);
    return rawRequest<T>(path, init, accessToken);
  }
}

export async function register(input: { email: string; password: string; displayName: string; foundingCode?: string; signupElapsedSeconds?: number; usageAnalyticsOptIn?: boolean }): Promise<RegistrationResult> {
  invalidateSessionWork();
  const generation = sessionBoundary.capture();
  const session = await rawRequest<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify({ email: input.email.trim().toLowerCase(), password: input.password, display_name: input.displayName.trim(), founding_code: input.foundingCode?.trim() || null, signup_elapsed_seconds: input.usageAnalyticsOptIn ? input.signupElapsedSeconds ?? null : null, usage_analytics_opt_in: input.usageAnalyticsOptIn ?? false }) });
  assertCurrentSession(generation);
  await serializeSession(async () => { assertCurrentSession(generation); await claimLocalDataForUser(session.user.id); });
  await storeSession(session, generation);
  usageAnalyticsConsent = Boolean(input.usageAnalyticsOptIn);
  usageAnalyticsEnabledAt = usageAnalyticsConsent ? Date.now() : 0;
  return { user: session.user, verificationEmailSent: session.verification_email_sent === true };
}

export async function login(email: string, password: string): Promise<RiseUser> {
  invalidateSessionWork();
  const generation = sessionBoundary.capture();
  const session = await rawRequest<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify({ email: email.trim().toLowerCase(), password }) });
  usageAnalyticsConsent = false;
  usageAnalyticsEnabledAt = 0;
  assertCurrentSession(generation);
  await serializeSession(async () => { assertCurrentSession(generation); await claimLocalDataForUser(session.user.id); });
  await storeSession(session, generation);
  void getUsageAnalyticsConsent();
  return session.user;
}

export async function requestPasswordReset(email: string): Promise<string> {
  const result = await rawRequest<{ message: string }>("/auth/password-reset/request", { method: "POST", body: JSON.stringify({ email: email.trim().toLowerCase() }) });
  return result.message;
}

export async function confirmPasswordReset(token: string, newPassword: string): Promise<void> {
  await rawRequest("/auth/password-reset/confirm", { method: "POST", body: JSON.stringify({ token: token.trim(), new_password: newPassword }) });
}

export async function getEmailVerificationStatus(): Promise<boolean> {
  const result = await authenticatedRequest<{ verified: boolean }>("/users/me/email-verification");
  return result.verified;
}

export async function requestEmailVerification(): Promise<string> {
  const result = await authenticatedRequest<{ message: string }>("/users/me/email-verification", { method: "POST" });
  return result.message;
}

export async function confirmEmailVerification(token: string): Promise<void> {
  await rawRequest("/auth/email-verification/confirm", { method: "POST", body: JSON.stringify({ token: token.trim() }) });
}

/** Display-only cached identity; account APIs still authenticate every request. */
export async function getCachedCurrentUser(): Promise<RiseUser | null> {
  const generation = sessionBoundary.capture();
  if (await isMemberDataLocked()) return null;
  const stored = await getStored(USER_KEY);
  if (!stored || !sessionBoundary.isCurrent(generation)) return null;
  try {
    const user = JSON.parse(stored) as RiseUser;
    return typeof user.id === "string" && typeof user.email === "string" && typeof user.display_name === "string" ? user : null;
  } catch { return null; }
}

let warmingService: Promise<PublicApiConfig> | null = null;
let warmConfig: { value: PublicApiConfig; expiresAt: number } | null = null;
export function warmAccountService() {
  if (warmConfig && warmConfig.expiresAt > Date.now()) return Promise.resolve(warmConfig.value);
  if (!warmingService) warmingService = getPublicConfig().then(value => {
    if (value.compatible) warmConfig = { value, expiresAt: Date.now() + 120_000 };
    return value;
  }).finally(() => { warmingService = null; });
  return warmingService;
}

export async function getCurrentUser(): Promise<RiseUser | null> {
  const generation = sessionBoundary.capture();
  const stored = await getStored(USER_KEY);
  if (!sessionBoundary.isCurrent(generation)) return null;
  if (!stored) return null;
  try {
    const user = await authenticatedRequest<RiseUser>("/users/me");
    return user;
  } catch (error) {
    if (!sessionBoundary.isCurrent(generation)) return null;
    if (error instanceof ApiError && error.status === 401) return null;
    try { return JSON.parse(stored) as RiseUser; } catch { return null; }
  }
}

export async function logout(): Promise<void> {
  invalidateSessionWork();
  pendingRefresh = null;
  const generation = sessionBoundary.capture();
  const refreshToken = await getStored(REFRESH_KEY);
  const accessToken = await getStored(ACCESS_KEY);
  await storeSession(null, generation);
  if (refreshToken && API_URL) {
    await rawRequest("/auth/logout", { method: "POST", body: JSON.stringify({ refresh_token: refreshToken }) }, accessToken).catch(() => undefined);
  }
}

export async function deleteCloudAccount(): Promise<void> {
  await authenticatedRequest("/users/me", { method: "DELETE" });
  invalidateSessionWork();
  await storeSession(null);
}

export async function syncUserProfile(profile: { selectedGoals: string[]; customGoal: string; weeklySkill?: string; focusSkills?: string[]; commitment?: string; availableTime?: string; experience?: string }): Promise<void> {
  const generation = sessionBoundary.capture();
  if (!API_URL || !(await getStored(ACCESS_KEY))) return;
  const owner = await AsyncStorage.getItem(LOCAL_OWNER_KEY);
  assertCurrentSession(generation);
  if (!owner) return;
  await queueProfile({ selected_goals: profile.selectedGoals.slice(0, 64), custom_goal: profile.customGoal.slice(0, 200), weekly_skill: (profile.weeklySkill || "").slice(0, 100), focus_skills: (profile.focusSkills || []).slice(0, 3), commitment: profile.commitment || "Every 7 days", available_time: profile.availableTime || "30 minutes", experience: (profile.experience || "").slice(0, 160) }, owner);
  assertCurrentSession(generation);
  // The queue is durable before returning; a slow service must not block the local UI.
  void flushCloudSyncQueue().catch(() => undefined);
}

export async function getCloudProfile(): Promise<CloudProfile | null> {
  if (!API_URL || !(await getStored(ACCESS_KEY))) return null;
  return authenticatedRequest<CloudProfile | null>("/profiles/me");
}

export async function recordProgressEvent(event: { clientEventId: string; eventType: "skill_selected" | "mission_started" | "mission_completed" | "quiz_completed" | "reflection_completed" | "app_session" | "invite_shared"; skillSlug: string; value?: number; minutes?: number; metadata?: Record<string, unknown> }): Promise<void> {
  const generation = sessionBoundary.capture();
  if (!API_URL || !(await getStored(ACCESS_KEY))) return;
  const owner = await AsyncStorage.getItem(LOCAL_OWNER_KEY);
  assertCurrentSession(generation);
  if (!owner) return;
  await queueProgressEvent({ client_event_id: event.clientEventId.slice(0, 120), event_type: event.eventType, skill_slug: event.skillSlug.slice(0, 100), value: event.value || 0, minutes: event.minutes || 0, metadata: event.metadata || {} }, owner);
  assertCurrentSession(generation);
  // The queue is durable before returning; a slow service must not block the local UI.
  void flushCloudSyncQueue().catch(() => undefined);
}

let pendingOutboxFlush: Promise<{ synced: number; pending: number }> | null = null;

export async function flushCloudSyncQueue(): Promise<{ synced: number; pending: number }> {
  if (pendingOutboxFlush) return pendingOutboxFlush;
  const operation = performOutboxFlush();
  pendingOutboxFlush = operation;
  try { return await operation; }
  finally { if (pendingOutboxFlush === operation) pendingOutboxFlush = null; }
}

async function performOutboxFlush(): Promise<{ synced: number; pending: number }> {
  const generation = sessionBoundary.capture();
  if (!API_URL || !(await getStored(ACCESS_KEY))) return { synced: 0, pending: await getPendingSyncCount() };
  const owner = await AsyncStorage.getItem(LOCAL_OWNER_KEY);
  assertCurrentSession(generation);
  let synced = 0;
  for (const item of await listSyncOutbox()) {
    try {
      assertCurrentSession(generation);
      if (item.ownerId && item.ownerId !== owner) continue;
      if (item.kind === "profile") {
        await authenticatedRequest("/profiles/me", { method: "PUT", body: JSON.stringify(item.payload) });
      } else {
        await authenticatedRequest("/progress/events", { method: "POST", body: JSON.stringify(item.payload) });
      }
      assertCurrentSession(generation);
      await removeSyncOutboxItem(item.id, item);
      synced += 1;
    } catch (error) {
      // A terminally invalid event must not block later progress forever. A 403 is
      // expected when optional usage analytics has been disabled.
      if (error instanceof ApiError && item.kind === "event" && (error.status === 422 || (["app_session", "invite_shared"].includes(item.payload.event_type) && error.status === 403))) {
        assertCurrentSession(generation);
        await removeSyncOutboxItem(item.id, item);
        continue;
      }
      break;
    }
  }
  return { synced, pending: await getPendingSyncCount() };
}

export { getPendingSyncCount };

export async function getProgressDashboard(): Promise<ProgressDashboard | null> {
  if (!API_URL || !(await getStored(ACCESS_KEY))) return null;
  return authenticatedRequest<ProgressDashboard>("/users/me/dashboard");
}

export async function getCloudDataExport(): Promise<Record<string, unknown> | null> {
  if (!API_URL || !(await getStored(ACCESS_KEY))) return null;
  const generation = sessionBoundary.capture();
  let archive: Record<string, unknown> | null = null;
  for (let page = 0; page < 100; page += 1) {
    assertCurrentSession(generation);
    const chunk = await authenticatedRequest<Record<string, unknown>>(`/users/me/export?page=${page}`);
    if (!archive) archive = { ...chunk, skills: [], progress_events: [], product_feedback: [] };
    for (const key of ["skills", "progress_events", "product_feedback"]) {
      const records = chunk[key];
      if (Array.isArray(records)) (archive[key] as unknown[]).push(...records);
    }
    const pagination = chunk.pagination as { more?: boolean } | undefined;
    if (!pagination?.more) { delete archive.pagination; return archive; }
  }
  throw new Error("This archive needs an assisted export. Contact support for the complete file.");
}

export type FeedbackSubmissionResult = { received: boolean; emailNotified: boolean };

export async function submitProductFeedback(input: { clientFeedbackId: string; category: "idea" | "bug" | "confusing" | "mission" | "accessibility"; rating: 1 | 2 | 3 | 4 | 5; message: string; appVersion: string }): Promise<FeedbackSubmissionResult> {
  if (!API_URL || !(await getStored(ACCESS_KEY))) return { received: false, emailNotified: false };
  const result = await authenticatedRequest<{ received: boolean; email_notified: boolean }>("/feedback", { method: "POST", body: JSON.stringify({ client_feedback_id: input.clientFeedbackId.slice(0, 120), category: input.category, rating: input.rating, message: input.message.slice(0, 1000), app_version: input.appVersion.slice(0, 24) }) });
  return { received: result.received, emailNotified: result.email_notified };
}

export type PublicApiConfig = {
  apiVersion: string | null;
  compatible: boolean;
  founding_redemption_enabled: boolean;
  email_delivery_ready: boolean;
};

const unavailablePublicConfig = (): PublicApiConfig => ({
  apiVersion: null,
  compatible: false,
  founding_redemption_enabled: false,
  email_delivery_ready: false,
});

export async function getPublicConfig(): Promise<PublicApiConfig> {
  if (!API_URL) return unavailablePublicConfig();
  try {
    const config = await rawRequest<{ api_version?: string; founding_redemption_enabled?: boolean; email_delivery_ready?: boolean }>("/config/public");
    const apiVersion = typeof config.api_version === "string" ? config.api_version : null;
    return {
      apiVersion,
      compatible: apiVersion === EXPECTED_API_VERSION,
      founding_redemption_enabled: config.founding_redemption_enabled === true,
      email_delivery_ready: apiVersion === EXPECTED_API_VERSION && config.email_delivery_ready === true,
    };
  } catch {
    return unavailablePublicConfig();
  }
}

export async function claimFoundingMembership(code: string): Promise<RiseUser> {
  const generation = sessionBoundary.capture();
  const user = await authenticatedRequest<RiseUser>("/users/me/founding-claim", { method: "POST", body: JSON.stringify({ founding_code: code.trim() }) });
  await serializeSession(async () => {
    assertCurrentSession(generation);
    if (Platform.OS === "web" && webSession) webSession = { ...webSession, user };
    else if (Platform.OS !== "web") await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  });
  return user;
}

export async function getLeaderboard(): Promise<LeaderboardSnapshot | null> {
  if (!API_URL || !(await getStored(ACCESS_KEY))) return null;
  return authenticatedRequest("/users/me/leaderboard");
}

export async function setLeaderboardOptIn(optIn: boolean): Promise<LeaderboardSnapshot> {
  return authenticatedRequest("/users/me/leaderboard", { method: optIn ? "PUT" : "DELETE" });
}

export const isUsageAnalyticsEnabled = () => usageAnalyticsConsent;
export const getUsageAnalyticsEnabledAt = () => usageAnalyticsEnabledAt;

export async function getUsageAnalyticsConsent(): Promise<boolean> {
  const generation = sessionBoundary.capture();
  if (!API_URL || !(await getStored(ACCESS_KEY))) { usageAnalyticsConsent = false; return false; }
  try {
    const result = await authenticatedRequest<{ opted_in: boolean }>("/users/me/usage-analytics");
    assertCurrentSession(generation);
    if (result.opted_in && !usageAnalyticsConsent) usageAnalyticsEnabledAt = Date.now();
    usageAnalyticsConsent = result.opted_in;
    return usageAnalyticsConsent;
  } catch { if (sessionBoundary.isCurrent(generation)) usageAnalyticsConsent = false; return false; }
}

export async function setUsageAnalyticsConsent(optIn: boolean): Promise<boolean> {
  const result = await authenticatedRequest<{ opted_in: boolean }>("/users/me/usage-analytics", { method: optIn ? "PUT" : "DELETE" });
  if (result.opted_in && !usageAnalyticsConsent) usageAnalyticsEnabledAt = Date.now();
  usageAnalyticsConsent = result.opted_in;
  if (!result.opted_in) await discardQueuedUsageAnalytics();
  return usageAnalyticsConsent;
}

const FALLBACK_SKILLS: PopularSkill[] = [
  { slug: "react-native", name: "React Native", category: "Career", description: "Build useful mobile apps with guided practice.", default_goal: "software-engineer", popularity_rank: 1 },
  { slug: "youtube-storytelling", name: "YouTube Storytelling", category: "Creator", description: "Create stronger hooks, stories, and retention.", default_goal: "youtube", popularity_rank: 2 },
  { slug: "barbering-fades", name: "Barbering Fades", category: "Trade", description: "Practise consultation, blending, and finish quality.", default_goal: "barbering", popularity_rank: 3 },
  { slug: "strength-basics", name: "Strength Basics", category: "Fitness", description: "Build safe form, recovery, and progression.", default_goal: "fitness", popularity_rank: 4 },
  { slug: "graphic-design", name: "Graphic Design", category: "Creative", description: "Learn hierarchy, type, colour, layout, and critique.", default_goal: "graphic-design", popularity_rank: 5 },
  { slug: "focus-habits", name: "Focus & Habits", category: "Personal", description: "Create a repeatable system for attention and follow-through.", default_goal: "personal", popularity_rank: 6 },
];

export async function getPopularSkills(): Promise<PopularSkill[]> {
  if (!API_URL) return FALLBACK_SKILLS;
  try { return await rawRequest<PopularSkill[]>("/skills/popular"); } catch { return FALLBACK_SKILLS; }
}


// Read-only generation guards for private draft work crossing async boundaries.
export const capturePrivateDataSession = () => sessionBoundary.capture();
export const isPrivateDataSessionCurrent = (generation: ReturnType<typeof sessionBoundary.capture>) => sessionBoundary.isCurrent(generation);
