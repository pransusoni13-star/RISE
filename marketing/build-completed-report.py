"""Human-readable delivery history, separate from prepared campaign concepts."""
import json
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT=Path(__file__).resolve().parent
ledger=json.loads((ROOT/'growth-action-ledger.json').read_text(encoding='utf-8'))
lines=['RIZE - COMPLETED FREE MARKETING AND RESOURCE WORK','Updated December 10, 2026 (Toronto). No paid marketing purchased.','',
 'These records distinguish published resources, sent enquiries and prepared materials.',
 'They do not establish coverage, partnerships, attributed installs or retention gains.','',
 'THIS ROUND - VIDEO DISCOVERY AND FREE PUBLISHING ACCESS',
 '- Published matching VideoObject metadata and a dedicated video sitemap for the three lessons; robots.txt advertises it.',
 '- Eleven content/search metadata checks and full CI passed on source 14cd23b. Three live resources matched local bytes.',
 '- Sent one IndexNow notification for /videos after ownership and availability checks; HTTP 200 confirmed receipt, not indexing.',
 '- Verified Metricool’s official Free connector route and suggested it. No confirmed connection, social post or schedule.',
 '- Prepared three vendor-neutral post records with captions and public media links; all remain unpublished.',
 '- Refreshed Apple roster at 7:55 PM Toronto December 10: 27 unique installed testers. No growth attribution claimed.',
 '- Manual CAPTCHA handoff respected; no browser use or new outreach emails in this round.',
 '', 'PREVIOUS ROUND - THREE NEW VISUAL LESSONS',
 '- Published /videos and a seventeen-file ZIP: three 20-second vertical lessons, posters, SVG poster sources, captions and post copy/transcripts.',
 '- Study: keep the condition. Coding: predict, compare and rerun. Photography: inspect a background overlap and compare frames.',
 '- Each final MP4 is 1080 x 1920 at 24 fps, silent, and passed a full playback decode.',
 '- All fifteen scenes visually reviewed; one cramped label corrected before publication.',
 '- Ten site/content/archive checks and full CI passed on video source 9d01ec6.',
 '- Twenty-three live public pages/assets matched the reviewed local bytes, including all three MP4s and the ZIP.',
 '- Published resources remain separate from social distribution. No new email or social post sent in this round.',
 '', 'PREVIOUS FREE OUTREACH ROUND',
 '- Submitted Betabound’s free beta announcement; Thanks for submitting the form. confirmed receipt. Review pending.',
 '- Sent two individually reviewed free editorial enquiries: iDB and MobileSyrup. Both Gmail sends confirmed.',
 '- Refreshed Apple tester roster: 27 unique installed testers on December 10. The 100-tester target is unmet.',
 '- Reviewed new mail: no new partnership acceptance; paid-placement enquiry closure respected.',
 '- The Useful Apps $0 listing is prepared with newsletter unchecked; protected CAPTCHA requires a human click.',
 '', 'PREVIOUS HELP-FIRST ROUND',
 '- Published an original help-first community conversation: goal, obstacle, small attempt and observation.',
 '- Three live resources match source c571eb5; full CI passed and the public guide/link were checked in the browser.',
 '- Sent a tailored free-resource contribution enquiry to HelpBnk from RISE Gmail; Message sent confirmed.',
 '- HelpBnk acceptance, community publication and resulting installs are unconfirmed.',
 '', 'PREVIOUS ACQUISITION TOOLS ROUND',
 '- Published /invite with a fixed preview, user-initiated sharing, copy and email/text draft alternatives.',
 '- Published /beta-session: one mission, three feedback questions and the direct beta invitation.',
 '- Published and linked an editorial brief with founder introduction, positioning, FAQ and three story angles.',
 '- Published a voluntary adult-community host brief; no host or partnership is claimed.',
 '- Eleven live pages/assets matched local bytes; both new pages visually checked at 393 x 852.',
 '- Copy worked live; unavailable native sharing recovered with a fallback. Six share logic tests passed.',
 '- Native iPhone sharing and acquisition uplift are unverified. No new outreach sent in this round.',
 '', 'PREVIOUS ROUND',
 '- Published a revised /start page with direct TestFlight installation as its first main action.',
 '- Replaced five installation instructions with three grouped steps; made the app-account requirement explicit.',
 '- Visually checked the live page at 393 x 852. Its install button is above the fold and reaches the correct Rize invitation.',
 '- Sent a tailored unpaid local-story enquiry to Brampton Focus from RISE Gmail after an exact duplicate check.',
 '- Refreshed the Apple tester roster: 27 unique installed testers, not a count of users online or retained users.',
 '- Nine content/archive tests and full CI passed on install-page source 5c82fc9.',
 '- TikTok remains logged out; its terms-approval question is pending. No new social post or bio edit was made.','',
 'ALL CONFIRMED INITIAL EMAIL OUTREACH - 14 CONTACTS',
 '1. 9to5Mac / Indie App Spotlight: independent editorial consideration.',
 '2. MacStories / John Voorhees: independent editorial consideration.',
 '3. Tapscape: editorial consideration; later paid offer declined.',
 '4. Bramptonist: local founder/community story.',
 '5. Brampton Entrepreneur Centre: free local support enquiry.',
 '6. Sheridan EDGE / Firuzan Mistry: voluntary community practice pilot enquiry.',
 '7. Sheridan Student Union / Mehak Tariq: relevant adult club enquiry.',
 '8. Bisakha Datta: unpaid photography mini-lesson enquiry.',
 '9. iPhone Life: independent app review enquiry.',
 '10. AppAddict: independent TestFlight review enquiry.',
 '11. Brampton Focus / Don McLeod: unpaid local community-story enquiry.',
 '12. HelpBnk / official enquiry contact: free practical-resource contribution and posting-rule enquiry.',
 '13. iDownloadBlog / news-tip route: independent iPhone beta editorial consideration.',
 '14. MobileSyrup / Jonathan Lamont: independent Canadian developer-story consideration.',
 'No acceptance, positive opinion, placement, pilot or resulting install is inferred from sending.','',
 'FORMS AND REPLIES',
 '- BetaKit editorial form: receipt confirmed.',
 '- Betabound beta announcement: receipt confirmed December 10; review pending, no public post claimed.',
 '- Shutter Bug Academy form: submitted once; no delivery confirmation observed. Kept separate from confirmed sends.',
 '- Sheridan EDGE clarification reply: sent a specific voluntary adult-pilot proposal; no agreement confirmed.',
 '- Tapscape/WebOrange reply: declined paid guest posting; no money committed.',
 '- Private duplicate/contact/suppression records maintained. No same-day repeated follow-up or bulk email campaign.','',
 'DISCOVERY, SEARCH AND STORE PREPARATION',
 '- CodeWing: public listing published, developer ownership verified, correct developer name, six features and website/TestFlight links saved.',
 '  https://www.codewing.app/platforms/ios/rize-daily-skill-missions',
 '- Temporary Apple ownership code removed; original beta description restored by readback.',
 '- Google Search Console: RISE-account ownership verified; sitemap report showed Success and 22 discovered pages.',
 '- The newer organiser page is in the website sitemap. Google discovery does not prove indexing or traffic.',
 '- IndexNow: nine earlier changed URLs accepted with HTTP 202; /videos subsequently received HTTP 200. Indexing was not confirmed.',
 '- Published canonical metadata, sitemap, robots instructions and article RSS.',
 '- App Store Connect: draft en-CA description and keywords saved and verified. This was not a public App Store review submission.',
 '- GitHub repository About description, homepage and relevant topics updated; source work is reviewable in PR 64.','',
 'APP SHARING AND TESTFLIGHT',
 '- Build 41 released to internal and public TestFlight groups with verified testing/review notes.',
 '- Optional count-only progress sharing has a preview and excludes private goals, evidence, account identifiers and notes.',
 '- Friend invitations explain TestFlight. CrossIndie remains off pending a public App Store listing and provider approval.',
 '  https://testflight.apple.com/join/gwYy6GNr','',
 'PUBLISHED OWNED PAGES - COMPLETE SITEMAP INVENTORY']
