"""Publish the reviewed original teaching videos, without claiming social distribution."""
import html
import json
import zipfile
from pathlib import Path


def generate_video_resources(write, page, beta):
    assets = Path(__file__).resolve().parents[1] / 'public/growth-assets'
    manifest = json.loads((assets / 'teaching-videos-manifest.json').read_text(encoding='utf-8'))
    sections = []
    names = ['teaching-videos-manifest.json']
    for video in manifest['videos']:
        stem = video['stem']
        title = html.escape(video['title'])
        transcript = (assets / (stem + '.txt')).read_text(encoding='utf-8').split('TRANSCRIPT\n', 1)[1].split('\n\nPUBLISHING', 1)[0]
        sections.append(f'''<section><h2>{title}</h2><video controls playsinline muted preload="none" width="360" style="max-width:100%;height:auto" poster="/growth-assets/{stem}.png" aria-label="Twenty-second illustrated lesson: {title}"><source src="/growth-assets/{stem}.mp4" type="video/mp4"><track kind="captions" src="/growth-assets/{stem}.vtt" srclang="en" label="English" default></video><p><a href="/growth-assets/{stem}.mp4" download>Download video (MP4)</a> · <a href="/growth-assets/{stem}.txt">Post caption and transcript</a> · <a href="/growth-assets/{stem}.vtt" download>Captions (VTT)</a></p><details><summary>Read the lesson</summary><pre style="white-space:pre-wrap">{html.escape(transcript)}</pre></details></section>''')
        names += video['files']
    readme = '''RIZE ORIGINAL TEACHING VIDEO PACK
Three 20-second silent illustrated lessons, 1080x1920, 24 frames per second.
Each has MP4, PNG poster, SVG poster source, VTT captions and a text caption/
transcript. Original artwork: not native iPhone captures or learner results.
You may share and adapt these original teaching illustrations with attribution
to Rize. They are not a complete course, assessment or promise of improvement.
Post only where permitted; keep own-brand/collaboration disclosures as required.
No music licence, paid boost, subscription or positive review is required.
The videos have not been posted to third-party social accounts by this pack.
Free public iPhone beta: https://testflight.apple.com/join/gwYy6GNr
TestFlight and an app account required.
Help: https://rise-daily-skill-missions.vercel.app/start
'''
    write('growth-assets/teaching-videos-README.txt', readme)
    names += ['teaching-videos-README.txt']
    assert len(names) == len(set(names)) == 17
    with zipfile.ZipFile(assets / 'rize-teaching-videos.zip', 'w', zipfile.ZIP_DEFLATED) as bundle:
        for name in names:
            if '/' in name or '\\' in name:
                raise ValueError('Public filenames only')
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 10, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            bundle.writestr(info, (assets / name).read_bytes())
    body = f'''<p class="eyebrow">Try a small lesson</p><h1>Predict.<br>Try. Review.</h1><p class="lede">Three short visual exercises for study, coding and photography. Pause whenever you want to make an attempt.</p><p><a class="button" href="{beta}">Try the free iPhone beta</a></p><p>Apple TestFlight and an app account required. <a href="/start">Installation help</a>.</p><p><a href="/growth-assets/rize-teaching-videos.zip" download>Download all three videos, captions and post copy (ZIP)</a>.</p><p>These are original teaching illustrations with on-screen text. They are silent and contain no iPhone app footage, founder recording or verified user results.</p>{''.join(sections)}<section><h2>Make your own attempt</h2><p><a href="/examples">Use the worked examples</a>, then choose one adjustment. Posting your work publicly is optional.</p></section>'''
    write('videos.html', page('/videos', 'Three short Rize practice videos', 'Original captioned study, coding and photography illustrations with free downloads.', body))
    public = assets.parent
    for slug in ['launch-kit', 'resources', 'creators']:
        existing = (public / (slug + '.html')).read_text(encoding='utf-8')
        link = '<section><h2>Three short visual lessons</h2><p><a href="/videos">Watch or download the study, coding and photography videos</a>, with captions, transcripts and post copy. Original illustrations; no app screenshots or learner results implied.</p></section>'
        write(slug + '.html', existing.replace('<aside class="cta">', link + '<aside class="cta">', 1))
    return ['/videos']
