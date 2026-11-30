# Learning-flow fixes after Build 33

These source changes are not in the immutable, public TestFlight Build 33. A subsequent native release requires a new build number; no OTA update or new binary is published by this change.

- A first mission start opens Learn with its short lesson and example. Resumed practice and completed work open Action directly. No new onboarding questions or completion requirements were added.
- Seven introductory lesson topics now have 21 scenario questions with short answers and explanations, replacing the three repeated generic questions. Stable per-mission answer ordering prevents rerenders from changing the correct answer midway through an attempt.
- Custom Beyblade missions retain their topic through all seven tasks and through lesson quiz navigation. Reaction speed no longer accidentally matches React programming.
- Unknown/prototype-like topic names fall back safely to the general lesson. Quiz topics and answer ordering do not change completion/reward gates or establish independent mastery.
- The Today skill label has a flexible width so long names can wrap beside the time indicator.

127 logic tests pass, including first-start/resume behavior, correct-answer preservation during ordering, cross-topic quiz differences, actual seven-task Beyblade plans and invalid topic recovery. Final TypeScript/lint/dependency checks and iOS export are recorded with the PR checks. Native iPhone layout and accessibility are still unverified; no perfect quality score is claimed.
