# TestFlight Build 36

Version 1.0.1 (36), bundle `com.riseapp13.riseapp`, runtime 1.0.1. Includes all policy/accessibility changes from PR 48 and the practice-loop improvements in [BUILD_36_PRACTICE_LOOP.md](BUILD_36_PRACTICE_LOOP.md).

- Exact source: `05fbc1676f22fda611a84888efb8c953ee511a5f`, [PR 49](https://github.com/pransusoni13-star/RISE/pull/49).
- Exact source [CI run](https://github.com/pransusoni13-star/RISE/actions/runs/46581162039): success. App tests: 151; TypeScript, lint, Expo compatibility, iOS export, backend SQLite/PostgreSQL tests, dependency/secret/container checks passed in CI. Local iOS/web exports and direct ESLint passed. The patched Windows Expo lint launcher failed to locate an npm/npx entry point; Linux CI's full npm check passed. This is a local tooling limitation, not a completed fix claim.
- [Replacement EAS build](https://expo.dev/accounts/rise.0/projects/RISE/builds/ffe7c024-49e2-498d-b2d6-4419067183f8): FINISHED. Created December 1, 2026 at 12:13 a.m. Toronto.
- [Automatic submission](https://expo.dev/accounts/rise.0/projects/RISE/submissions/3174da04-494a-45e8-b499-8e75e3ad74b8): FINISHED. Apple upload completed December 1 at 12:20 a.m. Toronto.
- Initial build `c7526606-b811-4cc2-ab75-584a28cc7016` and submission `b2b1ef04-af03-4c01-b388-c0db2a455cd4` were CANCELED before producing a binary after the new cross-spawn advisory was detected. Patched cross-spawn 7.1.0 is pinned and audited. Apple reported no Build 36 before the replacement. No paid plan or billing change was made.

## Upgrade and remaining verification

Upgrade without uninstalling to retain on-device history/media. The updated November 30 policy acknowledgement may appear once; it does not reset the saved plan. Legacy plans retain their prior steps; switching to guided practice remains explicit.

Apple build `96b17381-aae2-4ef6-8ac5-672d861ea3a0` is VALID, not expired and IN_BETA_TESTING internally. External state is READY_FOR_BETA_SUBMISSION. RISE Public Beta assignment, enabled public link, Build 36 What to Test and app review notes were independently read back. The existing review login was verified without writing private credentials to the repository.

Apple rejected the public beta-review request because another build in the same version train is already in beta review. No successful external beta submission for 36 is claimed; retry is required after the earlier review completes. The existing public link does not establish availability of Build 36: https://testflight.apple.com/join/gwYy6GNr.

The actual IPA confirms 1.0.1 (36), expected bundle ID, runtime 1.0.1, SDK iphoneos27.2, Xcode 27B52 and minimum iOS 16.4. Debug entitlement, file sharing and arbitrary transport are disabled; background modes are empty. Bundled privacy manifests declare no tracking. Static inspection reported no problems; it does not verify cryptographic signing, native media behavior or device usability. IPA SHA-256: `97c3563015f9a0ad648f95e5e3729e104ab4e32b20dcd98cb9fb4f059fa65bb2`. No OTA, public website deployment, public App Store submission or backend deployment was performed. The production service's variable startup latency, missing RISE Render workspace access, Apple browser/address verification and native iPhone/accessibility tests remain unresolved as described in the practice-loop document. Retention and learning outcomes are not established by adding features.
