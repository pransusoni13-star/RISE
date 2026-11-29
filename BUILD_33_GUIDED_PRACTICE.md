# Build 33 — compact guided daily practice

Build 33 combines the saved-plan and progress behavior of earlier builds with the simpler daily practice flow. Build 32 is already public in TestFlight and does not change until a new binary is installed.

## Changes

- New-user entry starts with account creation or sign-in. Existing saved plans are preserved. Registration continues to a short goal choice, not the long survey.
- The five-page tour appears after the first plan and can be replayed from Today or Settings. It explains lessons, courses/videos, projects, practice, optional summaries/media, mission quizzes, and Progress.
- Today keeps the mission title, skill, day, duration and completion state visible. Completed missions remain accessible and the next daily unlock is explicit.
- Learn includes a short offline lesson and a worked example for common directions, with a clearly labelled general practice lesson for other directions. Videos are visible; additional resources and projects remain available.
- A completed task links to its three-question lesson quiz. Reviews explain each answer. Cycle quizzes retain their existing rules.
- Quiz results and the legacy skill tree return to the current saved mission through Today instead of opening Action with missing mission data.
- Smaller headings, less copy and decoration, compact cards, neutral black surfaces, white text and green actions. Controls retain at least 44-point targets; large text can scroll rather than being shrunk.
- Setup screens own their safe-area padding, avoiding duplicate top insets under the member header.
- Adaptation waits for two consistent changes or three unchanged observations. A single dip, rebound or tied pair does not trigger a strategy change.

## Verification

All 123 app tests, TypeScript/lint/dependency checks, iOS export and CI/security/backend jobs passed. Build 33 was uploaded and is Testing internally and externally; see TESTFLIGHT_BUILD_33.md for exact source, artifact and distribution receipts. Native iPhone visual fit, VoiceOver, keyboard, fresh-account and upgrade QA still require observation on the exact binary. No phone screenshots have been captured for Build 33. No claim of universal goal understanding, mastery, retention, or a 10/10 rating is made.

Projects, Progress, existing milestones, mission history and private proof storage remain in place. Short lessons are introductory; they are not a complete course for every goal. The three-question lesson quiz is not an independent skill assessment.
