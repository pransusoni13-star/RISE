"""Apply the verified public release to evergreen acquisition pages.

Keep dated beta articles and beta-specific resources as history. Do not turn
TestFlight instructions into App Store instructions with a blind URL swap.
"""
import html
import json
from pathlib import Path

STORE = 'https://apps.apple.com/ca/app/rize-daily-skill-missions/id6817547191'


def publish_store_launch(public, write, page, origin, email):
    state = json.loads((public.parent / 'marketing/app-store-launch-state.json').read_text())
    if not (state.get('publicLive') and state.get('listingIdentityVerified')
            and state.get('appId') == 6817547191 and state.get('storeUrl') == STORE):
        return
    # The shared download CTA is current, even on a dated beta-era article.
    old = '<p>Try guided missions in the public iPhone beta. TestFlight is required; this is not a public App Store release.</p><a class="button" href="https://testflight.apple.com/join/gwYy6GNr">Join the iPhone beta'
    new = f'<p>Rize is now available for iPhone on the App Store. Free to download; a Rize account is required.</p><a class="button" href="{STORE}">Get Rize on the App Store'
    for path in public.rglob('*.html'):
        value = path.read_text(encoding='utf-8')
        if old in value:
            path.write_text(value.replace(old, new), encoding='utf-8')

    cta = f'<p><a class="button" href="{STORE}">Get Rize on the App Store <span aria-hidden="true">↗</span></a></p><p class="byline">Free · iPhone · iOS 16.4 or later · 13+ · Rize account required</p>'
    schema = {'@context': 'https://schema.org', '@type': 'SoftwareApplication',
              'name': 'Rize: Daily Skill Missions', 'alternateName': ['RISE', 'Rize app'],
              'operatingSystem': 'iOS 16.4 or later', 'applicationCategory': 'EducationalApplication',
              'softwareVersion': '1.0.2', 'url': origin + '/about-rize', 'installUrl': STORE,
              'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'CAD'},
              'sameAs': ['https://www.instagram.com/rize.app0/']}

    def publish(slug, title, description, body, structured=None):
        document = page('/' + slug, title, description, body, structured)
        document = document.replace(old, new)
        # Remove the beta-only early CTA injected by the legacy template.
        early = '<p><a class="button" href="https://testflight.apple.com/join/gwYy6GNr">Try Rize on iPhone</a><br><span class="byline">Free public beta · requires Apple TestFlight</span></p>'
        write(slug + '.html', document.replace(early, ''))

    publish('start', 'Get Rize on the App Store',
            'Download Rize: Daily Skill Missions for iPhone. Choose a goal and follow a short guided practice session.',
            f'<p class="eyebrow">Now on the App Store</p><h1>A goal. A clear next step.</h1><p class="lede">Choose one skill. Learn from an example, make an attempt and check what you learnt.</p>{cta}'
            '<section><h2>Your first mission</h2><ol><li><strong>Download Rize.</strong> Open the App Store link on your iPhone and tap Get.</li><li><strong>Create or sign into your account.</strong> Choose a goal and 5, 10 or 20 minutes.</li><li><strong>Make one useful attempt.</strong> Follow the guided steps, save your reflection and evidence, then take the daily quiz.</li></ol><p>Use the Tour button whenever you need help finding your way.</p></section>'
            f'<section><h2>Need a hand?</h2><p>Search <strong>Rize: Daily Skill Missions</strong> in the App Store. If you are already testing, keep your saved work and update carefully rather than deleting the app as a first troubleshooting step.</p><p>Contact <a href="mailto:{email}">{email}</a> with the screen and steps if you get stuck. Do not include passwords or private work.</p></section>'
            '<section><h2>Try an example first</h2><p><a href="/examples">Worked study, coding and photography examples</a> · <a href="/challenge">Free web study challenge</a></p></section>', schema)

    publish('about-rize', 'Rize — daily skill missions for iPhone',
            'Rize turns a skill goal into a focused daily practice mission. Now free on the App Store for iPhone.',
            f'<p class="eyebrow">Built in Brampton · Now on the App Store</p><h1>One skill.<br>One useful attempt.</h1><p class="lede">Turn a broad goal into a clear practice session with Rize.</p>{cta}'
            '<section><h2>Learn. Practise. Reflect.</h2><p>Choose 5, 10 or 20 minutes. Follow four guided steps with resource links. Save a summary and photo, screenshot or short video, then check your understanding with a quiz.</p></section>'
            '<section><h2>Keep the lesson.</h2><p>Saved attempts and milestones help you see what you have practised and what comes next. Examples, hints and explanations support another attempt. Completing a mission records practice; it does not certify mastery.</p></section>'
            f'<section><h2>Independent and free.</h2><p>Rize: Daily Skill Missions is developed by Aayush Soni in Brampton, Ontario, Canada. Version 1.0.2 has no purchases, subscriptions or advertising. Questions and feedback are welcome at <a href="mailto:{email}">{email}</a>.</p><p><a href="/press">Press information</a> · <a href="/blog">Practice journal</a></p></section>', schema)

    release = f'''Rize: Daily Skill Missions launches on the App Store

Brampton, Ontario, Canada — December 17, 2026

Independent developer Aayush Soni has released Rize: Daily Skill Missions for iPhone on the App Store. Version 1.0.2, Build 43, is free to download. A Rize account is required.

Users choose a skill goal and a 5, 10 or 20-minute session. Guided missions connect learning resources with a practical attempt, a summary, photo or video evidence and a quiz. Saved work and milestones connect daily sessions to a longer goal. The replayable tour helps users find the main features.

This release has no purchases, subscriptions or advertising. Rize supports educational practice and self-improvement; it does not certify mastery or promise independently measured learning or retention gains.

The developer welcomes independent testing and feedback on mission clarity, accessibility and learning examples. Coverage and opinions remain the journalist's own.

App Store: {STORE}
Website: {origin}/about-rize
Press contact: Aayush Soni, {email}
'''
    write('press-assets/press-release.txt', release)
    write('press-assets/factsheet.txt', f'Rize: Daily Skill Missions\nDeveloper: Aayush Soni\nLocation: Brampton, Ontario, Canada\nStatus: available on the Canadian App Store\nVersion: 1.0.2 (43)\nPrice: Free, account required\nPlatform: iPhone, iOS 16.4 or later\nAge rating: 13+\nApp Store: {STORE}\nContact: {email}\nNo independently measured learning or retention gains are claimed.\n')
    paragraphs = ''.join(f'<p>{html.escape(p)}</p>' for p in release.split('\n\n')[2:])
    publish('press', 'Rize App Store launch — press room',
            'Rize: Daily Skill Missions launches on the App Store. Product facts, developer details and press contact.',
            f'<p class="eyebrow">Press room · December 17, 2026</p><h1>Rize is on the App Store.</h1><p class="lede">A clear practice mission for the skill you want to build.</p>{cta}<section><h2>Rize: Daily Skill Missions launches for iPhone</h2>{paragraphs}</section><section><h2>Press resources</h2><ul><li><a href="/press-assets/press-release.txt">Launch release</a></li><li><a href="/press-assets/factsheet.txt">Factsheet</a></li><li><a href="/press-assets/rize-icon.png">App icon</a></li></ul><p>Contact the developer for screenshot provenance or further information. No review or endorsement is implied.</p></section>')

