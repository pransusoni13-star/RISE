# TestFlight Build 33

Build 33 implements the owner's combined feedback about compact styling, clear daily missions, account-first setup, a replayable tour and a more explicit learning/practice/quiz flow. It does not establish a 10/10 rating or proven usability/retention.

- Source: `9995b383d4fb012b8bee10cfc0f5d8c409aaee06`, [PR 44](https://github.com/pransusoni13-star/RISE/pull/44), stacked on PR 43. Both source PRs remain drafts pending device evaluation. No backend deployment was performed by this upload.
- [CI run](https://github.com/pransusoni13-star/RISE/actions/runs/46310901123): all verify, secrets and container jobs passed. Local final checks also passed: 123 app logic tests, TypeScript, lint, Expo dependency check and iOS export. No dependency changes were introduced.
- [EAS build](https://expo.dev/accounts/rise.0/projects/RISE/builds/5fe7182b-18d6-497f-ba93-321ca03cb42e): FINISHED, version 1.0.0 (33).
- [EAS submission](https://expo.dev/accounts/rise.0/projects/RISE/submissions/6abd0058-4105-4c09-a08e-ab4db1d9ae53): FINISHED, uploaded November 29, 2026.
- Apple build: `af013cfe-0706-476d-9a39-97c73b4e5baf`. API reports VALID, not expired, IN_BETA_TESTING internally and externally.
- RISE Public Beta assignment was saved and read back. Public link enabled: https://testflight.apple.com/join/gwYy6GNr. Beta review was requested as required; the observed build state is Testing, not an independently reported approval-decision field.
- Updated What to Test and TestFlight Review notes describe the actual Build 33 flow. The existing demo credentials were checked through the backend login API and left in TestFlight Review Information; no credentials were written to the repository or chat.
- IPA SHA-256: `b693f1350c4bec8595e1bf6c15f4e60d11d9baafad47ae106c65736ad28948dd`.
- Actual artifact: bundle `com.riseapp13.riseapp`, 1.0.0 (33), SDK iphoneos27.2, minimum iOS 16.4, Xcode build 27B52. Debug entitlement and file sharing are false, arbitrary transport is disabled, and the expected update project/runtime are present. Fifteen bundled privacy manifests declare no tracking. The bounded static inspector reported no problems. This is not cryptographic signature verification, an exhaustive secret scan or native runtime testing.

See [Build 33 changes](BUILD_33_GUIDED_PRACTICE.md) for the implementation scope. Projects, Progress, existing milestones and saved records remain in place. Upgrade through TestFlight without uninstalling to retain on-device work.

Physical iPhone 16 layout, VoiceOver, keyboard, offline/interrupted-save and upgrade QA remain unverified for this exact artifact. No Build 33 phone screenshots have been captured. The previously supplied older screenshot must not be relabelled as Build 33. Public App Store build selection/review submission has not been performed for 33. The Apple business-address browser verification handoff remains pending; owner identity/contact facts do not need to be requested again.
