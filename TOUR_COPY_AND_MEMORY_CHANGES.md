# Tour, Canadian English and saved-state update

Prepared 2 December 2026 for iOS runtime 1.0.2 (Build 37). These are JavaScript changes; the uploaded binary is unchanged.

## Changes

- Tour is available from public and member screens, including account setup, through a compact header. The tour has its own Close/Skip controls. System camera, photo picker and permission dialogs retain their native controls.
- Replaying the tour returns to the previous screen without marking onboarding complete or reading a private form draft. The required introduction still saves its progress. Opening help during initial loading no longer lets the entry screen redirect over it.
- Header actions wrap for narrow screens and larger text. A content safe-area provider avoids charging the notch inset twice beneath the header. Native layout still requires an iPhone check.
- Rapid form edits retain at most one active and one waiting complete snapshot, rather than a pending snapshot for every keystroke. Saves remain acknowledged; failures remain visible and retryable.
- Resume discovery reads drafts in batches of 16. Oversized or unreadable records are preserved and skipped. Reads reject stale account/deletion generations.
- Attachment selection has a synchronous lock. Replacement/removal waits for the draft save before deleting an unreferenced private copy. Late picker results are discarded after unmount. Gallery files and evidence referenced by completed missions are preserved.
- A passed quiz clears its completed proof draft while preserving the canonical mission record and evidence.
- Credential-screen protection uses a unique visit key and a short outgoing-transition hold, preventing an older cleanup from releasing a newer screen's lock.
- App-authored learning and mission prose uses Canadian spelling at display time. Local calendar dates use en-CA formatting without a UTC day shift. User writing, inline code, official brand names, stored quiz fingerprints and project identifiers remain unchanged. Proof matching accepts common Canadian/American spelling variants.

## Previous feedback retained

The existing account-first setup, green/black/white appearance, four guided mission steps, step resources, practical summary/photo/video flow, required daily quiz, projects, progress and milestones remain in place. Unfamiliar goals still use a practice brief. This update improves access and reliability without replacing those flows.

## Verification

- 186 logic tests passed, including rapid-edit coalescing, retry acknowledgements, deletion races, bounded draft reads, evidence cleanup boundaries, replay/required tour separation, credential lock ordering, timezone changes and Build 37 quiz-key compatibility.
- TypeScript and direct ESLint passed with no warnings.
- iOS and web static exports passed.
- Automated checks do not establish visual quality, native privacy behaviour, real-device memory use or retention.

## Remaining evidence and access

Physical iPhone checks remain for header/safe-area layout, large text, VoiceOver, camera/audio interruption, low storage, force quit recovery, native screenshot protection and measured memory use. Browser control remains with the user during Apple verification, so no new visual QA is claimed.

The authorised Render workspace currently lists Donorward and vadtaldham-backend, not RISE. Public RISE health/configuration and the review login were checked, but live RISE row-level security, provider spending caps, server memory and cold-start configuration cannot be verified from that workspace. Those settings require the RISE-owning service connection.

Useful missions and next-week return rates require real testers. No finite code review proves zero bugs, universal usability or immunity from legal claims.
