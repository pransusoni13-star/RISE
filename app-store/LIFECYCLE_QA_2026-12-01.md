# RISE lifecycle audit — December 1, 2026

This is a code review and automated regression audit. Physical-device tests below have not been performed. The direct request to fix the app authorized implementation, superseding the pasted proposal-only instruction. No native run, call, screenshot, or three-day result was fabricated.

## Initial map

- Activity: AppState, plus web visibilitychange/pagehide/pageshow, now share `src/services/appActivity.ts`. Inactive flushes pending edits and pauses video; it never logs out or clears forms. Foreground resumes sync and refreshes Today/Learn.
- Existing persistence: profile, mission records, rewards, feedback, consent, appearance, reminders and sync outbox. Native credentials use SecureStore; web credentials use session memory. Evidence files stay on the device.
- Previously memory-only, now drafted: quick setup, legacy Goals/Focus, evidence selections/summary/attestations, project checklist/reflection, feedback, quiz answers/current question, tour position. Focus preferences use protected native storage or web session memory.
- Intentionally transient: passwords/reset credentials, request locks/errors, expanded panels, incomplete native recordings and video playhead. Selected forms/routes restore; the entire navigation stack does not.
- Background work: no guaranteed background uploader, purchases, or background-task entitlement. Local writes need acknowledgement; queued profile/events retry in foreground. The last unacknowledged edit can still be lost on sudden termination.
- Media: expo-video native controls with foreground-only playback; expo-image-picker owns camera capture and permission UI. No custom audio recorder, PiP, or independent audio interruption delegate.

## Five urgent fixes implemented

1. Persist meaningful edits immediately and retain completed picker files before cache eviction.
2. Reject stale account/deletion writes; drain file copies before deletion and retain ownership until protected storage clears.
3. Restore bounded quiz state; derive scores from answers while canonical completion/reward validation stays authoritative.
4. Pause video on interruption; refresh local-day/mission state on return without resetting forms.
5. Add native app-switcher/credential capture protection and deduplicate verification/reminder handling. Native behavior remains an acceptance gate.

## Evidence locations

The symbols below identify the exact implementation for each case; case evidence expands them to source line numbers.

| Key | File and symbol |
|---|---|
| A | `src/services/appActivity.ts` — subscribeAppActivity |
| D | `src/services/formDrafts.ts` — formDrafts.save, pauseFormDraftWrites |
| H | `src/services/useFormDraft.ts` — usePreventRemove, flush |
| F | `src/services/focusDrafts.ts` — focusDrafts |
| M | `src/services/draftMedia.ts` — retainDraftMissionMedia |
| V | `src/components/evidence-preview.tsx` — VideoEvidence |
| C | `src/app/proof.tsx` — captureProof, acceptPickedAsset |
| R | `src/app/_layout.tsx` — foreground analytics/sync effect |
| P | `src/components/privacy-protection.tsx` — PrivacyProtection |
| N | `src/services/reminders.ts` — initializeReminderNavigation |
| Q | `src/services/quizDraft.ts` — readQuizDraft |
| S | `src/services/draftResume.ts` — draftResumeRoute |
| O | `src/services/auth.ts` — isMemberDataLocked, request timeouts |
| T | `src/services/useLocalDay.ts` — useLocalDay |
| X | `src/services/localData.ts` — deleteAllRiseData |

## All 25 scenarios

PASS below can mean an absent-feature scope pass; it never means a physical test was run. Severity describes the risk if the behavior fails.

