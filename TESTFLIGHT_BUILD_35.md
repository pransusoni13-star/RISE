# TestFlight Build 35

Version 1.0.1 (35), bundle `com.riseapp13.riseapp`, runtime 1.0.1.

- Built source commit: `1d9216549cfdec1455beea9ddeb8258e982cee77`; UI source `df48d37981b9556ff490483b2d1af3fa34ecafee`. [PR 47](https://github.com/pransusoni13-star/RISE/pull/47).
- Exact built-commit [CI run](https://github.com/pransusoni13-star/RISE/actions/runs/46558976273) passed, including app/backend checks and security jobs. Local checks passed: 144 app logic tests, TypeScript, lint, Expo dependency compatibility and iOS export. TestFlight preflight confirmed live API/configuration and public support/privacy pages.
- [EAS build](https://expo.dev/accounts/rise.0/projects/RISE/builds/42012736-f7b3-49fe-ae4c-8ecb864eca7e): FINISHED. Created November 30, 2026 at 9:11 p.m. Toronto.
- [Automatic submission](https://expo.dev/accounts/rise.0/projects/RISE/submissions/b62d7f0d-e42d-4bd3-8ed6-b7a44f651c8f): FINISHED. Apple upload completed November 30 at 9:19 p.m. Toronto.

## Changes

See [refined mission experience](REFINED_MISSION_EXPERIENCE.md): charcoal/white/mint surfaces, restrained typography, a simpler framed welcome, recall before revealing an example, actual mission finish lines, and separate saved/needed states for practice, summary/media and the daily quiz. Guided missions still require all steps, a summary, photo/video and a passed daily quiz. Existing plans and history retain their prior behavior.

## Apple and artifact verification

- Apple build ID: `efcb3a40-a7a3-40a3-89a5-947e90e6f17a`. Independent status readback: VALID, not expired, IN_BETA_TESTING internally, READY_FOR_BETA_SUBMISSION externally.
- RISE Public Beta assignment and enabled public link were saved and independently read back: https://testflight.apple.com/join/gwYy6GNr. This does not establish public availability of Build 35.
- Build 35 What to Test and app beta review notes were saved and read back. Existing review-account login was verified through the API; private credentials remain in Apple Review Information.
- Two beta-review requests returned Apple's specific error: “Another build in the same train is already in beta review. Please submit it again once it gets completed.” No public beta review request for 35 succeeded. Build 35 remains ready to submit after the earlier review finishes.
- IPA SHA-256: `9e162148b857715a99c84f5028a7099429f41fe1f5a87f677ee81f8e0ef2901f`.
- Static IPA inspection confirms version 1.0.1 (35), expected bundle ID, SDK iphoneos27.2, Xcode 27B52, minimum iOS 16.4, runtime 1.0.1 and expected EAS update URL. Debug entitlement, file sharing and arbitrary transport are disabled; background modes are empty; bundled privacy manifests do not declare tracking. The bounded inspector reported no problems. This is not cryptographic signature verification or native device QA.

## Remaining verification

Public beta review submission must be retried after the earlier build review completes. Native iPhone fit, large text, VoiceOver, camera/player and real-user learning outcomes are not established by CI or static export. No public App Store submission or OTA is included in this operation. Upgrade without uninstalling to retain on-device work.
