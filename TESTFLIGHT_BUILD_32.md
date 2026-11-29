# TestFlight Build 32

The owner explicitly requested the TestFlight upload on November 28, lifting the earlier build hold for this candidate. No universal quality or retention rating is implied.

- Source: PR https://github.com/pransusoni13-star/RISE/pull/43, commit `ab9dbc38bbc1174235cb3f9bd2c405d7cd74893b`. The PR remains a draft for final device review; the candidate was built directly from the verified branch.
- CI: https://github.com/pransusoni13-star/RISE/actions/runs/46187906661 — all verify, secrets and container jobs passed. Results include 118 app tests, SQLite 55 passed plus one PostgreSQL-only skip, PostgreSQL 56 passed, TypeScript/lint/dependency checks, iOS export and dependency audits.
- EAS build: https://expo.dev/accounts/rise.0/projects/RISE/builds/ac0f0682-06d1-4923-a6e1-c2a07b230516 — finished successfully.
- Apple submission: `fdad839e-2ba4-4ccf-8067-1508b0127402` — uploaded successfully. Apple API verification reports VALID, IN_BETA_TESTING internally, READY_FOR_BETA_SUBMISSION externally, and not expired. Apple received it November 28 at 3:55 PM Toronto.
- Configured beta group: RISE Internal Beta.
- IPA SHA-256: `6fb9801820d97f68ceef96cde051993687a78e03da6b87341fe5365bb3a1b21e`.
- Actual metadata: `com.riseapp13.riseapp`, version 1.0.0 (32), SDK iphoneos27.2, minimum iOS 16.4, debug entitlement false, file sharing disabled, expected update URL/runtime, no reported metadata problems. The 15 inspected bundled privacy manifests declare no tracking.
- Pattern scan: 239 generic matches; context review classified 238 signing-digest contexts and one known native SDWebImage device-info string. No confirmed credential identified. This is not exhaustive or cryptographic signature/native runtime verification. Raw artifacts and reports remain ignored locally.

Build 32 subsequently became Testing in RISE Public Beta on November 29. See EXTERNAL_TESTFLIGHT_BUILD_32.md for the public-group and login-repair receipts. Public App Store review/build selection has not been completed for 32. Final iPhone, VoiceOver, keyboard/offline/upgrade testing and real retention evidence remain unverified. New owner analytics fields exist in the PR's backend source but are not deployed to the production API by this mobile upload. The mobile roadmap and observation features operate locally with the existing API.