urls=[n.text for n in ET.parse(ROOT.parent/'public/sitemap.xml').findall('.//{*}loc')]
lines += urls
lines += ['', 'PUBLISHED RESOURCE FILES - COMPLETE GROWTH-ASSET INVENTORY']
lines += ['https://rise-daily-skill-missions.vercel.app/growth-assets/'+p.name for p in sorted((ROOT.parent/'public/growth-assets').iterdir()) if p.is_file()]
lines += ['', 'PREPARED MATERIAL LIBRARY - NOT EXTERNAL PUBLICATION',
 '- Original 1,040 topic-format materials preserved; 100 additions bring the combined library to 1,140.',
 '- Combined ZIP and offline searchable index: campaign-pack-1140/.',
 '- Includes copy, handouts, production scripts, article outlines and participant-permission workflows.',
 '- 52 original SVG practice graphics and 156 PNG variants exist; these are teaching artwork, not iPhone screenshots.',
 '- Eleven videos published as downloads: seven challenge cards, one 16-second explainer and three new 20-second visual lessons.',
 '- 52 text worksheets, four printable PDFs (six reviewed pages), three audience ZIPs and three QR destinations are published.',
 '- Founder/editorial brief, three story angles and the voluntary host guide are published. Follow-up template remains prepared.',
 '- Filming, social publication, source verification, recipient fit and participant permission remain required where specified.',
 '- Existing TikTok videos made by the owner are not counted as campaigns published by this agent.']
manifest=json.loads((ROOT/'campaign-pack-1140/manifest.json').read_text(encoding='utf-8'))
formats=Counter(row['format'] for row in manifest['entries'])
lines += ['', 'ALL 1,140 MATERIALS - FORMAT INVENTORY',
          '57 track/topics x 20 formats. Every individual material is listed in full-marketing-register.txt.',
          'These counts describe prepared materials, not published campaigns.']
for name,count in sorted(formats.items()):
    lines += [f'{name}: {count}']
lines += ['', 'ALL DELIVERED ACTIONS FROM THE 75-ACTION LEDGER']
for row in ledger['actions']:
    if row['status']=='delivered': lines += [f"{row['id']:02}. {row['action']}"]
lines += ['', 'Full remaining list: not-completed.txt.',
          'Full 75-action and 1,140-concept register: full-marketing-register.txt.',
          'No claim that every free website or possible tactic worldwide has been exhausted.']
(ROOT/'completed-marketing.txt').write_text('\n'.join(lines)+'\n',encoding='utf-8')
print(f'Wrote delivery history with {len(urls)} public pages and 14 initial email contacts.')
