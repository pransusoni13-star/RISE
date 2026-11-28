# Final practice candidate — Build 32

Build 32 includes the measurable-practice features described in MEASURABLE_PRACTICE_BUILD_31.md plus a final sign-in recovery correction. Build 31 was stopped before completion because this correction changes runtime behavior.

When cloud restoration changes the saved goal or focus, it now clears the previous goal's local practice brief and feedback, starts a fresh calendar cycle, and resets its practice-cycle counter. Existing mission/XP history remains. Restoring the same goal retains its local brief, cycle/date and preferences. Protected preference handling remains unchanged.

A regression test exercises both changed and unchanged cloud goals, checks that the new plan begins on day one, and verifies the old action does not leak into a different goal. Final candidate checks and release receipts follow.

Exact-build phone/visual/accessibility QA, retention evidence, final screenshots, Apple verification and public submission remain pending. No universal or 10/10 claim is made.
