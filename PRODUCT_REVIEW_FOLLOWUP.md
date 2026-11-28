# Product review follow-up

Released baseline: Build 30. This branch contains further source changes and is not represented as shipped in that binary. The final candidate is now Build 31; its release receipt is recorded separately.

## Fixed in source

- Feedback-history read failures and malformed records now raise recovery errors instead of becoming an empty inbox that a subsequent save overwrites. A regression test confirms preservation and successful retry.
- Feedback submission and inbox retry share an immediate tap lock. Inbox status-save failures surface a receipt rather than an uncaught rejection. Failed initial feedback loading has visible recovery wording.
- Optional mission notes, proof metadata, review checks and difficulty feedback are validated before the records reach screens. Malformed records are retained rather than overwritten. Regression coverage includes notes, proof and feedback.
- The task's Today button awaits the latest unsaved note before leaving. A failed save keeps the task open and explains the error. This is not a guarantee against force quit or every external navigation path during the debounce window.

## Verification

106 app logic tests passed locally. TypeScript, lint and dependency checks also passed locally. CI and an exact candidate build are still required before release. Build 30's 104-test receipt remains unchanged.

## Highest-priority product work still to validate

1. Personalization: supported templates can yield specific tasks, but arbitrary goals still have a generic fallback. Add relevant context and quality evaluations before claiming comprehensive goal coaching.
2. Progression: practice-cycle levels and difficulty adjustments exist, but measurable multiweek improvement has not been established. Use baseline results and saved practice evidence to choose subsequent work.
3. Simplicity and UI: observe the final native flow on small screens, large text, VoiceOver and keyboard states. The current visual rating is unverified.
4. Retention: evaluate useful first-task completion, next-day and next-week return-to-task rates, repeated completion, and voluntary usefulness feedback with the existing privacy choices respected. Do not equate screen time with benefit.
5. Release: Apple verification/manual browser handoff, exact final-build device QA/screenshots, reviewer credentials, external beta distribution, Store metadata/build selection and public review submission remain pending.

A development/code assessment is not a validated engagement score. No 10/10, universal safety or guaranteed-retention claim is made.
