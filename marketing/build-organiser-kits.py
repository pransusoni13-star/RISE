"""Build original, printable resources; no private files or account data are read.

Requires reportlab and pypdf. Optional --dependency-dir supports an isolated
local install; generated files are static and need no runtime Python packages.
"""
import argparse
import sys
from pathlib import Path
import zipfile
from publish_store_launch import STORE

parser = argparse.ArgumentParser()
parser.add_argument('--dependency-dir', type=Path)
args = parser.parse_args()
if args.dependency_dir:
    sys.path.insert(0, str(args.dependency_dir.resolve()))
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output/pdf'
PUBLIC = ROOT / 'public/growth-assets'
OUT.mkdir(parents=True, exist_ok=True)
ORIGIN = 'https://rise-daily-skill-missions.vercel.app'
INK, GREEN, MUTED = '#10251c', '#157347', '#4e6057'
W, H = 612, 792


def page(c, title, subtitle, sections, number=1, total=1):
    c.setFillColor(HexColor(GREEN)); c.rect(0, H-10, W, 10, fill=1, stroke=0)
    c.setFillColor(HexColor(INK)); c.setFont('Helvetica-Bold', 12)
    c.drawString(46, H-48, 'RIZE / FREE PRACTICE')
    c.setFont('Helvetica-Bold', 28); c.drawString(46, H-94, title)
    y = H-119
    c.setFont('Helvetica', 11); c.setFillColor(HexColor(MUTED))
    for line in simpleSplit(subtitle, 'Helvetica', 11, W-92):
        c.drawString(46, y, line); y -= 15
    y -= 23
    for heading, text in sections:
        c.setFillColor(HexColor(GREEN)); c.setFont('Helvetica-Bold', 12)
        c.drawString(46, y, heading); y -= 20
        c.setFillColor(HexColor(INK)); c.setFont('Helvetica', 12)
        for line in simpleSplit(text, 'Helvetica', 12, W-92):
            if y < 105:
                raise ValueError('Content exceeds page: ' + title)
            c.drawString(46, y, line); y -= 17
        y -= 19
    c.setStrokeColor(HexColor('#cddbd3')); c.line(46, 78, W-46, 78)
    c.setFillColor(HexColor(MUTED)); c.setFont('Helvetica', 9)
    c.drawString(46, 60, 'Free web resources: ' + ORIGIN + '/organiser-kits')
    c.linkURL(ORIGIN+'/organiser-kits', (46,53,W-46,72), relative=0)
    c.drawString(46, 44, 'Get Rize on the App Store for iPhone. Free to download. A Rize account is required.')
    c.linkURL(STORE, (46,37,W-46,52), relative=0)
    c.drawRightString(W-46, 27, f'{number} / {total}')
    c.showPage()


KITS = {
    'tutor': ('Tutor practice sheet', 'For a willing adult learner. A ten-minute exercise, with no app account required.', [
        ('01 / Set one finish line', 'Choose one short paragraph from a reliable source the learner may use. Ask: what should someone be able to explain after reading it? Keep the task to one idea.'),
        ('02 / Recall, then compare', 'Give two minutes to read. Cover the paragraph. Ask for a three-sentence explanation from memory. Reopen the source and mark one missing or mistaken point together.'),
        ('03 / Make one adjustment', 'Let the learner correct the explanation, cover the source and try again. Ask which change made the idea clearer. An attempt is practice, not evidence of mastery.'),
        ('Keep these observations', 'Was the next step clear? Could the learner describe the correction? Would another short attempt be useful? Keep notes anonymous unless the learner separately agrees.'),
        ('Give people a choice', 'No school records, student lists, recording, public post, testimonial or marketing subscription is needed. An organiser must agree before any group session is scheduled.'),
        ('Continue independently', 'Use /examples for a worked exercise, /practice-library for prompts, or /start for the optional iPhone app. Contact rise.app13@gmail.com for questions.')]),
    'club': ('Club session guide', 'A voluntary twenty-minute adult session. This is a suggested format, not a booked event.', [
        ('Before inviting anyone', 'Ask the organiser whether this is relevant and permitted. Agree on a time and accessible space first. Say Rize is an independent app. Do not imply the club endorses it.'),
        ('00-05 / Explain and predict', 'Open the study example at /examples. Explain that everyone may keep their work private. Read one short source paragraph and predict the main point it will test.'),
        ('05-12 / Make an attempt', 'Cover the source and write a short explanation. Reopen it, identify one gap and make one correction. Offer a quiet individual option instead of speaking to the group.'),
        ('12-20 / Compare and choose', 'Invite volunteers to describe a correction, not to show private work. Passing is fine. Offer one retry and ask whether the next step was clear and useful.'),
        ('Optional invitation wording', 'Try one short practice exercise with us. No installation, payment or public sharing is required. You can use the free web worksheet and keep your result private.'),
        ('After the session', 'Only record real feedback with permission. A positive answer is not proof that someone returned next week. Resources: /workshop and /challenge. Questions: rise.app13@gmail.com.')]),
    'creator': ('Creator demonstration brief', 'An unpaid, optional lesson format. Opinions stay independent; no positive review is expected.', [
        ('Teach one visible difference', 'Photograph an object you own in a safe place. Take one frame, move to remove a background distraction, and take a second frame. Show the real comparison.'),
        ('A short recording sequence', 'Show the two frames first. Name the distracting detail. Show the position change. Compare the result. Explain what you would try next. Use captions that match the finished footage.'),
        ('Say what this demonstrates', 'This is one framing exercise, not proof of mastery or a measured Rize outcome. Do not stage a testimonial or identify these original worksheets as iPhone screenshots.'),
        ('Disclose the relationship', 'If you worked with Rize, explain that clearly in your own words. Obtain permission for anyone shown and for any work you share. Use material you own or may lawfully reuse.'),
        ('Optional description', 'Try a free photography exercise at /photography. Rize is free on the App Store for iPhone. A Rize account is required. This is my own attempt.'),
        ('Assets and contact', 'Original graphics and captioned teaching cards are at /launch-kit. Current release facts are at /press. No fee, partnership, date or editorial acceptance is implied. Contact rise.app13@gmail.com.')]),
}

