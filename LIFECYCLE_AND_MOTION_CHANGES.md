# RISE lifecycle, privacy and motion changes

Unfinished work could disappear when RISE was interrupted. This change saves supported form edits as they happen, retains selected evidence privately, restores eligible unfinished routes and rejects stale writes across account changes/deletion. Quiz scores derive from restored answers; canonical completion/reward checks remain authoritative. Pending feedback no longer overwrites newer edits or reuses an uncertain submission ID for changed content.

The interface keeps the green/black/white palette. Loading now has a bounded skeleton, primary buttons have subtle touch/pointer feedback, learning accordions expand smoothly, tour steps enter briefly, saved receipt checks draw in, and account errors have small accessible movement. Policy pages have safe areas and reading progress; recovery/verification work without a member header and can scroll. Reduced Motion and inactive state stop/reset optional motion. Unused long-running starter animations/gradient were removed. No fake chat, streaming text, 3D-tilted forms, purple gradients or toast piles were introduced.

Video pauses when inactive/backgrounded and does not auto-resume. Today/Learn refresh on foreground return. Verification and local reminder responses are deduplicated. New native screen-capture controls request switcher blur and credential-route blocking. Privacy/device-storage wording now describes local drafts and retained media.

## Validation

- `npm run test:logic`: 168 passing tests, no failures. The final repeating-notification change also passed its two targeted lifecycle tests.
- Direct TypeScript check: passed.
- Expo SDK dependency compatibility check: passed.
- iOS and web production exports: passed (`dist-release-lifecycle-verified`, local ignored output).
- Dependency security gate: zero critical, high or moderate advisories; the patched install reported zero known vulnerabilities.
- ESLint: full source/scripts review passed with no warnings or errors; the final reminder change also passed its targeted lint check.

New regression coverage includes account isolation, failed storage writes, malformed/unknown drafts, credentials excluded from ordinary drafts, deletion epochs/overlapping pauses, late picker copies, protected focus preferences, bounded quiz restoration, retained media, partially failed deletion and recurring-notification delivery IDs. Web-only private focus drafts explicitly say they last only while the page is open. Tests model storage/lifecycle behavior; they do not reproduce physical iPhone interruption handling.

## Source index

- A: `src/services/appActivity.ts:4`
- D: `src/services/formDrafts.ts:50`
- H: `src/services/useFormDraft.ts:58`
- F: `src/services/focusDrafts.ts:10`
- M: `src/services/draftMedia.ts:6`
- V: `src/components/evidence-preview.tsx:20`
- C: `src/app/proof.tsx:253`
- R: `src/app/_layout.tsx:95`
- P: `src/components/privacy-protection.tsx:11`
- N: `src/services/reminders.ts:129`
- Q: `src/services/quizDraft.ts:8`
- S: `src/services/draftResume.ts:4`
- O: `src/services/auth.ts:72`
- T: `src/services/useLocalDay.ts:9`
- X: `src/services/localData.ts:43`

## Release boundary

This is source work after 1.0.1 (36), not an update already installed in TestFlight. expo-screen-capture adds native code, so appVersion/runtime is isolated to 1.0.2. No incompatible OTA was sent. The next requested binary must receive a new build number; the historical source build number remains 36 until then.

The physical iPhone/device gates, native visual QA, actual 36→new binary update, production RLS and provider billing caps remain unverified. Browser/native visual checks were unavailable during this task; static export is not visual or lifecycle certification. No binary/upload/production deployment/App Store form submission was performed. There is no justified claim of perfect reliability, universal legal compliance, attack-proof security or a 10/10 rating.

- [25-case audit and 15-minute triage](app-store/LIFECYCLE_QA_2026-12-01.md)
- [Ten security and eighteen motion items](app-store/SECURITY_AND_MOTION_REVIEW_2026-12-01.md)
