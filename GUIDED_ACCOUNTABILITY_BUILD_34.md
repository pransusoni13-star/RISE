# Build 34 — guided accountability and the framed RISE welcome

Version 1.0.1 (34) includes the owner's requested visual direction from Build 27 alongside Build 33's daily practice, Projects, Progress and milestones. It also includes PR 45's lesson/quiz improvements.

## Current status — built and uploaded

The owner reauthorized a single scheduled attempt at 7 p.m. Toronto on November 30 after the free quota reset. Version 1.0.1 (34) built and uploaded successfully. Apple reports VALID and internal Testing; external status is WAITING_FOR_BETA_REVIEW. Public-group assignment and beta metadata were saved, but Build 34 is not claimed publicly available while review is pending. See [exact receipts](TESTFLIGHT_BUILD_34.md).

The earlier attempt was rejected by the free-plan quota and a source-only hold followed; the scheduled request superseded that hold for this single attempt. No paid plan was selected, no OTA was published, and no public App Store review was submitted. Runtime source remains 5c8037d5c62063cf05ed3c61b58b0ccf5f3abe87; built documentation child da152a4fba6d1be63b666977c528f78e12877144 passed exact-commit CI run 46520857969. Native iPhone screenshots, playback/permission behavior and accessibility are not claimed verified.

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
