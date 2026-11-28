# Goal, roadmap and evidence follow-up

These changes are included in internally processed TestFlight Build 32 from draft PR 43. See TESTFLIGHT_BUILD_32.md for receipts. A 10/10 rating, universal goal expertise, native usability or improved retention is not established by compilation/upload.

## Implemented

- Goal matching now includes language practice, chess, drawing, writing, speaking, reading, organization and conversation. Exercises use trusted/user-chosen material and permit private practice. A first-task preview exposes the chosen focus before saving the plan. Unfamiliar matches are labelled exploratory and retain the optional personal practice brief.
- A four-stage roadmap connects baseline practice, consistency, using a different safe example, and comparison/next-target selection. Stages can repeat; completion is not a mastery grade or a guaranteed timeline.
- Next-cycle strategy snapshots combine current-cycle usefulness/blocker feedback and comparable local observations. Regression or a plateau prompts review. Unhelpful tasks prompt a relevant example. Positive observations with usefulness feedback can suggest transfer to a different safe example. Missing, incompatible, unrelated or stale observations do not justify that transfer. Active tasks are not rewritten by the roadmap helper. The selected time budget is retained.
- The exercise-library version preserves in-flight legacy cycles. New matching activates on a fresh plan/cycle; comparisons keep library versions separate, and saved numeric observations remain visible in history.
- New plans and different restored cloud goals clear the old roadmap/strategy. Same-goal restoration retains local context. Briefs, observations and strategy reasons remain outside the cloud profile payload.
- Difficulty feedback no longer implicitly clears an unresolved equipment/time blocker.
- Owner analytics adds practice retention and repeat completion anchored to first completion, separate from ordinary app activity. Only members who opted into analytics and whose observation window has closed enter each denominator. A zero denominator produces null, not 0% or 100%. Voluntary mission-category ratings are reported separately and are not representative-user evidence. These aggregations use existing data and introduce no new client tracking.

## Evidence status

- All 118 app logic tests passed locally, including supported matches/budgets, feedback, compatible observations, strategy decisions, legacy-cycle stability and non-mutation. The local SQLite backend suite passed 55 tests with one PostgreSQL-only skip. Web export passed. Final source CI covers TypeScript/lint/dependencies, iOS export, PostgreSQL and security scans. Receipts are recorded in PR 43.
- Local device inventory found no connected iPhone/iPad or iOS device-control CLI. Native tests below are NOT RUN.
- No local production admin credential is configured, so production analytics were not read. No retention percentage, cohort or positive-user result has been fabricated. These source metrics are not yet deployed.
- Apple browser control remains under the pending manual verification handoff. No browser UI test or Apple-form update is claimed.

## Exact-candidate iPhone acceptance matrix — all NOT RUN

| Scenario | Required observation |
| --- | --- |
| First task | On a fresh install, choose a supported and an unfamiliar goal; inspect the preview, reach a relevant task without a mandatory full survey, and finish it. |
| Short/long roadmap | Find the current stage and next-cycle suggestion. Verify the task and the suggestion agree and do not promise mastery. |
| Large text/small display | Use the smallest supported display and the largest accessibility text. Read instructions and reach every action without clipping or a trapped scroll area. |
| VoiceOver | Navigate by headings/controls; hear labels, selected state, task changes and errors; retain a logical focus order. |
| Keyboard | Enter a custom goal, brief, note and numeric result; keep the focused field and save action reachable; dismiss the keyboard normally. |
| Navigation/save interruption | Type a note and immediately swipe back/replace the route. Confirm a successful save or a retained screen/error, and confirm no old note overwrites a newer one. |
| Offline/reconnect | Complete a task and edit local results offline, reconnect, and verify local retention and one operational completion/reward. Numeric observations must not appear in cloud progress events. |
| Upgrade | Upgrade without uninstalling; retain plan, protected preferences, mission history, notes and XP. |
| Account boundary | Sign out, attempt protected routes, and switch accounts. Retained member work must not become another account's work. |
| Results | Compare matching units/directions and check lower-is-better, unchanged values, corrections, and changed goals. Never display an unrelated goal's trend. |
| Permissions/reminders | Decline/allow relevant permissions and cross local midnight/foreground return. Keep the app useful after denial. |

## Retention evaluation — NOT COLLECTED

Use aggregate eligible counts together with next-day/week return-to-practice and repeat completion. Keep app-session returns separate. Do not pool a first-task completion from an old release into proof of the new candidate's effect. Separate voluntary feedback from measured return behavior. Observe actual users over the required windows; report sample sizes and uncertainty instead of treating a small percentage as product proof.