| # / scenario | Status / severity | Finding, user-visible behavior and fix | Evidence | Exact iPhone test |
|---|---|---|---|---|
| 1. Call mid-checkout | PASS, Low — no purchases | No StoreKit/card/paid checkout exists. Coins are practice rewards. Existing serialized/idempotent rewards are retained; no fictional payment handling added. | `src/services/missionCompletion.ts:162`, `src/services/rewards.ts:40` | Inspect Rewards: no purchase. Receive a call mid-mission; return, finish twice and confirm one reward. Payment interruption is out of scope. |
| 2. Battery dies mid-save | NEEDS DEVICE TEST, High | Memory-only drafts fixed through per-edit writes. Prior acknowledged records survive modeled failures; no atomic guarantee across files/keys or for the newest unacknowledged edit. Failure shows retry instead of success. | `src/services/formDrafts.ts:50`, `src/services/useFormDraft.ts:58`, `src/services/draftMedia.ts:6` | Save distinctive text; wait for Saved, background and stop using Xcode, relaunch/compare. Repeat during Saving and check prior data/reward count. This approximates process death, not actual power loss. |
| 3. App switch mid-upload | NEEDS DEVICE TEST, High | Evidence is local, not a server upload. Completed picker results now copy privately; stale copies are rejected. Profile/event outbox retries separately. | `src/services/draftMedia.ts:6`, `src/services/syncOutbox.ts:9` | Select a supported video, switch to Mail during copy, return, relaunch and play. Retry submission twice; confirm one completion/reward. Repeat offline. |
| 4. Copy 2FA code | NEEDS DEVICE TEST, Medium | Email links, no SMS/authenticator boxes. Live route survives normal switching; killed-app credentials require re-entry. Duplicate verification execution/token cleanup fixed. | `src/app/verify-email.tsx:8`, `src/app/recover.tsx:8` | Begin recovery, open Mail, return. Open valid/expired/reused links. Confirm one result and usable sign-in navigation. No SMS autofill claim. |
| 5. Lock mid-video | NEEDS DEVICE TEST, High | Playback now pauses on inactive/background and stays paused after return. OS camera may cancel an incomplete recording. | `src/components/evidence-preview.tsx:20`, `src/app/proof.tsx:253` | Play evidence, lock/unlock; check silence, position and manual Play. Repeat while recording; cancellation must retain typed draft. |
| 6. Face ID failure | PASS, Low — no biometric gate | No Face ID integration or usage prompt. Password/recovery remains available; protected-storage errors do not invent biometric fallback. | `src/app/account.tsx:12`, `src/app/recover.tsx:8` | Confirm no Face ID request. Lock/unlock and use password recovery. Future biometric login requires separate lockout/cancel tests. |
| 7. Low Power Mode | NEEDS DEVICE TEST, Medium | Sync starts in foreground. Analytics timers stop outside active state; loading pulses are bounded. No dependency on background refresh for core saves. | `src/app/_layout.tsx:95`, `src/components/motion.tsx:6` | Enable Low Power, disable Background Refresh, queue progress offline, reconnect/open. Confirm responsiveness and one eventual sync. |
| 8. Alarm while recording | NEEDS DEVICE TEST, High | Capture belongs to OS picker; partial native recording recovery cannot be promised. Locks release in finally; canceled capture retains written fields. | `src/app/proof.tsx:253`, `src/services/draftMedia.ts:6` | Set one-minute alarm, record, dismiss alarm and return. Inspect result duration/playback, retry/cancel. Repeat call/Siri. Record actual partial-recording behavior. |
| 9. Control Center | NEEDS DEVICE TEST, Medium | Inactive does not clear auth/forms. Pending saves flush, video pauses, active refreshes. Deduplicated listeners clean up. | `src/services/appActivity.ts:4`, `src/app/_layout.tsx:95`, `src/components/evidence-preview.tsx:20` | Open Control Center while typing, playing video and using camera; dismiss. Check same draft, no logout and usable picker controls. |
| 10. Banner/button/safe area | NEEDS DEVICE TEST, Medium | Public policy/recovery routes now own safe areas; verification scrolls. No toast stack covers actions. Geometry still needs visual QA. | `src/components/policy-page.tsx:7`, `src/app/recover.tsx:8` | Show/dismiss banner on smallest supported iPhone and iPhone 16. Reach Back/final actions with keyboard and largest text. |
| 11. Headphones disconnect | NEEDS DEVICE TEST, High | Native expo-video owns audio routing; no exposed JS route-change event is handled. Foreground pause alone does not prove no speaker leakage. | `src/components/evidence-preview.tsx:20`; installed expo-video iOS VideoManager | Play through AirPods, disconnect: require pause/no speaker audio. Repeat wired/Bluetooth/CarPlay as available. If it fails, implement and verify native old-device-unavailable handling before release. |
| 12. iOS suspended kill | NEEDS DEVICE TEST, High | Supported drafts and eligible routes restore; not full navigation/playhead/password restoration. Owner/mission checks prevent stale resumes. | `src/services/draftResume.ts:4`, `src/services/useFormDraft.ts:58`, `src/services/quizDraft.ts:8` | Save proof text/media or quiz answer, background, stop suspended app via Xcode without swipe-away, relaunch. Compare same task/fields; verify no repeated reward. Force-quit is a different test. |
| 13. Return after 3 days | NEEDS DEVICE TEST, High | Today/Learn reread on active; unlocks use local dates. Auth/outbox retain ownership. Real expiry/suspension untested. | `src/services/useLocalDay.ts:9`, `src/app/_layout.tsx:95`, `src/services/auth.ts:72` | Leave draft and offline event; wait three actual days, reconnect/open. Check current day, expired-session recovery and original draft. Clock-change simulation is preliminary only. |
| 14. Network handoff/portal | NEEDS DEVICE TEST, High | Bounded API timeouts/outbox IDs remain. Edited pending feedback now gets a fresh ID instead of reusing uncertain old content. No blanket POST retry added. | `src/services/auth.ts:72`, `src/services/syncOutbox.ts:9`, `src/app/feedback.tsx:68` | Save while switching Wi-Fi/cellular, then captive portal/Airplane Mode. Wait through timeout, retry and inspect for duplicates; draft must remain. |
| 15. Storage full | NEEDS DEVICE TEST, High | Failed writes preserve earlier draft and show retry; partial file copies clean up. Ownership marker now remains until protected deletion succeeds. Actual filesystem exhaustion untested. | `src/services/formDrafts.ts:50`, `src/services/draftMedia.ts:6`, `src/services/localData.ts:43` | Use disposable constrained-storage device/account. Edit existing draft, select large supported media, confirm clear failure/prior content after relaunch. Free space and Retry. Do not fill/erase the owner's real phone. |
| 16. Silent switch | NEEDS DEVICE TEST, Medium | No intro/ads/sound effects. Only user-selected evidence audio; auto mixing mode, native controls, foreground pause. | `src/components/evidence-preview.tsx:20` | Launch/navigate on silent: no unsolicited sound. Tap Play, check volume/silent behavior, lock/unlock. Repeat with another audio app. |
| 17. Swipe-away form | NEEDS DEVICE TEST, High | Per-edit drafts plus pending/failed navigation guard. Failed save offers Stay or explicit leave-without-latest-edits; prior copy remains. | `src/services/useFormDraft.ts:58` | Type then immediately edge-swipe Back; reopen/compare. With write failure, test Stay and explicit Leave. Passwords intentionally aren't saved drafts. |
| 18. Notification mid-form | NEEDS DEVICE TEST, High | Reminder opens Today; responses deduplicated across listener/last-response recovery. Draft guard handles navigation. No remote-push payload router. | `src/services/reminders.ts:129`, `src/services/useFormDraft.ts:58` | While typing, tap reminder, reopen/compare. Relaunch twice: no repeated old reminder navigation. Repeat signed out; member data stays locked. |
| 19. App-switcher snapshot | NEEDS DEVICE TEST, High | New native blur requested globally; serialized cleanup avoids enable/disable races. Best-effort API handling is not proof of protection. Absent from shipped 36. | `src/components/privacy-protection.tsx:11` | Install new native candidate; inspect switcher snapshots on Account/Proof/Feedback/Settings, immediately after launch and interrupted login. |
| 20. Background timers | PASS, Medium — source/unit scope | No user countdown/workout timer. Day boundaries use timestamps/calendar, optional session analytics count foreground time and stop inactive. | `src/services/useLocalDay.ts:9`, `src/app/_layout.tsx:95`, day-unlock tests | Background across midnight; check correct local day. Separately test DST and confirm background duration is not counted as focused work. |
| 21. PiP | PASS, Low — not offered | Foreground-only evidence; no PiP/background entitlement promised. External learning apps own their media. | `src/components/evidence-preview.tsx:20`, `app.json:6` | Play, go Home: no RISE PiP/audio; return and manually resume same selection. |
| 22. Background app update | NEEDS DEVICE TEST, High | Versioned drafts preserve unreadable/unknown schemas. Existing profile/reward migrations retained. Native capture requires new 1.0.2 runtime/binary; build number must be fresh. | `src/services/formDrafts.ts:50`, `src/services/focusDrafts.ts:10`, `app.json:6`, storage-recovery tests | Install 36, save baseline, background, install newly numbered 1.0.2 candidate without uninstall. Compare plan/progress/settings/login/media. Static export cannot prove migration. |
| 23. iPad Split View | PASS, Low — iPhone-only scope | supportsTablet=false, portrait app. No tablet multitasking claim; iPhone large-text/web width still require visual QA. | `app.json:6`, policy/form scroll layouts | Confirm distribution scope; test compact iPhone/text/keyboard. If iPad is enabled later, resize divider mid-input before supporting it. |
| 24. Screenshot/recording | NEEDS DEVICE TEST, High | Credential routes request keyed native blocking; ordinary learning/evidence screenshots remain allowed. Web captures cannot be reliably blocked. No paid content. | `src/components/privacy-protection.tsx:11` | Screenshot/record Account/Recover/Verify, including recording started before opening. Then Today/Proof: protection must release correctly. Requires new native candidate. |
| 25. Widgets/Siri/links | NEEDS DEVICE TEST, High | No widget/Siri/App Intent extensions. Existing links/reminders use member ownership; resume routes/params allowlisted and canonical mission checked. Cold-launch routing untested. | `src/services/auth.ts:72`, `src/services/draftResume.ts:4`, `src/services/reminders.ts:129`, root Stack.Protected | Sign out retaining data; open mission/quiz link/reminder, try different account. No previous member content. Test unknown/stale mission and valid recovery link from cold launch. |

