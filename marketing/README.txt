Rize marketing workflow
=======================
Canonical site: https://rise-daily-skill-missions.vercel.app
Public contact and required outreach sender: rise.app13@gmail.com

Articles are original structured content in posts.json. Generate public HTML,
canonical metadata, Article schema, sitemap and RSS with:
  backend/.venv/Scripts/python.exe -X utf8 marketing/generate-site.py
Validate with:
  backend/.venv/Scripts/python.exe -X utf8 marketing/test_site.py
Generated output is committed. Keep the Expo app's root page intact.
No automatic publishing to other people's blogs or fabricated endorsements.
Weekly publishing is a Codex scheduled task, requiring this device and working
account access. Editorial pitches are separate, individually tailored messages.

Deployment target (verify before every release):
  team rise-2e4b / team_PtSZcbFFS8Mfw980WEom37s4
  project rise-daily-skill-missions / prj_OFHDZURVatQAad7ItGA1pr1oap1Y
The connected Vercel MCP account currently differs; the existing CLI login
can access this target. Never substitute another team or create a duplicate.
Use the repository's .vercelignore to exclude private files and SDK scratch.

CrossIndie preparation, NOT active advertising
============================================
Provider: https://crossindie.com/ad-policy
Privacy: https://crossindie.com/privacy
Official runtime: vendor/crossindie-sdk-runtime (MIT, pinned and unmodified;
SHA256 provenance is checked). It is imported directly without development deps.
Default flags are OFF and no sample publisher ID is used.
The Settings entry appears only with explicit configuration; the iOS screen
requires a user action before mounting the SDK. No rewards for ad interactions.
The website does not load ads or loosen its security policy for this feature.

Before activation:
1. Verify the app is live publicly on the App Store, not just TestFlight.
2. Register the actual owned iOS app using the RISE mailbox, meet the provider's
   current eligibility and terms, verify ownership, and obtain publisher approval.
3. Supply an approved general-audience banner and real publisher ID. Check
   children's/teen suitability, privacy labels, the privacy manifest, regional
   consent needs, third-party data use and App Review notes against real SDK
   behaviour. Do not claim approval or legal compliance from this checklist.
4. Review current provider terms and privacy notice for changes. Keep the policy
   and Discover screen accurate, and test privacy/focus/error handling on iPhone.
5. Set EXPO_PUBLIC_CROSSINDIE_APP_ID and explicitly enable the boolean flag only
   in the intended release. Validate an actual release before distributing it.
   Do not generate impressions in automated tests or use test traffic for credits.

Known release boundary: Build 40 is already in TestFlight. This work does not
upload a new iOS build or activate ads in Build 40.

Verified editorial submission sources (December 8, 2026):
9to5Mac Indie App Spotlight: michaelb@9to5mac.com
  https://9to5mac.com/guides/indie-app-spotlight/
MacStories / John Voorhees: voorhees@macstories.net
  https://johnvoorhees.co/
Tapscape editors: support@tapscape.com
  https://www.tapscape.com/contact-us/
BetaKit uses its pitch form; prepare a Canadian indie story rather than guessing
an email address: https://betakit.com/contact-us/
No paid reviews, guaranteed coverage, invented metrics or fabricated founder quotes.
