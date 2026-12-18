"""Generate the public marketing pages; never read environment files or private data."""
import datetime as dt
import html
import json
import re
import shutil
from pathlib import Path
from xml.etree import ElementTree as ET
from campaign_site import generate_campaign
from learning_resources import generate_learning_resources
from organiser_kits import generate_organiser_kits
from acquisition_resources import generate_acquisition_resources
from video_resources import generate_video_resources
from publish_store_launch import publish_store_launch

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
ORIGIN = 'https://rise-daily-skill-missions.vercel.app'
BETA = 'https://testflight.apple.com/join/gwYy6GNr'
EMAIL = 'rise.app13@gmail.com'
e = html.escape


def page(path, title, description, body, structured=None):
    data = json.dumps(structured or {}, ensure_ascii=False).replace('<', '\\u003c')
    if path in {'/about-rize', '/challenge', '/study', '/coding', '/photography'}:
        early_beta = f'<p><a class="button" href="{BETA}">Try Rize on iPhone</a><br><span class="byline">Free public beta · requires Apple TestFlight</span></p>'
        body = body.replace('<section>', early_beta + '<section>', 1)
    return f'''<!doctype html>
<html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} | Rize</title><meta name="description" content="{e(description, quote=True)}">
<link rel="canonical" href="{ORIGIN}{path}"><link rel="stylesheet" href="/press-assets/site.css">
<link rel="alternate" type="application/rss+xml" title="Rize practice journal" href="/blog/feed.xml">
<meta property="og:type" content="{'article' if path.startswith('/blog/') else 'website'}"><meta property="og:locale" content="en_CA">
<meta property="og:title" content="{e(title, quote=True)}"><meta property="og:description" content="{e(description, quote=True)}">
<meta property="og:url" content="{ORIGIN}{path}"><meta property="og:image" content="{ORIGIN}/press-assets/rize-icon.png">
<meta name="twitter:card" content="summary"><script type="application/ld+json">{data}</script></head>
<body><a class="skip" href="#main">Skip to content</a><header><nav aria-label="Main"><a class="brand" href="/about-rize">Rize<span>Daily skill missions</span></a><div><a href="/challenge">Free challenge</a><a href="/resources">Resources</a><a href="/blog">Journal</a><a href="/press">Press</a></div></nav></header>
<main id="main">{body}<aside class="cta"><h2>Make one useful attempt today.</h2><p>Try guided missions in the public iPhone beta. TestFlight is required; this is not a public App Store release.</p><a class="button" href="{BETA}">Join the iPhone beta <span aria-hidden="true">↗</span></a></aside></main>
<footer><p>Rize: Daily Skill Missions · Aayush Soni · Brampton, Ontario, Canada</p><nav aria-label="Legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/cookies">Cookies &amp; storage</a><a href="mailto:{EMAIL}">Contact</a><a href="/blog/feed.xml">RSS</a></nav></footer></body></html>'''


def write(relative, content):
    target = PUBLIC / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding='utf-8', newline='\n')


