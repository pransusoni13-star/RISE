"""Original QR codes for public URLs only. Optional local qrcode 8.2 tool."""
import sys
from pathlib import Path

if len(sys.argv) > 1:
    sys.path.insert(0,str(Path(sys.argv[1]).resolve()))
import qrcode
import qrcode.image.svg

folder = Path(__file__).resolve().parents[1] / 'public/growth-assets'
for name, url in {
    'challenge':'https://rise-daily-skill-missions.vercel.app/challenge',
    'testflight':'https://testflight.apple.com/join/gwYy6GNr',
    'examples':'https://rise-daily-skill-missions.vercel.app/examples',
}.items():
    code = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M,box_size=10,border=4)
    code.add_data(url); code.make(fit=True)
    code.make_image(image_factory=qrcode.image.svg.SvgPathImage).save(folder / f'qr-{name}.svg')
    (folder / f'qr-{name}.txt').write_text(url+'\n',encoding='utf-8')
    print('Generated QR for public '+name+' URL; no contact or tracking identifier.')
