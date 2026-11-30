# Build 34 — guided accountability and the framed RISE welcome

Version 1.0.1 (34) includes the owner's requested visual direction from Build 27 alongside Build 33's daily practice, Projects, Progress and milestones. It also includes PR 45's lesson/quiz improvements.

## Current status — source only

The Build 34 attempt was rejected by Expo on November 30 because the account's free iOS build quota was exhausted. Authenticated inventory confirmed that no Build 34 was created; Build 33 remains the latest finished artifact. The owner then requested keeping the code updates without changing the build. Do not retry a cloud build/upload or publish an OTA update until a new build instruction is given. No paid plan was selected. Version 1.0.1 (34) remains prepared in source for native compatibility, not uploaded.

Exact runtime source: `5c8037d5c62063cf05ed3c61b58b0ccf5f3abe87`. CI run 46519612101 passed verify, secrets and container jobs. All 141 logic tests and final TypeScript/lint/dependency checks passed; the final source was exported for iOS by CI. No device screenshots or native playback/permission tests are claimed.

## Behavior

- The framed green welcome card, strong white headline, black/green surfaces and compact learning-path panel restore the earlier visual direction, while account-first setup stays in place.
- New plans use four steps: Learn, Practise, Review, Summary. Guides and video links are visible within practice. Basketball links are specific to USA Basketball, and fade planning has explicit drawing/mannequin instructions.
- A guided mission requires a short summary and one photo, screenshot or video, followed by a passed daily quiz. Canonical completion code validates the saved mission and answers before marking it complete. Failed/unfinished quizzes leave it incomplete, so the next daily task stays locked.
- iPhone media is copied from the picker cache to private app storage before its record is saved. Photos and videos can be reviewed in-app. Native playback pauses on leaving the screen. Delete My RISE Data removes owned evidence files; failed deletion preserves records for retry.
- Existing saved plans retain their original steps and IDs. Today offers an explicit switch to four-step missions after any current unfinished legacy task is complete. Completed history is retained. New goals and new cycles use the guided flow.
- Welcome/account share a single service warm-up, account forms no longer wait for a remote profile lookup, and Today uses a display-only cached identity. Protected API operations still authenticate. Email-verification delivery does not add an extra blocking onboarding screen.

## Version and validation

Expo Video adds native code. Marketing/runtime version is therefore 1.0.1 with iOS build 34; appVersion runtime policy keeps this bundle separate from existing 1.0.0 binaries. No OTA update is sent to Build 33. Background video and picture-in-picture are disabled.

All 141 logic tests, final TypeScript/lint/Expo dependency checks and iOS export passed locally. Tests cover evidence/quiz progression gates, invalid/missing evidence, failed answers, duplicate rewards, retained media, deletion failures, cached identity and lesson/resource matching. CI and upload receipts will identify the exact built source.

Static and simulated tests do not establish iPhone 16 visual fit, actual camera/player behavior, VoiceOver, native interrupted saves, or retention. Evidence checks validate files and user attestations; they do not independently judge the technique or authenticity of work in a photo/video. Web picker URLs retain their existing tab-lifetime behavior; durable media copies apply to the native app.

## Hosting follow-up

Public API health returned HTTP 200 in approximately 0.67 and 0.42 seconds during this review. This does not rule out cold starts or slow email delivery. The connected, owner-confirmed Aayush's Workspace did not list RISE; only Donorward and vadtaldham appeared. No hosting plan, billing, deployment or server configuration was changed. Eliminating infrastructure cold starts still requires access to the Render account/workspace owning the live RISE service.

Public App Store review is not submitted by a TestFlight upload. The version-1.0.1 listing/build selection, exact-build screenshots and truthful device QA still need completion; the earlier Apple address-verification browser handoff remains pending.
