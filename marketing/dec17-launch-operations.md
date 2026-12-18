# Rize launch operations — December 17, 2026

Rize is publicly available on the [Canadian App Store](https://apps.apple.com/ca/app/rize-daily-skill-missions/id6817547191). App Store Connect also shows version 1.0.2 **Ready for Distribution**, with Build 43 selected.

## Verified external changes

- First talking 3D Reel published: https://www.instagram.com/rize.app0/reel/DhDWAqvhRBo/ . Public AI content label verified. Own Like already selected; like count hidden.
- Second, different classroom Reel natively scheduled for December 17 at 8 PM Toronto. App Store caption saved. AI label selected before scheduling; public label still needs checking after publication.
- Profile bio text and both current captions changed to the verified App Store URL. Instagram web cannot edit the clickable Website field; it still points to TestFlight.
- All 46 Instagram push categories and six optional email categories set Off and verified after reload. Mandatory security notices are not claimed disabled.
- Three individual creator/reviewer enquiries sent from rise.app13@gmail.com, with duplicate checks and Sent confirmations. See `creator-outreach-dec17.json`. No mass follower or celebrity DM campaign sent.
- Five exact screenshot crops uploaded to Apple Asset Library and submitted together. Apple confirmed **5 Items Submitted**, **Waiting for Review**. Submission: `39f6f391-8b56-406a-9984-bcbf20220529`. The public gallery has not yet been replaced.

## Production and automation

The existing daily automation now uses **11 AM and 6 PM America/Toronto from December 18**, with 9 PM reserved for preparation/reconciliation. Two Reels per day maximum. December 17 keeps its existing 8 PM second Reel.

`local-3d-launch-2026-12-18-1100` contains a new public-launch studio film with Jules and Sam, original 124 BPM music, spoken dialogue and the cleaned Today screen. Local render/QA/native scheduling status must be read from its actual manifest and Instagram receipt; intended slot is not scheduling proof.

`local-3d-practice-2026-12-18-1800` contains a separate photography practice story with Ari and Remy, a photography workbench, original 100 BPM music and the cleaned goal-selection screen. It requires rendered visual review before native scheduling.

Current public availability is checked by `check-public-release.py`; `release_copy.py` guards new social copy against stale or mismatched App Store evidence. Distributed videos remain frozen.

Website download guide, overview, press release/factsheet and shared download CTAs have been generated and checked locally. Vercel deployment is blocked by missing Rize-team connector access (403); local preparation is not a live deployment.

## Remaining platform steps

1. On the Instagram phone app: Edit profile → Links → replace the TestFlight link with the App Store URL above.
2. Use the native Story sharing control. Instagram web's current Share panel exposes no Add to Story action. A repost attempt was not verified; do not repeat toggles or claim it succeeded.
3. After Apple approves the five assets, select the cleaned screenshots for public placement where allowed and verify the actual gallery.
4. Restore Vercel access for team `rise-2e4b` before publishing the website changes.

AI disclosure stays on, Ontario, Canada is selected where supported, comments remain on, and like/view counts are hidden where supported. No paid tools, boosts, sponsorships, subscriptions or ad activation are authorized.
