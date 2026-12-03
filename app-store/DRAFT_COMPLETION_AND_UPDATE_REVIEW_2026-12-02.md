# Draft completion and update reliability review

2 December 2026. Compatible JavaScript fixes for Build 37, runtime 1.0.2. No native dependency or build-number change.

## Reproduced and fixed

1. **A cleared draft could reappear.** With one save active and another complete snapshot waiting, removal could enter the storage queue before the waiting save. Clear now blocks edits synchronously, drains the save acknowledgement, and removes the draft last. Duplicate clears share the same acknowledgement. Explicit discard remains possible after a save failure; failed removal preserves the current fields and releases the lock for retry.
2. **A completed/left form could regain its resume link.** Finish and foreground unmount now suspend resume only after the last coalesced save settles. Cleanup captures the original deletion generation. Background interruptions still retain resume information.
3. **An update could misreport the installed build.** Release information now prefers the native platform build number, since an OTA manifest can carry a different number. iOS and Android select their own platform's fallback; web reports development.
4. **Repeated update checks could overlap.** Concurrent callers now share one check/download acknowledgement. Failure releases the request lock for retry; rollback directives remain actionable.
5. **A failed update restart was unhandled.** Settings now displays recovery instructions if the native reload rejects.
6. **The Windows lint launcher failed before linting.** Reproduced `expo lint` looking for a nonexistent local `npm/bin/npx-cli.js`. The lint script now invokes the installed ESLint directly using the existing Expo flat configuration, retaining patched dependency versions.

## Regression evidence

- Seven actual-hook tests cover save/clear ordering, edits during removal, failed save/discard, failed removal/retry, finish/unmount ordering and stale-session rejection.
- Six of those seven tests fail against the previous hook source; all seven pass with the fix.
- Five update-service tests cover native build identity, unsupported environments, simultaneous checks, download failure/retry, current versions and rollback directives.
- All 198 app logic tests pass locally. TypeScript, lint, dependency compatibility, CI and iOS export are release gates; publication receipts and their exact source commit are recorded in the pull request after they pass.

These tests execute the real TypeScript hook/service logic with mocked platform/storage APIs. They do not execute iOS, measure physical device memory or prove screenshot protection.

## Remaining external checks

Build 37 remains valid and internally available, with external beta review pending at the last Apple API read. TestFlight notes were read back exactly. Apple approval cannot be completed by a code fix.

The authorised Render workspace was checked again and still does not contain RISE. No unrelated service was modified. Live RISE database rules, resource limits, spending caps and cold-start settings require its owning service connection.

Actual iPhone screen fit, large text, VoiceOver, camera/audio interruptions, low storage, force quit recovery, native capture behaviour and measured memory remain device acceptance checks. Next-week retention and usefulness require real testers. Browser control remains with the user during the pending Apple verification handoff; this review adds no claim of visual QA.
