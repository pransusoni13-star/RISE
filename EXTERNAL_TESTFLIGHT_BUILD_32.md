# Build 32 — public TestFlight

Verified November 29, 2026, using App Store Connect API access through the existing EAS credential service. The Apple browser handoff was not used.

- App: `6817547191`; build 1.0.0 (32), Apple build ID `28643997-ba1e-48c8-8837-935c8dd4dd16`.
- Public group: RISE Public Beta (`949ce072-640f-4498-a771-9bba6382659e`). Assignment of Build 32 was read back successfully.
- Public link is enabled: https://testflight.apple.com/join/gwYy6GNr . Existing older builds were retained.
- A separate, fresh EAS status check reports VALID, IN_BETA_TESTING internally and IN_BETA_TESTING externally, with expired=false.
- Build-specific What to Test was saved for en-CA. TestFlight review notes were updated with the current quick-start, optional completion/result, roadmap, privacy and account paths.
- The previous TestFlight demo login returned 401. A dedicated review-only account was created using an alias of the monitored operator support inbox. Its working credentials are stored in TestFlight Review Information, not this repository or chat. Backend login was verified and temporary verification sessions were logged out. The account has a sample five-minute study profile, analytics opt-in is off, and no fake mission completions or retention activity were generated. Native reviewer-account UI and email confirmation were not claimed as tested.
- Beta review submission was requested. The initial create response showed WAITING_FOR_REVIEW; the subsequent build status reported external IN_BETA_TESTING and an independent CLI/API check confirmed that availability state. No separate review-decision field is asserted beyond those observed states.

This distributes the same Build 32 artifact documented in TESTFLIGHT_BUILD_32.md. No new native code or artifact was created. Public App Store selection/submission, exact-build phone QA/screenshots, operator verification and real retention evidence remain incomplete. The TestFlight demo credentials are separate from the App Store version's Review Information; those final Store fields must be aligned when preparing the Store review.

Raw API state and private helper scripts remain under ignored .pytest_cache/release-audit. No API keys or passwords were exported into the release documents.
