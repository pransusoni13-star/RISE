"""Bundle only the existing public study-video assets for free distribution."""
import argparse
import zipfile
from publish_store_launch import STORE
from pathlib import Path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    assets = Path(__file__).resolve().parents[1] / 'public/growth-assets'
    names = [f'challenge-day-{day}.{ext}' for day in range(1, 8) for ext in ['mp4', 'png', 'svg', 'vtt']]
    names.append('seven-day-study.txt')
    assert len(set(names)) == 29
    readme = f'''RIZE — SEVEN-DAY STUDY VIDEO SERIES
Seven original twelve-second silent teaching cards, each with MP4, PNG, SVG and
English VTT captions, plus the complete text worksheet. Use a reliable source
you already trust; try one small attempt and inspect one gap.

These are illustrated prompts, not native app footage, founder recordings,
participant stories or proof of learning gains. This is not a complete course.
You may share and adapt the original teaching graphics with attribution to
Rize. Share where permitted and retain applicable own-brand disclosures.
No purchase, paid music, public testimonial or positive review is required.

Free web challenge: https://rise-daily-skill-missions.vercel.app/challenge
Get Rize on the App Store for iPhone: {STORE}
The iPhone app requires a Rize account. The web worksheet can be used without one.
'''
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as bundle:
        for name in names + ['README.txt']:
            content = readme.encode('utf-8') if name == 'README.txt' else (assets / name).read_bytes()
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 11, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            bundle.writestr(info, content)
    with zipfile.ZipFile(output) as bundle:
        assert set(bundle.namelist()) == set(names + ['README.txt'])
        for name in names:
            assert bundle.read(name) == (assets / name).read_bytes()
    print('Bundled 30 public files: seven videos, artwork, captions and worksheet.')


if __name__ == '__main__':
    main()