def generate():
    posts = json.loads((ROOT / 'marketing/posts.json').read_text(encoding='utf-8'))
    seen = set()
    for post in posts:
        slug = post['slug']
        if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug) or slug in seen:
            raise ValueError('Invalid or duplicate article slug')
        seen.add(slug)
        date = dt.date.fromisoformat(post['published'])
        if date > dt.datetime.now(dt.timezone.utc).date():
            raise ValueError('Do not publish future-dated articles')
        for source in post.get('sources', []):
            if not source['url'].startswith('https://'):
                raise ValueError('Sources must use HTTPS')
    assets = PUBLIC / 'press-assets'
    assets.mkdir(exist_ok=True)
    shutil.copyfile(ROOT / 'assets/images/rise-icon.png', assets / 'rize-icon.png')
    cards = []
    for post in sorted(posts, key=lambda p: (p['published'], p['slug']), reverse=True):
        path = '/blog/' + post['slug']
        sections = []
        for section in post['sections']:
            content = ''.join(f'<p>{e(p)}</p>' for p in section.get('paragraphs', []))
            if section.get('list'):
                content += '<ul>' + ''.join(f'<li>{e(item)}</li>' for item in section['list']) + '</ul>'
            if section.get('code'):
                content += f'<pre><code>{e(section["code"])}</code></pre>'
            sections.append(f'<section><h2>{e(section["heading"])}</h2>{content}</section>')
        sources = ''
        if post.get('sources'):
            sources = '<section><h2>Sources</h2><ul>' + ''.join(f'<li><a href="{e(s["url"], quote=True)}">{e(s["label"])}</a></li>' for s in post['sources']) + '</ul></section>'
        body = f'<article><p class="eyebrow">Practice journal · <time datetime="{post["published"]}">{post["published"]}</time></p><h1>{e(post["title"])}</h1><p class="lede">{e(post["description"])}</p><p class="byline">By Aayush Soni, developer of Rize</p>{"".join(sections)}{sources}</article><p><a href="/blog">← All articles</a></p>'
        schema = {'@context': 'https://schema.org', '@type': 'BlogPosting', 'headline': post['title'], 'description': post['description'], 'datePublished': post['published'], 'author': {'@type': 'Person', 'name': 'Aayush Soni'}, 'mainEntityOfPage': ORIGIN + path, 'image': ORIGIN + '/press-assets/rize-icon.png'}
        write('blog/' + post['slug'] + '.html', page(path, post['title'], post['description'], body, schema))
        cards.append(f'<article class="entry"><p class="eyebrow">{post["published"]}</p><h2><a href="{path}">{e(post["title"])}</a></h2><p>{e(post["description"])}</p></article>')
    write('blog.html', page('/blog', 'Small practice. Useful progress.', 'Practical guides to short skill sessions, active recall and learning from your attempts.', '<p class="eyebrow">The Rize practice journal</p><h1>Small practice.<br>Useful progress.</h1><p class="lede">Ideas you can try in your next session. Clear examples, honest limits and one next step.</p>' + ''.join(cards)))
    about = f'''<p class="eyebrow">Public iPhone beta</p><h1>A goal is a start.<br>An attempt moves it forward.</h1><p class="lede">Rize helps turn a skill goal into a small mission: learn an example, practise, review your result and choose what comes next.</p><section><h2>One session, with a finish line.</h2><p>Choose a 5, 10 or 20-minute session. Follow a guided task, use learning resources, and save a reflection. Guided missions include a summary, photo or video evidence, and a quiz before completion.</p></section><section><h2>Learn from the attempt.</h2><p>The current beta includes interactive examples for studying, beginner coding and photography, with hints, explanations and retries. Milestones connect sessions to a longer goal. A completed task records practice; it does not certify mastery.</p></section><section><h2>Built in Brampton.</h2><p>Rize: Daily Skill Missions is an independent app developed by Aayush Soni in Ontario, Canada. It is available for testing through TestFlight. Your feedback helps identify unclear tasks, usability problems and missing examples.</p><p><a href="/press">Press information</a> · <a href="/blog">Read the practice journal</a> · <a href="mailto:{EMAIL}">Send feedback</a></p></section>'''
    write('about-rize.html', page('/about-rize', 'Turn a goal into a useful daily attempt', 'Rize is a public iPhone beta for guided skill missions, practice, reflection and progress.', about, {'@context': 'https://schema.org', '@type': 'SoftwareApplication', 'name': 'Rize: Daily Skill Missions', 'operatingSystem': 'iOS', 'applicationCategory': 'EducationalApplication', 'softwareVersion': '1.0.2 beta', 'url': ORIGIN + '/about-rize', 'installUrl': BETA}))
    release = '''Brampton developer opens public iPhone beta of Rize: Daily Skill Missions

Brampton, Ontario, Canada — December 8, 2026

Independent developer Aayush Soni is inviting iPhone users to test Rize: Daily Skill Missions, an app that turns skill goals into short guided practice sessions. Rize is currently a public beta distributed through Apple TestFlight, rather than a public App Store release.

Users choose a goal and a 5, 10 or 20-minute session. Guided missions connect learning resources with a practical attempt, a summary, photo or video evidence, and a quiz. Saved progress and milestones connect daily sessions to a longer goal.

The current beta includes interactive examples for studying, beginner coding and photography. Hints, explanations and retries help users examine a mistake before making another attempt. These features are designed to support practice; Rize does not claim independently measured learning gains, guaranteed results or mastery of every skill.

The developer welcomes feedback on the clarity of missions, accessibility and the usefulness of the practice examples. Journalists can request further information or arrange their own testing. No endorsement or positive review is required.

TestFlight: ''' + BETA + '\nPress: ' + ORIGIN + '/press\nContact: Aayush Soni, ' + EMAIL + '\n'
    write('press-assets/press-release.txt', release)
    facts = f'''Rize: Daily Skill Missions\nDeveloper: Aayush Soni\nLocation: Brampton, Ontario, Canada\nStatus: public iPhone beta, TestFlight required\nCurrent public beta: 1.0.2 (41)\nTestFlight: {BETA}\nPress contact: {EMAIL}\nWebsite: {ORIGIN}/about-rize\nNo independently measured learning or retention results are claimed.\nThe app icon is a brand asset, not a screenshot of the iPhone build.\n'''
    write('press-assets/factsheet.txt', facts)
    paragraphs = ''.join(f'<p>{e(p)}</p>' for p in release.split('\n\n')[2:])
    press = f'''<p class="eyebrow">Press room · Public beta</p><h1>Small missions.<br>Something to learn from.</h1><p class="lede">Rize: Daily Skill Missions helps people move from a broad goal to a short, guided practice session.</p><div class="facts"><img src="/press-assets/rize-icon.png" width="96" height="96" alt="Rize app icon"><p>Independent developer: Aayush Soni<br>Brampton, Ontario, Canada<br>Public iPhone beta: 1.0.2 (41)</p></div><section><h2>Brampton developer opens public iPhone beta of Rize: Daily Skill Missions</h2><p class="byline">December 8, 2026</p>{paragraphs}</section><section><h2>Press assets</h2><ul><li><a href="/press-assets/press-release.txt">Press release (plain text)</a></li><li><a href="/press-assets/factsheet.txt">Product factsheet (plain text)</a></li><li><a href="/press-assets/rize-icon.png">App icon (PNG)</a></li></ul><p>The icon may be used to identify Rize in editorial coverage. It is not a screenshot. Current iPhone screenshots are not included; contact the developer for verified captures.</p></section><section><h2>For editors</h2><p>Rize is a beta, not an announced public App Store launch. We do not claim verified user growth, measured retention or guaranteed skill improvement. Coverage and opinions remain yours.</p><p>Contact <a href="mailto:{EMAIL}">{EMAIL}</a>.</p></section>'''
    write('press.html', page('/press', 'Rize press room and public beta', 'Press release, developer details and original brand assets for Rize: Daily Skill Missions, an independent iPhone public beta.', press))
    campaign_routes = generate_campaign(write, page, ORIGIN, BETA, EMAIL)
    campaign_routes += generate_learning_resources(write, page, ORIGIN, BETA, EMAIL)
    campaign_routes += generate_organiser_kits(write, page)
    campaign_routes += generate_acquisition_resources(write, page, ORIGIN, BETA, EMAIL)
    campaign_routes += generate_video_resources(write, page, ORIGIN, BETA)
    urls = ['/about-rize', '/press', '/blog'] + ['/blog/' + p['slug'] for p in posts] + campaign_routes
    ns = 'http://www.sitemaps.org/schemas/sitemap/0.9'
    ET.register_namespace('', ns)
    sitemap = ET.Element('{' + ns + '}urlset')
    for path in urls:
        node = ET.SubElement(sitemap, '{' + ns + '}url')
        ET.SubElement(node, '{' + ns + '}loc').text = ORIGIN + path
    write('sitemap.xml', ET.tostring(sitemap, encoding='unicode', xml_declaration=True))
    write('robots.txt', f'User-agent: *\nAllow: /\nDisallow: /recover\nDisallow: /verify-email\nDisallow: /settings\nDisallow: /discover\nSitemap: {ORIGIN}/sitemap.xml\nSitemap: {ORIGIN}/video-sitemap.xml\n')
    rss = ET.Element('rss', version='2.0')
    channel = ET.SubElement(rss, 'channel')
    for key, value in [('title', 'Rize practice journal'), ('link', ORIGIN + '/blog'), ('description', 'Short, useful skill-practice guides.'), ('language', 'en-ca')]:
        ET.SubElement(channel, key).text = value
    for post in sorted(posts, key=lambda p: (p['published'], p['slug']), reverse=True):
        item = ET.SubElement(channel, 'item')
        for key, value in [('title', post['title']), ('link', ORIGIN + '/blog/' + post['slug']), ('guid', ORIGIN + '/blog/' + post['slug']), ('description', post['description']), ('pubDate', dt.date.fromisoformat(post['published']).strftime('%a, %d %b %Y 12:00:00 +0000'))]:
            ET.SubElement(item, key).text = value
    write('blog/feed.xml', ET.tostring(rss, encoding='unicode', xml_declaration=True))
    publish_store_launch(PUBLIC, write, page, ORIGIN, EMAIL)
    print(f'Generated {len(posts)} articles, press room, overview, sitemap and RSS.')


if __name__ == '__main__':
    generate()
