# Build 36 practice loop

Includes the legal/accessibility source fixes from PR 48, plus the six requested improvements below. Version 1.0.1 (36), runtime 1.0.1. No extra native module is introduced.

1. **Simpler completion:** guided missions ask for one 2–3 sentence summary reused as the media description. The full summary can be retained up to 1,200 characters, including older draft notes. Existing four steps, media evidence, quiz, consent, account ownership and daily locks remain enforced. The duplicate ready-screen summary field is removed; optional completed-task tuning is collapsed.
2. **Stronger teaching:** Learn shows the current mission's actual practice action, finish line and a daily focus. The seven focuses cover defining the result, fair repetition, identifying a gap, one adjustment, recall, a small variation and evidence review. The third quiz question checks that daily focus; two questions retain the domain lesson. API responses, debugging, Git and lighting get their own lessons/scenarios. This is a curated teaching improvement, not deep understanding of every goal.
3. **Clear Today:** the primary action identifies and opens the next missing stage directly. A complete saved step set leads to evidence; accepted evidence leads to the canonical quiz. The card previews the actual practice action rather than a generic description. Completed work remains reviewable, and the next-day gate stays intact.
4. **Account loading:** compatible public service checks are reused for two minutes across welcome/account, in-flight calls stay single-flight, unavailable/incompatible responses are not cached, retry is explicit and account POST requests are never automatically repeated. Timeout copy recommends trying sign-in after an uncertain registration result. Cache never substitutes for authenticated API checks.
5. **Honest accountability:** the evidence screen and review labels explain that file/summary consistency and personal attestations do not establish technique, effort or authenticity. Passing a quiz is not proof of mastery.
6. **Useful engagement:** completed Today offers a one-tap optional usefulness response. It is stored with the attempt and informs the next cycle using existing adaptation; it does not grant XP or upload private notes/media. Existing consented analytics can measure return cohorts, and local feedback/observations can be reviewed through existing progress/export. Real retention and learning outcomes still require real use.

## Evidence and limits

- 151 app logic tests pass, including stage routing, seven daily teaching checks, topic-specific lessons, canonical quiz completion, a combined summary longer than 500 characters, compatible warm-up reuse and incompatible-result retry.
- Live observations on November 30: the first health request returned 200 in 22.828 seconds, the next in 0.345 seconds; public configuration returned API 1.2.0 and email ready in 0.287 seconds. This demonstrates variable response time; it does not establish the cause or prove cold starts are fixed.
- The confirmed Render workspace still lists only Donorward and vadtaldham. RISE hosting settings and backend deployment are unavailable through that connection. No paid plan, keep-alive cron, hosting change or backend deployment was made.
- Native iPhone layout, accessibility, permissions and interrupted-save QA remain unverified. The owner's Apple browser handoff is still pending. No perfect-score or legal-compliance guarantee is made.
- See TESTFLIGHT_BUILD_36.md for the successful build/upload receipt and pending external beta review.


## Release security fix

The first EAS attempt `c7526606-b811-4cc2-ab75-584a28cc7016` was canceled without a binary when exact-source CI detected newly listed [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), a Windows batch-command injection issue in cross-spawn. The project now overrides cross-spawn to patched 7.1.0; the lockfile and installed tree were updated. A fresh dependency audit reports zero critical, high or moderate findings.

Apple reported no Build 36 before retry. The TestFlight gate permits an explicit same-number retry only for canceled attempts with no binary, a bounded complete inventory, valid build numbers and no active/finished same-number attempt or higher build. The public App Store gate retains its strict default. Regression cases cover those exclusions. See the final receipt for the replacement build and submission IDs.
