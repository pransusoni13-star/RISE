# TestFlight candidate — Build 32

Build 32 includes the measurable-practice features described in MEASURABLE_PRACTICE_BUILD_31.md plus a final sign-in recovery correction. Build 31 was stopped before completion because this correction changes runtime behavior.

When cloud restoration changes the saved goal or focus, it now clears the previous goal's local practice brief and feedback, starts a fresh calendar cycle, and resets its practice-cycle counter. Existing mission/XP history remains. Restoring the same goal retains its local brief, cycle/date and preferences. Protected preference handling remains unchanged.

A regression test exercises both changed and unchanged cloud goals, checks that the new plan begins on day one, and verifies the old action does not leak into a different goal.

Further source fixes protect unsaved notes when back gestures or route replacements remove the task. Failed saves retain the screen and note. Date-gated screens refresh at local midnight and foreground return; tests cover 23-hour and 25-hour Toronto clock-change days. First-task controls have a separate stronger outline palette, while decorative card borders retain their existing appearance. Contrast tests cover shared foreground colors, primary button text and control outlines in both themes. The header stacks for narrow/larger-text layouts, and the tab bar reserves space as text grows.

113 logic tests passed locally. TypeScript/lint/dependency checks and exports are recorded in CI for the final source commit. These checks do not exercise native gestures, screen readers or interrupted device storage.

## TestFlight authorization and receipt

The owner explicitly requested Build 32 on TestFlight on November 28. It is now uploaded, processed as VALID and IN_BETA_TESTING internally. See TESTFLIGHT_BUILD_32.md for the exact source/artifact/submission receipts. PR 43 remains a draft for final device review. The earlier 10/10 build hold was lifted for this TestFlight candidate; no 10/10 or universal suitability claim is made. Build 31 was canceled.

Exact-build phone/visual/accessibility QA, retention evidence, final screenshots, Apple verification and public submission remain pending. No universal or 10/10 claim is made.

## Verification-clock correction

The first PostgreSQL CI run crossed a real minute boundary during the shared fixed-window login-quota test, which cleared the process limiter and expected the previous database window to remain active. The test now fixes its clock within one window. A separate test verifies rejection before the boundary, Retry-After, and reopening exactly at the boundary. Production quota code and limits are unchanged. Both SQLite and PostgreSQL verification are required for the final commit.
