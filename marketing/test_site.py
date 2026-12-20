"""Check the public content contract without starting a server or browser."""
import json
import unittest
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree as ET
import importlib.util

spec = importlib.util.spec_from_file_location('generate_site', Path(__file__).with_name('generate-site.py'))
generate_site = importlib.util.module_from_spec(spec)
spec.loader.exec_module(generate_site)

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'


class Document(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.headings = 0
        self.links = []
        self.canonical = []
        self.scripts = []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'h1': self.headings += 1
        if tag == 'a': self.links.append(attrs.get('href', ''))
        if tag == 'link' and attrs.get('rel') == 'canonical': self.canonical.append(attrs.get('href'))
        if tag == 'script': self.scripts.append(attrs)


class SiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        generate_site.generate()

    def test_generated_pages_and_internal_links(self):
        pages = [*sorted(PUBLIC.glob('*.html')), *sorted((PUBLIC / 'blog').glob('*.html'))]
        self.assertGreaterEqual(len(pages), 6)
        app_routes = {'/support', '/privacy', '/terms', '/cookies'}
        for path in pages:
            text = path.read_text(encoding='utf-8')
            if path.name == 'google69a6f842f046c779.html':
                self.assertEqual(text.strip(), 'google-site-verification: google69a6f842f046c779.html')
                continue  # Google's exact ownership file is plain text, not a marketing document.
            doc = Document(text)
            redirects = {'beta-questions.html':'/questions','beta-session.html':'/try-one-mission'}
            if path.name in redirects:
                destination = redirects[path.name]
                self.assertEqual(doc.links, [destination])
                self.assertEqual(doc.canonical, [generate_site.ORIGIN + destination])
                self.assertIn('content="noindex"', text)
                self.assertIn('content="0;url=' + destination + '"', text)
                self.assertTrue((PUBLIC / (destination[1:] + '.html')).is_file())
                continue
            self.assertEqual(doc.headings, 1, str(path))
            route = '/' + path.relative_to(PUBLIC).as_posix().removesuffix('.html')
            self.assertEqual(doc.canonical, [generate_site.ORIGIN + route])
            self.assertIn('lang="en-CA"', text)
            self.assertNotIn('testflight', text.lower())
            self.assertIn(generate_site.STORE, doc.links, str(path))
            executable = [s for s in doc.scripts if s.get('type') != 'application/ld+json']
            self.assertEqual(executable, [{'src': '/press-assets/invite.js', 'defer': None}] if route == '/invite' else [])
            self.assertTrue(all('src' not in s for s in doc.scripts if s.get('type') == 'application/ld+json'))
            for link in doc.links:
                if link.startswith('/') and link not in app_routes:
                    target = PUBLIC / link.lstrip('/')
                    self.assertTrue(target.is_file() or target.with_suffix('.html').is_file(), link)

    def test_feed_and_sitemap_cover_every_article(self):
        posts = json.loads((ROOT / 'marketing/posts.json').read_text(encoding='utf-8'))
        rss = ET.parse(PUBLIC / 'blog/feed.xml')
        urls = {n.text for n in rss.findall('./channel/item/link')}
        self.assertEqual(urls, {generate_site.ORIGIN + '/blog/' + p['slug'] for p in posts})
        sitemap = ET.parse(PUBLIC / 'sitemap.xml')
        sitemap_urls = {n.text for n in sitemap.findall('.//{*}loc')}
        self.assertTrue(urls.issubset(sitemap_urls))
        self.assertNotIn(generate_site.ORIGIN + '/settings', sitemap_urls)
        self.assertIn(generate_site.ORIGIN + '/challenge', sitemap_urls)
        self.assertIn(generate_site.ORIGIN + '/resources', sitemap_urls)

    def test_teaching_video_bundle_matches_public_sources(self):
        manifest = json.loads((PUBLIC / 'growth-assets/teaching-videos-manifest.json').read_text(encoding='utf-8'))
        self.assertEqual(len(manifest['videos']), 3)
        allowed = {'teaching-videos-manifest.json', 'teaching-videos-README.txt'}
        for video in manifest['videos']:
            self.assertEqual(video['status'], 'prepared_not_socially_published')
            self.assertEqual(video['durationSeconds'], 20)
            allowed.update(video['files'])
            captions = (PUBLIC / 'growth-assets' / (video['stem'] + '.vtt')).read_text(encoding='utf-8')
            self.assertIn('00:16.000 --> 00:20.000', captions)
        with zipfile.ZipFile(PUBLIC / 'growth-assets/rize-teaching-videos.zip') as bundle:
            self.assertEqual(set(bundle.namelist()), allowed)
            for name in allowed:
                self.assertNotIn('/', name)
                self.assertEqual(bundle.read(name), (PUBLIC / 'growth-assets' / name).read_bytes())

    def test_video_search_metadata_matches_public_media(self):
        text = (PUBLIC / 'videos.html').read_text(encoding='utf-8')
        start = text.index('<script type="application/ld+json">') + len('<script type="application/ld+json">')
        graph = json.loads(text[start:text.index('</script>', start)])['@graph']
        sitemap = ET.parse(PUBLIC / 'video-sitemap.xml')
        namespace = '{http://www.google.com/schemas/sitemap-video/1.1}'
        entries = sitemap.findall('.//' + namespace + 'video')
        self.assertEqual(len(graph), 3)
        self.assertEqual(len(entries), 3)
        schema_urls = {v['contentUrl'] for v in graph}
        xml_urls = {v.find(namespace + 'content_loc').text for v in entries}
        self.assertEqual(schema_urls, xml_urls)
        for video in graph:
            self.assertEqual(video['duration'], 'PT20S')
            self.assertNotIn('interactionStatistic', video)
            for field in ['contentUrl', 'thumbnailUrl']:
                self.assertTrue(video[field].startswith(generate_site.ORIGIN + '/growth-assets/'))
                self.assertTrue((PUBLIC / video[field].removeprefix(generate_site.ORIGIN + '/')).is_file())
        self.assertIn('Sitemap: ' + generate_site.ORIGIN + '/video-sitemap.xml', (PUBLIC / 'robots.txt').read_text(encoding='utf-8'))

    def test_untrusted_text_is_escaped(self):
        result = generate_site.page('/x', '<bad>', '"quoted"', '<h1>Test</h1>', {'name':'</script><script>alert(1)</script>'})
        self.assertIn('&lt;bad&gt;', result)
        self.assertNotIn('</script><script>', result)

    def test_launch_bundle_contains_public_assets_only(self):
        with zipfile.ZipFile(PUBLIC / 'growth-assets/rize-free-launch-kit.zip') as bundle:
            self.assertGreaterEqual(len(bundle.namelist()), 10)
            self.assertTrue(all('/' not in name and '\\' not in name for name in bundle.namelist()))
            self.assertTrue(all(Path(name).suffix in {'.txt', '.svg', '.png', '.mp4', '.vtt'} for name in bundle.namelist()))
            self.assertLess(sum(info.file_size for info in bundle.infolist()), 10_000_000)

    def test_idea_bank_is_unique_and_explicit_about_execution(self):
        bank = json.loads((ROOT / 'marketing/ideas-1040.json').read_text(encoding='utf-8'))
        self.assertEqual(len(bank['ideas']), 1040)
        self.assertEqual(len({idea['id'] for idea in bank['ideas']}), 1040)
        self.assertTrue(all(idea['costBudget'] == 0 for idea in bank['ideas']))
        self.assertTrue(all(idea['status'] in {'draft_not_executed', 'asset_prepared', 'sent', 'published', 'blocked'} for idea in bank['ideas']))

    def test_practice_download_is_complete_and_contains_no_private_files(self):
        with zipfile.ZipFile(PUBLIC / 'growth-assets/practice-prompts-52.zip') as bundle:
            self.assertEqual(len(bundle.namelist()), 52)
            for name in bundle.namelist():
                self.assertRegex(name, r'^(study|coding|photography)-\d{2}\.txt$')
                text = bundle.read(name).decode('utf-8')
                self.assertIn('My actual attempt:', text)
                self.assertNotIn('Washburn', text)
        with zipfile.ZipFile(PUBLIC / 'growth-assets/practice-graphics-52.zip') as bundle:
            self.assertEqual(len(bundle.namelist()),209)
            for name in bundle.namelist():
                self.assertRegex(name,r'^(README\.txt|card-\d{2}\.svg|card-\d{2}-(square|portrait|landscape)\.png)$')
            self.assertNotIn('manifest.json',bundle.namelist())
            self.assertFalse(any(name.startswith('RIZE-') for name in bundle.namelist()))
        urls = {n.text for n in ET.parse(PUBLIC / 'sitemap.xml').findall('.//{*}loc')}
        for route in ['start','questions','try-one-mission','examples','practice-library','workshop','updates']:
            self.assertIn(generate_site.ORIGIN + '/' + route, urls)

    def test_campaign_pack_never_misrepresents_preparation_as_distribution(self):
        folder = ROOT / 'marketing/campaign-pack'
        manifest = json.loads((folder / 'manifest.json').read_text(encoding='utf-8'))
        self.assertEqual(len(manifest['entries']),1040)
        with zipfile.ZipFile(folder / 'rize-campaign-materials.zip') as bundle:
            names = set(bundle.namelist())
            for row in manifest['entries']:
                self.assertEqual(row['status'],'prepared_not_distributed')
                self.assertIsNone(row['distributionEvidence'])
                self.assertIn(row['file'], names)
                text = bundle.read(row['file']).decode('utf-8')
                self.assertIn('prepared_not_distributed',text)
                self.assertNotIn('Washburn',text)
            self.assertTrue(all('/' not in n and '\\' not in n for n in names))
            self.assertEqual(len([n for n in names if n.endswith('.png')]),156)


    def test_organiser_downloads_only_include_intended_public_resources(self):
        for audience in ['tutor','club','creator']:
            worksheet = 'photography-practice-card.txt' if audience == 'creator' else 'study-practice-card.txt'
            with zipfile.ZipFile(PUBLIC / f'growth-assets/rize-{audience}-kit.zip') as bundle:
                self.assertEqual(set(bundle.namelist()), {f'rize-{audience}-kit.pdf','rize-workshop-cards.pdf',worksheet,'qr-examples.svg','README.txt'})
                for name in [f'rize-{audience}-kit.pdf','rize-workshop-cards.pdf']:
                    self.assertTrue(bundle.read(name).startswith(b'%PDF-'))
                self.assertNotIn('Washburn',bundle.read('README.txt').decode('utf-8'))
        self.assertIn('href="/workshop">web workshop guide',(PUBLIC / 'organiser-kits.html').read_text(encoding='utf-8'))
        self.assertIn('No event or partnership', (PUBLIC / 'resources.html').read_text(encoding='utf-8'))

    def test_expanded_pack_preserves_originals_and_labels_all_materials(self):
        folder = ROOT / 'marketing/campaign-pack-1140'
        manifest = json.loads((folder / 'manifest.json').read_text(encoding='utf-8'))
        entries = manifest['entries']
        self.assertEqual(len(entries),1140)
        self.assertEqual(len({r['id'] for r in entries}),1140)
        self.assertEqual(len({(r['track'],r['topic'],r['format']) for r in entries}),1140)
        with zipfile.ZipFile(folder / 'rize-campaign-materials-1140.zip') as expanded, zipfile.ZipFile(ROOT / 'marketing/campaign-pack/rize-campaign-materials.zip') as original:
            self.assertTrue(all('/' not in n and '\\' not in n for n in expanded.namelist()))
            for row in entries:
                self.assertEqual(row['status'],'prepared_not_distributed')
                self.assertIsNone(row['distributionEvidence'])
                data = expanded.read(row['file'])
                self.assertIn(b'prepared_not_distributed',data)
                if row['file'] in original.namelist():
                    self.assertEqual(data,original.read(row['file']))
                else:
                    self.assertNotIn(b'Washburn',data)
            self.assertIn('1,140',expanded.read('index.html').decode('utf-8'))


if __name__ == '__main__':
    unittest.main()
