"""Write the App Store launch pages before adding links to topic resources."""
import html
import json

STORE = 'https://apps.apple.com/ca/app/rize-daily-skill-missions/id6817547191'


def require_store_release(path):
    """Stop before writing if a failed lookup or wrong listing replaced the verified receipt."""
    state = json.loads(path.read_text(encoding='utf-8'))
    if not (state.get('publicLive') is True and state.get('listingIdentityVerified') is True
            and state.get('appId') == 6817547191 and state.get('storeUrl') == STORE
            and state.get('listingHttpStatus') == 200 and state.get('country') == 'ca'):
        raise ValueError('Verify the Canadian Rize App Store listing before rebuilding the public site.')


def publish_store_launch(write, page, origin, email):
    cta = f'<p><a class="button" href="{STORE}">Get Rize on the App Store <span aria-hidden="true">↗</span></a></p><p class="byline">Free · iPhone · iOS 16.4 or later · 13+ · Rize account required</p>'
    schema = {'@context': 'https://schema.org', '@type': 'SoftwareApplication',
              'name': 'Rize: Daily Skill Missions', 'alternateName': ['RISE', 'Rize app'],
              'operatingSystem': 'iOS 16.4 or later', 'applicationCategory': 'EducationalApplication',
              'image': origin + '/press-assets/rize-icon.png', 'url': origin + '/about-rize', 'installUrl': STORE,
              'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'CAD'},
              'sameAs': ['https://www.instagram.com/rize.app0/', 'https://www.youtube.com/@RizeDailySkillMissions']}

    def publish(slug, title, description, body, structured=None):
        document = page('/' + slug, title, description, body, structured)
        write(slug + '.html', document)

    publish('start', 'Get Rize on the App Store',
            'Download Rize: Daily Skill Missions for iPhone. Choose a goal and follow a short guided practice session.',
            f'<p class="eyebrow">Now on the App Store</p><h1>Practise one skill<br>in five minutes.</h1><p class="lede">Rize gives you a short lesson, four steps to try and a quiz to see what stuck.</p>{cta}'
            f'<div class="store-qr"><img src="/growth-assets/qr-app-store.svg" width="136" height="136" alt="QR code for the Rize App Store listing"><p>On a computer? Scan with your iPhone camera to <a href="{STORE}">open Rize in the App Store</a>.</p></div>'
            '<section><h2>Your first mission</h2><ol><li><strong>Download Rize.</strong> Open the App Store link on your iPhone and tap Get.</li><li><strong>Create a Rize account or sign in.</strong> Choose a goal and 5, 10 or 20 minutes.</li><li><strong>Try your first mission.</strong> Practise the steps, save a short summary with a photo, screenshot or video, then take the quiz.</li></ol><p>Use the Tour button whenever you need help finding your way.</p></section>'
            f'<section><h2>Need a hand?</h2><p>Search <strong>Rize: Daily Skill Missions</strong> in the App Store. If an update stalls, keep the app installed to protect your saved work.</p><p>Contact <a href="mailto:{email}">{email}</a> with the screen and steps if you get stuck. Do not include passwords or private work.</p></section>'
            '<section><h2>Try an example first</h2><p><a href="/examples">Worked study, coding and photography examples</a> · <a href="/challenge">Free web study challenge</a></p></section>', schema)

    publish('about-rize', 'Rize — daily skill missions for iPhone',
            'Rize turns a skill goal into a focused daily practice mission. Now free on the App Store for iPhone.',
            f'<p class="eyebrow">Built in Brampton · Now on the App Store</p><h1>Know what to<br>practise today.</h1><p class="lede">Pick a skill and choose 5, 10 or 20 minutes. Rize turns your goal into a daily mission with an example, four steps and a quiz.</p>{cta}'
            '<section><h2>Try a photography mission</h2><p>Take a photo of a mug. Is anything in the background crossing the handle? Move sideways and take a second photo. Which frame makes the handle easier to see?</p><p><a href="/examples">Try a free example in photography, coding or studying</a> without an account.</p></section>'
            '<section><h2>Keep a record of what changed</h2><p>In the app, save a short reflection and a photo, screenshot or video. Take the quiz and use your milestones to plan your next session.</p><p><a href="https://youtube.com/shorts/CA0CXsOvh0s">Watch the 18-second introduction on YouTube</a>.</p></section>'
            f'<section><h2>Made in Ontario</h2><p>Rize: Daily Skill Missions is developed by Aayush Soni in Brampton, Ontario, Canada. Version 1.0.2 has no purchases, subscriptions or advertising. Questions and feedback are welcome at <a href="mailto:{email}">{email}</a>.</p><p><a href="/press">Press information</a> · <a href="/blog">Practice journal</a></p></section>', schema)

    release = f'''Rize: Daily Skill Missions launches on the App Store

Brampton, Ontario, Canada — December 17, 2026

Independent developer Aayush Soni has released Rize: Daily Skill Missions for iPhone on the App Store. Version 1.0.2, Build 43, is free to download. A Rize account is required.

Users choose a skill goal and a 5, 10 or 20-minute session. Guided missions connect learning resources with a practical attempt, a summary, photo or video evidence and a quiz. Saved work and milestones connect daily sessions to a longer goal. The replayable tour helps users find the main features.

This release has no purchases, subscriptions or advertising. A completed mission records practice. It does not certify mastery or guarantee results.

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
            f'<p class="eyebrow">Press room · December 17, 2026</p><h1>Rize is on the App Store.</h1><p class="lede">A clear practice mission for the skill you want to build.</p>{cta}<section><h2>Rize: Daily Skill Missions launches for iPhone</h2>{paragraphs}</section><section><h2>Press resources</h2><ul><li><a href="/press-assets/press-release.txt">Launch release</a></li><li><a href="/press-assets/factsheet.txt">Factsheet</a></li><li><a href="/press-assets/rize-icon.png">App icon</a></li></ul><p>Contact the developer for screenshots or interview requests.</p></section>')
