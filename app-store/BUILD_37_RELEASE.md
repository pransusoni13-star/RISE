# RISE 1.0.2 (37) release receipt

Verified 2 December 2026. Build 37 is uploaded, processed and available for internal TestFlight testing. External testing is **waiting for Apple's beta review**; it is not yet confirmed available to public testers.

| Item | Verified value |
| --- | --- |
| Binary source commit | `21488104af14e880099568b8c16f153c3ca668d6` |
| Version / build / update runtime | `1.0.2` / `37` / `1.0.2` |
| EAS build | `6538ae24-cc53-437d-adfa-035398061b26` — FINISHED |
| Successful EAS submission | `e1a38772-cc0b-433d-b446-14e87a3d70c6` — FINISHED |
| Apple build ID | `84ec52a8-cf49-4bf2-9add-2b94c0aaca16` |
| Apple processing / internal state | VALID / IN_BETA_TESTING |
| Apple external state | WAITING_FOR_BETA_REVIEW |
| SHA-256 | `4725da88bddd3f0b0392a2622365933ccdce280e8c1fa6f9dc9381622e4d5f2e` |

[Binary CI](https://github.com/pransusoni13-star/RISE/actions/runs/46764962232) passed. [Build source PR](https://github.com/pransusoni13-star/RISE/pull/51) remains a draft. [RISE Public Beta](https://testflight.apple.com/join/gwYy6GNr) is assigned and enabled; Apple's approval controls external Build 37 availability.

Testing/review notes were saved and read back. The beta review demo login was verified. Static IPA inspection confirmed the native screen-capture module and found no unresolved secret-pattern findings after triage. Windows inspection cannot execute the iOS app or validate its native behaviour.

The first submission remained queued and was cancelled after confirming no Apple Build 37 existed. The successful retry uploaded the **same finished binary**, with no duplicate rebuild. The cancelled submission was `a03acd84-5d82-49df-9e81-a129252c073e`.

Compatible JavaScript updates are documented separately in `TOUR_COPY_AND_MEMORY_CHANGES.md`; they do not change the native build number or prove that a tester has installed the update. This receipt does not claim App Store production review or public release approval.
