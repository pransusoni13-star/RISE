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
campaign_site.py generates the free challenge, three skill landing pages,
resources, optional sharing cards and partner/creator/community pages.
The worksheets and SVG originals regenerate with the site; rendered PNG/MP4
assets are committed. render-media.cjs accepts locally installed Resvg and
FFmpeg paths to reproduce these original graphics without app dependencies.
launch-copy.txt, content-calendar.txt, email-sequence.json and
research-and-measurement.txt contain the prepared campaign operations.
The email sequence is NOT activated: it requires explicit subscription,
verified sender identification and a tested unsubscribe/suppression flow.
New native sharing UI is source preparation until a later app release.
free-marketing-status.txt records all 25 items, actual outreach and blockers.
ideas-1040.json and its compact text index contain 1,040 draft topic-format
variations, NOT executed campaigns. Rebuild with build-idea-bank.py.
No automatic publishing to other people's blogs or fabricated endorsements.
build-campaign-pack.py expands every concept into a local text material,
production script, editorial outline or permission workflow. It also produces
52 original SVG cards. render-campaign-cards.cjs renders 156 PNG variants with
the existing local Resvg tool; rerun the pack generator to include them in its
ZIP. campaign-pack/index.html is an offline browseable index; manifest.json
explicitly keeps every concept prepared_not_distributed, with no fake evidence.
learning_resources.py adds the worked examples, 52-prompt library, workshop,
installation guide, beta FAQ and website update log to the public site.
render-challenge-series.cjs makes seven original silent video cards and captions.
remaining-actions-status.txt tracks all 75 concrete follow-through actions.
growth-action-ledger.json gives explicit delivered/prepared/partial/dependency
counts. The campaign pack is a material library, not 1,040 published campaigns.
submit-indexnow.py sends only the nine explicitly listed changed public pages,
only with --submit, after checking the live ownership file and each page.
Google ownership is verified as rise.app13@gmail.com. The sitemap was
submitted December 9; its report subsequently showed Success and 22 discovered
pages. Newly added pages may await discovery. No indexing or rankings claimed.
The December 9 overview-page indexing request hit Google's daily quota and was
not accepted. Do not mark the page indexed or repeatedly retry the request.
The owned editable 1.0.2 en-CA App Store description and keywords were saved and
verified by fresh API readback on December 9. No public release was submitted.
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

Release boundary: Build 41 was compiled from commit 71939e7 and uploaded to
Apple on December 9. Apple processing and tester availability are checked
separately; see app-store/build-41-release-status.txt for the latest verified
state. CrossIndie remains disabled. Website assets are separate from the binary.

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

Printable organiser resources
----------------------------
/organiser-kits provides tutor, club and creator ZIPs, four PDFs (six pages),
and HTML alternatives. These resources do not establish a partnership or event.
Rebuild PDFs explicitly with marketing/build-organiser-kits.py (reportlab and
pypdf required). Static public copies are committed; local renders are ignored.
Review every rendered page after changing PDF content.
marketing/build-full-register.py produces the complete 75-action / 1,140-concept
status list from the current ledgers. It does not mark drafts as distributed.

Expanded campaign library
-------------------------
marketing/build-campaign-extension.py preserves the original 1,040 pack and
adds 100 materials (five distinct practice topics in twenty formats). The
campaign-pack-1140 folder contains the combined manifest, offline index and ZIP.
The full register now lists all 1,140 concepts. These remain prepared materials,
not 1,140 externally executed campaigns or acquisition channels.

CodeWing's free public Rize listing is published with verified developer
ownership, website, public TestFlight link and factual feature descriptions:
https://www.codewing.app/platforms/ios/rize-daily-skill-missions
Its temporary Apple ownership marker was removed after verification, and the
original beta description was restored. No Plus or sponsorship option selected.

Free acquisition tools
----------------------
acquisition_resources.py generates /invite, /beta-session and public editorial
and community host briefs. invite.js sends nothing automatically, collects no
contacts and uses no tracking/storage. Run node --test marketing/test-invite.cjs
for share/copy error, cancellation and pending-action checks.
marketing-framework-application.txt links the public source frameworks and
distinguishes our original adaptations from proprietary training or endorsement.

Revenue readiness
-----------------
revenue-path.txt separates the owner's monthly sales target from the current
free beta, with verified audience facts, illustrative purchase arithmetic,
customer discovery questions and prerequisites before a paid offer can launch.
sales-discovery-record.json is an empty record template, not a customer list.
Keep any completed participant notes under ignored marketing/private only.
No checkout, customer subscription or price change was enabled by this work.

New visual lessons
------------------
render-teaching-videos.cjs renders three original twenty-second vertical lessons
with local Resvg and FFmpeg tools. No paid API, stock footage or borrowed music.
The renderer takes absolute local module/encoder paths; tools stay in ignored
scratch and do not become app dependencies. All five scenes per lesson must be
visually reviewed, and each MP4 fully decoded after a render change.
video_resources.py publishes /videos, caption/transcript downloads and a strict
seventeen-file ZIP. These are illustrated exercises, not native app recordings.
Third-party social publishing remains separate from owned-site publication.
The videos page also provides VideoObject metadata and video-sitemap.xml;
robots.txt advertises both sitemaps. These aid discovery without claiming
Google indexing, ranking or a video-result appearance.
submit-indexnow.py --batch video limits its opt-in notification to /videos;
the existing campaign batch remains the default. Verify the live ownership
file before --submit and preserve the receipt without claiming indexing.

Free social publishing access
-----------------------------
free-social-publishing.txt records the official free connector route and the
required account/plan checks. video-publishing-queue.json contains three original
posts and public media URLs, with no schedule or social publication claimed.
Use RISE-owned profiles only, never paid upgrades, boosts or a paid trial.

Public GitHub resource distribution
----------------------------------
github-resource-release.json records the public learning-resource release,
seven uploaded asset hashes and download URLs. The packs contain eleven unique
videos; duplicate copies inside ZIPs are not extra videos. This publication
does not establish viewers, installs, social-network posts or an App Store launch.
build-study-video-bundle.py --output <local-zip-path> reproduces the thirty-file
study-series pack from a strict list of existing public assets and a README.
