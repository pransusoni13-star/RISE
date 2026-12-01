# Refined mission experience

Source changes after the uploaded 1.0.1 (34) artifact. This work does not change the existing TestFlight build, version number, or update channel.

## Design

The welcome screen keeps the framed layout and headline from the earlier RISE design, with a smaller frame, charcoal surfaces, mint accents, lighter typography, and a three-row introduction instead of a nested promotional panel. Shared cards and buttons use tighter spacing and corners. Learn uses flat sections separated by rules; resource and quiz cards use quieter typography.

Text scales normally, content can scroll, and action targets remain at least 44 points high. These are source properties, not a claim of completed iPhone or VoiceOver testing.

## Learning and accountability

- Learn asks the learner to recall the idea before revealing a worked example, then compare it with their own attempt. Each lesson displays the current mission's actual success criteria.
- Today and the final practice screen display separate saved/needed states for practice steps, summary plus media, and the daily quiz. A completed status alone cannot mark these requirements saved. The receipt checks the matching mission, all required steps, summary quality, media type and review result, and quiz score.
- Required summary fields use attempt/result/next-change prompts. The guided flow has one primary route to summary and evidence; the redundant photo/video shortcut is removed.
- Existing completion enforcement, legacy plans, saved history, resources, projects, tour, and milestones remain in place. The checklist is display-only and grants no rewards.

## Verification

144 logic tests pass, including receipts with missing steps, wrong-mission records or media, invalid summaries, text-only evidence, failed reviews, and inconsistent quiz scores. TypeScript, lint, Expo dependency compatibility and iOS export are checked separately.

Native iPhone layout, large text, VoiceOver, camera/player use and learning outcomes still need device/user validation. No new native build, OTA, App Store submission or backend deployment was performed for this refinement.