## Fifteen-minute iPhone triage

Prepare a disposable account, new native candidate, downloaded video, second phone and ready reminder. Record device/iOS/build and each outcome.

| Time | Actions | Cases |
|---|---|---|
| 0–2 | Check absent payment/biometric/OTP/widget/PiP/tablet features; save a unique proof/setup note and wait for Saved. | 1,4,6,21,23,25 scope |
| 2–4 | Type; Control Center; Mail; return; edge-swipe/reopen; tap reminder and reopen draft. | 4,9,17,18 |
| 4–7 | Play video: silent switch, lock/unlock, AirPods disconnect, receive call, Home/return. | 1 interruption,5,11,16,21 |
| 7–9 | Record while timer fires, cancel/retry. App-switch during selected-video retention. | 3,8,9 |
| 9–11 | Low Power + Airplane Mode; save offline, reconnect cellular and inspect one eventual sync. | 7,14,20 foreground |
| 11–13 | Switcher snapshots and credential screenshot/recording, then ordinary screens; banner/large text checks. | 10,19,24 |
| 13–15 | Relaunch/check drafts/rewards; signed-out link; inspect prepared day/update baselines. Log deferred cases. | 2/12 approximation,13/22 prepared baseline,25 |

This touches all 25 topics but cannot honestly finish all 25 tests in fifteen minutes. Separate sessions are required for Xcode suspended-process kill (12), actual three-day expiry (13), real update without uninstall (22), safe storage exhaustion (15), captive-portal timeouts (14), midnight/DST (20), full VoiceOver/large-text/keyboard/smallest-largest devices (10/23), and repeated call/alarm/headphone routes. A force-quit is not an Xcode memory-kill test.

No new binary, TestFlight upload, OTA, backend deployment or public App Store submission was performed for this request. See the companion change report for final automated results and exact source lines.

References: [Expo 57](https://docs.expo.dev/versions/v57.0.0/), [ScreenCapture](https://docs.expo.dev/versions/v57.0.0/sdk/screen-capture/), [Video](https://docs.expo.dev/versions/v57.0.0/sdk/video/), [Apple background UI](https://developer.apple.com/documentation/uikit/preparing-your-ui-to-run-in-the-background).
