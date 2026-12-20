# Remaining release actions for Build 43

Updated 16 December 2026 (Toronto): **1.0.2 (43) is submitted and WAITING_FOR_REVIEW**, verified from both the Apple version and review submission. Build 43 is VALID and available to the internal and public TestFlight groups. The installed name and welcome/header wordmarks now use Rize/RIZE. Reviewer login and the revised review notes were verified. See [Build 43 review receipt](build-43-review-submission.json) and [Build 43 preparation receipt](build-43-store-preparation.json).

Build 43 replaced Build 42 at the owner's request. The previous review was cancelled before the new submission; no duplicate review remains intended. Release remains **MANUAL**. Current Build 43 iPhone QA and final-interface screenshots are still pending. The Build 38 owner attestation and December 15 screenshot provenance below remain historical evidence, not Build 43 testing. Apple approval and public availability have not been claimed.

## Historical Build 42 preparation and retained evidence

Updated 15 December 2026 (Toronto). **1.0.2 (42) was submitted to Apple for App Store review**, with status **WAITING_FOR_REVIEW** read back from both the version and review submission. Release type is **MANUAL**, so approval will not automatically publish the app. The binary is VALID and available to internal and public TestFlight testers. Review instructions and reviewer login were verified. See [review receipt](build-42-review-submission.json) and [preparation receipt](build-42-store-preparation.json).

## Two remaining evidence items before manual public release

1. **Test current TestFlight Build 42 on iPhone.** Check an update retains progress; complete a mission with an attachment and quiz; test offline/reconnect, permissions/reminders, large text and VoiceOver. Also check the compact goal choices and replayable tour. Report actual passes and failures. The earlier Build 38 QA report is historical evidence and has not been relabelled as Build 42 testing.
2. **Capture the final interface from Build 42.** Two supplied original iPhone images, IMG_3677 and IMG_3678 (1179 x 2556), were uploaded successfully and Apple reports both COMPLETE. The historical IMG_3166 was replaced after successful upload. Those December 15 captures predate Build 42's UI changes and do not prove its installed build or device QA. Three other supplied images are cropped to 1179 x 2379 and were excluded. For the final set, capture Today, a guided action and Progress using non-sensitive sample work and original native dimensions (1179 x 2556 or 1206 x 2622). Do not resize or use mockups.

The local app-store/screenshots/build-42/manifest.json correctly leaves exact-build capture false. The successful upload is recorded in [screenshot receipt](dec15-screenshot-upload-receipt.json). No older image has been relabelled as a new-build capture.

## Agent follow-through

The owner explicitly requested Apple review after preparation. Apple's submission validation accepted the selected binary, listing and uploaded screenshots; the review request is confirmed. The stricter local device-evidence checklist remains incomplete and has not been relabelled as passed. Keep manual release held while recording current iPhone results and representative final-interface captures. Monitor and address Apple review feedback; do not duplicate the submission. Optional accessibility labels remain unasserted until supported by testing. No password or API key needs to be posted in chat. Automated evidence includes 225 app logic tests and 55 backend tests passed (one skipped), TypeScript, lint, Expo dependency checks, iOS export and a dependency audit with zero known advisories. These do not establish a bug-free app, native accessibility conformance or legal clearance. The additional local IPA static-inspection download returned HTTP 403, so no successful Build 42 binary secret scan is claimed.

Existing privacy, content-rights, agreement and email-provider confirmations retain their original provenance. The Canadian listing and Education/Productivity categories were read back December 12; only Canada is enabled. No new EU declaration, agreement acceptance or global legal clearance is implied. CrossIndie remains disabled.

Sources checked December 12: [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/), [show the app in use](https://developer.apple.com/help/app-review/guideline-reference/2-3-3-screenshots/), [submit an app](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app).
