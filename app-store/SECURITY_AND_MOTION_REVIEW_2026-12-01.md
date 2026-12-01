# RISE screenshot checklist review — December 1, 2026

The attached reels are prompts for inspection, not authoritative statements of law or proof of an exploit. This review distinguishes actual features, source controls and unverified operational settings. It is not a promise of legal immunity or perfect security.

## Ten security/privacy items

| Screenshot item | Actual finding and action | Evidence / remaining verification |
|---|---|---|
| Privacy policy | Existing accessible policy retained; clarified unfinished local drafts, protected focus preferences and retained media. Safe areas fixed. | `src/app/privacy.tsx`, `src/app/privacy-choices.tsx`; verify deployed public URL and App Store declarations against the exact release. |
| Frontend API key | The public API URL is configuration, not a privileged credential. Native access/refresh tokens belong in SecureStore; service credentials remain backend-only. No secret was added to the client. | `src/services/auth.ts`, backend config; dependency/security audit is not a guarantee that every historical secret was rotated. |
| Texts without consent | No SMS feature/provider exists. Transactional email and optional local reminders are distinct. No SMS consent screen was invented. | `src/services/reminders.ts`, `backend/app/mailer.py`; future promotional email/SMS needs a separate reviewed consent flow. |
| No row-level security | Source migrations and startup checks require RLS and restrict client/Data API grants on private tables; account queries use authenticated ownership. | `backend/app/database_privacy.py`, migrations/tests. Live RISE database settings could not be verified through the connected Render workspace, which does not own RISE. |
| Children's data | Existing 13+ acknowledgement and educational limits retained. A self-declared age gate is not proof of parental permission/capacity everywhere. | `src/services/consentRepository.ts`, onboarding/privacy. No claim of worldwide child-privacy clearance; keep actual countries/age declarations aligned with launch scope. |
| SMS rate limits | No SMS endpoint. Existing shared backend request/mail budgets retained; source outbound email budget is 500/day and 4/hour per recipient for relevant auth email paths. | `backend/app/main.py` enforce_budgets calls. Production configuration and provider enforcement remain unverified. |
| Remote Google Fonts | No remote Google Fonts request added; product uses system/bundled typography. Removed unused starter logo animation/gradient. | Client font/style and asset source scan. A font-family name alone is not a remote network request. |
| Spending limit | Existing application mail budgets reduce abuse, but they are not provider billing hard caps. No runtime chatbot/paid model loop was introduced. | Provider-level Render/Resend/Supabase billing caps could not be verified. Do not call these configured without account evidence. |
| Face scans without consent | No biometric/face-identification feature. User-selected proof photos/videos are local media, not facial analysis. Completed files now retain safely; privacy explains local retention. | `src/app/proof.tsx`, `src/services/missionMedia.ts`. Native permissions/camera interruptions still need device testing. |
| Chatbot invents policy | No policy-answering chatbot is present. Policies remain explicit maintained screens; no generated legal promises were added. | Policy/help source. Do not market the app as legally risk-free or guaranteed to improve every goal. |

Additional fixes: per-edit owner-scoped drafts; stale session/deletion generations; protected focus draft storage; deletion ordering that retains ownership until protected data clears; copied-media deletion barrier; canonical quiz restoration; verification/reminder deduplication; private reflection removed from proof navigation parameters; native switcher blur and credential capture prevention requested. The native controls require a new binary and physical verification.

New dependency advisories patched: node-forge 1.4.4, ws 7.5.14, terser 5.51.3. Existing cross-spawn 7.1.0 override retained. Final audit results are recorded in the change report. Primary advisories: [node-forge](https://github.com/advisories/GHSA-w73w-hhm4-q25p), [ws](https://github.com/advisories/GHSA-37g9-w4hg-h9qr), [terser](https://github.com/advisories/GHSA-6jpm-p5cq-9q44).

## All eighteen motion suggestions

Motion should explain state and preserve readability. The app retains green/black/white, clear primary actions, stable text and touch targets. The reel's list is not a requirement to introduce unrelated interactions.

| # | Suggestion | Implementation / decision |
|---|---|---|
| 1 | Skeleton loading | Real pending-work skeleton, accessible busy label, bounded two-pulse animation; no fake progress. |
| 2 | Shared elements | Persistent mission identity/receipt retained across stages. Experimental shared-element transitions were not enabled without native verification; not claimed implemented. |
| 3 | Scroll reveals | Reading/form content stays visible immediately. Short entrances apply to explicitly opened content, not scroll-gated text or buttons. |
| 4 | Morphing icons | Accordion chevron rotates to communicate expansion; no decorative icon morph loop. |
| 5 | Animated accordions | Learn examples and extra learning use short layout/opacity transitions and accessibility expanded state. Closed content unmounts. |
| 6 | Stacked toasts | Deliberately no toast stack. Inline persistent save/error status avoids covering the main action or disappearing before it is read. |
| 7 | Hover lift | One-pixel lift on capable pointer devices; subtle press feedback on touch. Disabled/reduced/inactive states reset. |
| 8 | Typing indicator | Not applicable: no chat response is being generated. No fake typing animation. |
| 9 | Scroll snapping | Native paging/navigation retained; long forms and policies scroll freely so keyboard/large text/VoiceOver are not trapped. |
| 10 | Directional slides | Native stack slides; short tour/open-content directional entrance. Reduced Motion disables navigation animation. |
| 11 | Layout animation | Accordion expansion/collapse uses bounded ease-out layout changes. |
| 12 | Error shake | Small, brief account-error movement plus visible accessible error; never the sole error signal. |
| 13 | Drawn checkmarks | Mission receipt check uses two short strokes; saved/needed text remains accessible. |
| 14 | Streaming text | Not applicable: lesson content is static, not a streamed model response. No artificial character-by-character delay. |
| 15 | 3D tilt | Deliberately omitted on forms and proof controls: it adds movement without explaining state and harms stability/readability. |
| 16 | Scroll progress | Thin reading progress on shared long policy pages; tied directly to actual scroll position. |
| 17 | Ease-out curves | Shared 120–200ms cubic/ease-out transitions; no spring bounce, purple gradient or animated glow. |
| 18 | Reduced motion | Central AccessibilityInfo observer with safe reduced initial state. Motion stops/resets when inactive or reduced; brief skeleton loops are bounded. Native VoiceOver/Reduce Motion checks remain pending. |

Implementations: `src/components/motion.tsx`, `src/components/rise-ui.tsx`, `src/components/policy-page.tsx`, `src/services/useAppActivity.ts`, tour/Learn integrations. Unused Expo starter icon animations are now static. This is not a measured frame-rate or visual-quality certification: full visual QA still needs an accessible browser/native device.

## Operational/legal boundaries

No production database audit, provider billing-cap change, domain ownership verification or worldwide legal clearance was performed. No new App Store declarations were invented. RISE's connected Render workspace does not contain its API service; existing source controls cannot establish the live database state. Apple browser handoff remains pending, so no browser claims are made.

Relevant primary guidance: [Canadian meaningful consent](https://www.priv.gc.ca/en/privacy-topics/privacy-for-businesses/appropriate-handling-of-personal-information/collecting-personal-information-and-consent/consent/gl_omc_201805/) explains consent/capacity obligations; [Apple review privacy rules](https://developer.apple.com/app-store/review/guidelines/#privacy) govern the exact submitted product; [Expo ScreenCapture](https://docs.expo.dev/versions/v57.0.0/sdk/screen-capture/) documents the native controls being requested. These sources do not certify this app.
