# App Store readiness: Rize 1.0.2 (38)

Verified 3 December 2026. The editable App Store version now targets **1.0.2 / Build 38**, replacing the older version 1.0 / Build 27 selection. App Review has not been submitted. Current screenshots remain missing. The subsequent visual-practice update also needs a brief iPhone layout, large-text and VoiceOver recheck before submission.

## Completed and verified

| Item | Evidence |
| --- | --- |
| Listing name | Rize: Daily Skill Missions, en-CA; saved and read back |
| App Store version | `919e7d31-b8d9-4279-9bab-e0f2db5ad502`, version 1.0.2 |
| Selected binary | `ad203e00-0a8b-4d55-8caf-e86dfd845cee`, Build 38, VALID |
| Listing copy | Description, promotional text, keywords, support and marketing URLs saved and read back |
| Privacy URLs | Policy and privacy-choices URLs saved and read back |
| Reviewer access | Existing working TestFlight demo credentials copied to separate App Store Review Information and read back; API login verified; credentials are not stored in this report |
| Review notes/contact | Current Build 38 instructions, supplied contact details and international phone format saved and read back |
| Content rights | USES_THIRD_PARTY_CONTENT saved/read back using the owner's prior confirmation; no independent legal clearance claimed |
| Distribution | Canada only, new territories disabled; Canadian customer price 0.0 |
| Categories/rating | Education / Productivity; existing 13+ rating override retained |
| Device QA | Owner explicitly reported all listed Build 38 checks passed on 3 December before the visual-practice revision; recorded as owner attestation |
| Prior confirmations | Existing privacy, Free Apps Agreement, content-rights and two-provider email confirmations retained with their original provenance |

The name/brand distinction is disclosed to review: the listing is now Rize, while Build 38 still displays RISE inside its existing binary. No new native binary was built for these metadata changes. Its original code/CI/artifact receipts remain in [PR 54](https://github.com/pransusoni13-star/RISE/pull/54).

## Screenshot blocker

The existing App Store image is the original Build 24 welcome screen. It was not relabelled or represented as Build 38. A new local manifest for Build 38 is prepared with `capturedFromExactBuild: false` and an empty file list.

The automated App Store configuration checks pass. The final submission gate currently returns three checks for this one missing evidence item:

1. Confirm exact-build capture after receiving and verifying the images.
2. List at least one original current screenshot.
3. Include the required Dynamic Island medium iPhone class: 1179 x 2556 or 1206 x 2622 pixels in portrait, or their landscape equivalents.

One current screenshot in the required class satisfies the minimum image count. Today, an action step, a completed mission, Learn and Progress are recommended to represent the app more fully. Keep original capture dimensions and avoid personal data. See [Apple screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications).

After the visual revision passes its brief device check and the owner supplies current captures: validate provenance/size/opacity/content, upload them, update the local manifest truthfully, rerun the release gate and complete App Review submission if Apple reports no further blockers. Older confirmations are not described as new independent tests; live provider configuration and universal legal/security claims remain unverified.
