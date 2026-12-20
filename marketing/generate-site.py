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
from publish_store_launch import STORE, publish_store_launch, require_store_release

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
ORIGIN = 'https://rise-daily-skill-missions.vercel.app'
EMAIL = 'rise.app13@gmail.com'
e = html.escape


def page(path, title, description, body, structured=None):
    data = json.dumps(structured or {}, ensure_ascii=False).replace('<', '\\u003c')
    if path in {'/study', '/coding', '/photography'}:
        early_store = f'<p><a class="button" href="{STORE}">Get Rize on the App Store</a><br><span class="byline">Free for iPhone · Rize account required</span></p>'
        body = body.replace('<section>', early_store + '<section>', 1)
    return f'''<!doctype html>
<html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="apple-itunes-app" content="app-id=6817547191">
<title>{e(title)} | Rize</title><meta name="description" content="{e(description, quote=True)}">
<link rel="canonical" href="{ORIGIN}{path}"><link rel="stylesheet" href="/press-assets/site.css">
<link rel="alternate" type="application/rss+xml" title="Rize practice journal" href="/blog/feed.xml">
<meta property="og:type" content="{'article' if path.startswith('/blog/') else 'website'}"><meta property="og:locale" content="en_CA">
<meta property="og:title" content="{e(title, quote=True)}"><meta property="og:description" content="{e(description, quote=True)}">
<meta property="og:url" content="{ORIGIN}{path}"><meta property="og:image" content="{ORIGIN}/press-assets/rize-icon.png">
<meta name="twitter:card" content="summary"><script type="application/ld+json">{data}</script></head>
<body><a class="skip" href="#main">Skip to content</a><header><nav aria-label="Main"><a class="brand" href="/about-rize">Rize<span>Daily skill missions</span></a><div><a href="/start">Get Rize</a><a href="/challenge">Challenge</a><a href="/resources">Resources</a><a href="/blog">Journal</a><a href="/press">Press</a></div></nav></header>
<main id="main">{body}<aside class="cta"><h2>What will you practise today?</h2><p>Choose a goal and try a guided mission. Free for iPhone. A Rize account is required.</p><a class="button" href="{STORE}">Get Rize on the App Store <span aria-hidden="true">↗</span></a></aside></main>
<footer><p>Rize: Daily Skill Missions · Aayush Soni · Brampton, Ontario, Canada</p><nav aria-label="Legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/cookies">Cookies &amp; storage</a><a href="mailto:{EMAIL}">Contact</a><a href="/questions">App questions</a><a href="https://www.youtube.com/@RizeDailySkillMissions">YouTube</a><a href="https://www.instagram.com/rize.app0/">Instagram</a><a href="/blog/feed.xml">RSS</a></nav></footer></body></html>'''


def write(relative, content):
    target = PUBLIC / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding='utf-8', newline='\n')


def generate():
    require_store_release(ROOT / "marketing/app-store-launch-state.json")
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
    write('blog.html', page('/blog', 'Practice guides for study, coding and photography', 'Practical guides to short skill sessions, active recall and learning from your attempts.', '<p class="eyebrow">The Rize practice journal</p><h1>What will you practise next?</h1><p class="lede">Try a short study, coding or photography exercise. Each guide gives you something to try and a way to check your work.</p>' + ''.join(cards)))
    publish_store_launch(write, page, ORIGIN, EMAIL)
    campaign_routes = generate_campaign(write, page, ORIGIN, STORE, EMAIL)
    campaign_routes += generate_learning_resources(write, page, ORIGIN, STORE, EMAIL)
    campaign_routes += generate_organiser_kits(write, page)
    campaign_routes += generate_acquisition_resources(write, page, ORIGIN, STORE, EMAIL)
    campaign_routes += generate_video_resources(write, page, ORIGIN, STORE)
    urls = ['/', '/about-rize', '/press', '/blog', '/start'] + ['/blog/' + p['slug'] for p in posts] + campaign_routes
    # Bookmarks and previously printed links should still work after launch.
    for old, path in [('beta-questions', '/questions'), ('beta-session', '/try-one-mission')]:
        write(old + '.html', f'<!doctype html><html lang="en-CA"><head><meta charset="utf-8">'
              f'<meta name="robots" content="noindex"><link rel="canonical" href="{ORIGIN}{path}">'
              f'<meta http-equiv="refresh" content="0;url={path}"><title>Rize page moved</title></head>'
              f'<body><a href="{path}">Continue to the new Rize page</a></body></html>')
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
    print(f'Generated {len(posts)} articles, press room, overview, sitemap and RSS.')


if __name__ == '__main__':
    generate()