for slug, (title, subtitle, sections) in KITS.items():
    target = OUT / f'rize-{slug}-kit.pdf'
    c = canvas.Canvas(str(target), pagesize=(W,H), invariant=1)
    c.setTitle(title); c.setAuthor('Rize'); c.setSubject('Original voluntary practice resource')
    page(c, title, subtitle, sections); c.save()
    if len(PdfReader(target).pages) != 1: raise ValueError('Unexpected page count')
    (PUBLIC/target.name).write_bytes(target.read_bytes())

cards = [
    ('Predict one thing', '00-05 MINUTES / Explain the task', [
        ('Say', 'We will try one small task and inspect the result. This is practice, not a test of you. You may keep your work private and pass on sharing.'),
        ('Show', 'Use the study example at /examples. Choose one short paragraph from a reliable source everyone may use. Read it once. Ask what someone should be able to explain afterwards.'),
        ('Ask', 'What do you expect to remember? Which part might be unclear? Choose one small finish line together.'),
        ('Offer a choice', 'Use paper or a local note. No app account, photograph, recording or public post is required for this web exercise.')]),
    ('Make one attempt', '05-12 MINUTES / Work independently', [
        ('Try', 'Cover the paragraph. Write its main idea in three sentences without looking. Leave a gap if you are unsure.'),
        ('Compare', 'Reopen the source. Mark one missing or mistaken point. Describe the correction in your own words.'),
        ('Retry', 'Cover the source and explain it once more. You can ask for help or choose a smaller part.'),
        ('Facilitator note', 'Let people work quietly. Offer help when requested. Do not collect private notes, credentials or student records.')]),
    ('Choose the next step', '12-20 MINUTES / Discuss only if willing', [
        ('Notice', 'What differed between your first and second explanation? What became clearer? What is still uncertain?'),
        ('Adjust', 'Choose one correction to practise again. Make the next task small enough to describe in one sentence.'),
        ('Ask for honest feedback', 'Was the task clear? Was it useful? Would you choose another session? Record only actual, consented observations. Do not turn a positive comment into a retention claim.'),
        ('Continue', 'Try /practice-library or the separate seven-day /challenge. See /start for the iPhone app.')]),
]
target = OUT / 'rize-workshop-cards.pdf'
c = canvas.Canvas(str(target), pagesize=(W,H), invariant=1)
c.setTitle('Rize voluntary workshop cards'); c.setAuthor('Rize')
for i, (title, subtitle, sections) in enumerate(cards,1): page(c,title,subtitle,sections,i,len(cards))
c.save()
if len(PdfReader(target).pages) != 3: raise ValueError('Unexpected workshop page count')
(PUBLIC/target.name).write_bytes(target.read_bytes())

for slug in KITS:
    worksheet = 'photography-practice-card.txt' if slug=='creator' else 'study-practice-card.txt'
    names=[f'rize-{slug}-kit.pdf','rize-workshop-cards.pdf',worksheet,'qr-examples.svg']
    with zipfile.ZipFile(PUBLIC/f'rize-{slug}-kit.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
        for name in names:
            data=(PUBLIC/name).read_bytes()
            info=zipfile.ZipInfo(name,date_time=(2026,12,9,0,0,0)); info.compress_type=zipfile.ZIP_DEFLATED
            z.writestr(info,data)
        z.writestr(zipfile.ZipInfo('README.txt', date_time=(2026,12,18,0,0,0)),f'RIZE FREE {slug.upper()} KIT\nOriginal practice resources; no booking, endorsement or partner agreement is implied.\nHTML alternatives and complete links: {ORIGIN}/organiser-kits\nApp Store for iPhone (free, account required): {STORE}\nContact: rise.app13@gmail.com\nShare only where permitted. Keep criticism independent.\n')
print('Created 4 PDFs (6 pages) and 3 public audience ZIPs.')
