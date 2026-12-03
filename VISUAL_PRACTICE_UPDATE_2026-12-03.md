# Visual practice and motivation update

3 December 2026. JavaScript and bundled-asset update for native runtime 1.0.2. No new native module, account data field, tracker or paid service was added.

## What changed

- Today pairs the actual mission title with a compact topic illustration and original encouragement. Copy is stable when revisiting a mission. Unknown goals receive neutral artwork. The primary task and next-stage button remain the main actions.
- Completed photo missions can show the user's own locally saved image on Today and in recent Progress results. Remote URLs and oversized embedded image references are not loaded by the thumbnail. Missing photos fall back to artwork without altering the original proof or its existing viewer.
- Twelve original SVG illustrations cover study, recall, coding, photography, basketball, craft, music, building, launch practice, general practice and rewards. Together they are under 6 KB. They work offline and use green, black and white without gradients or externally hosted fonts/images.
- Thirteen existing lesson topics have a three-panel illustrated sequence. Full written guidance remains available through Read the short guide; unfamiliar lesson titles retain their original text. Safety instructions remain visible outside collapsed sections. Existing examples, recall questions, finish lines, quizzes and canonical draft keys are retained.
- The practice path shows First win, Three wins and Cycle complete from the actual saved mission count. These are visual milestones; rendering a card never awards XP or coins.
- The existing reward collection now has artwork, clear ownership/locked presentation and short descriptions. Reset badge and Practice Builder badge replace ambiguous display titles; reward IDs, prices, balances and prior redemptions stay compatible. Rest and mission selection remain free.
- Passing a quiz gets a small illustrated reward moment. Failed quizzes use review-oriented copy and do not show the trophy. The existing reduced-motion-aware entrance/checkmark components provide bounded motion.
- The Tour explains where to find the new collection and practice milestones. Its persistent button remains available.

## Simplicity and accessibility

The Today illustration shares the title row rather than adding a large hero. Decorative artwork is omitted there at larger text sizes. Lesson panels and milestone/reward layouts stack for large text. Captions carry all instructional meaning; decorative images are hidden from assistive technology, while a saved photo has an accessible label. New media does not autoplay.

Offline component previews were rendered and inspected in dark mode and light mode at increased text size. They are implementation previews, not native iOS screenshots, and are not suitable for App Store upload. Browser control remains with the user during the pending Apple handoff, so no new browser or physical iPhone visual check is claimed.

## Verification and release boundary

Regression checks cover deterministic encouragement, earned-only milestone thresholds, preserved lesson safety/math examples, bounded local-photo references, media failure/recovery, accessible large-text layout and original self-contained assets. Existing completion/reward/draft tests remain release gates. All 210 app regression tests pass locally, together with TypeScript, ESLint and Expo dependency checks. Local iOS/web export passed. CI and compatible-update receipts are recorded in the pull request after verification.

The Build 38 native binary remains the existing artifact. If this compatible visual update is published, it must be checked briefly on an iPhone for screen fit, large text and VoiceOver, and the App Store captures must show the updated screens. The earlier owner QA confirmation describes the previous UI revision and is not relabelled as testing this one.

No real-user retention improvement is claimed from adding features. Existing opt-in analytics and usefulness feedback are the appropriate way to assess whether people complete useful practice and return.
