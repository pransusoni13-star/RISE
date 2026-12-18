"""Build local campaign materials, not fake publications or participant outcomes.

Reads only the public idea bank. No mailbox, subscriber, credential or user data.
"""
import html
import json
import textwrap
import zipfile
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'marketing/campaign-pack'
E = html.escape

EXAMPLES = {
    'study': ('A triangle has three straight sides and three angles. In a right triangle, one angle is 90 degrees.',
              'A right triangle has three sides and one 90-degree angle.',
              'An explanation saying every triangle has a 90-degree angle is too broad. The condition is a right triangle.',
              'Can a triangle without a 90-degree angle still be a triangle? Yes: a right angle is required only for a right triangle.'),
    'coding': ('For this toy shop, total(price, quantity) multiplies non-negative numeric inputs; a negative input is rejected.',
               'At price 4 and quantity 3, the expected total is 12. At quantity 0, it is 0.',
               'Addition would return 7 for (4, 3), which violates the stated behaviour. Use multiplication, then rerun both cases.',
               'Does passing (4, 3) prove negative input is rejected? No. Test the rejection case separately.'),
    'photography': ('Place a mug you own on a clear table. Pick its handle as the intended subject. Stay in a safe, stationary position.',
                     'Make frame A. Move slightly to one side for frame B while keeping the same mug and orientation.',
                     'Compare whether a background object overlaps the handle. Describe the visible difference; neither frame is automatically better.',
                     'If you also change the filter, can you attribute the difference only to position? No: more than one choice changed.'),
}


def content(p):
    topic, task, url = p['topic'], p['task'], p['cta']
    source, attempt, correction, check = EXAMPLES[p['track']]
    invitation = f'Try this small task: {task}\nFree practice resources: {url}\nRize is a public iPhone beta through TestFlight: {p["publicBeta"]}'
    formats = {
        'short_clip': f'0–3s on-screen: {topic}\n3–9s on-screen: {task}\n9–12s: Show your real attempt and name one observation.\n12–15s on-screen: Try a small practice session with Rize.\nCaption: {invitation}\nProduction: film your own attempt; captions must match the final footage.',
        'worked_demo': f'0–10s: Today’s finish line: {task}\n10–20s: Introduce a relevant example. Starting material for this track: {source}\n20–40s: Film the actual attempt; describe what happened without staging a success.\n40–50s: Compare with the finish line. Explain one correction.\n50–60s: Retry and name what remains uncertain.\nDescription: {invitation}',
        'carousel': f'Panel 1: {topic}\nPanel 2: Your task — {task}\nPanel 3: Before you begin, predict what you will notice.\nPanel 4: Compare the attempt with the task. Name one gap, then change one thing.\nPanel 5: Keep one useful observation. Free practice: {url}\nCaption: {invitation}',
        'single_card': f'Headline: {topic}\nMain text: {task}\nFooter: Try. Check. Choose one adjustment.\nCaption: {invitation}\nAlt text: Rize practice card titled “{topic}”. Task: {task}',
        'worksheet': f'{topic}\n\nTODAY’S TASK\n{task}\n\nBefore: what do you predict? ____________________\nAttempt: what did you actually do? ____________________\nCheck: what can you compare it against? ____________________\nOne gap or visible difference: ____________________\nNext adjustment: ____________________\nNext attempt date, if useful: ____________________\nKeep this sheet private unless you choose otherwise.\n{url}',
        'club_session': f'20-minute voluntary adult practice session: {topic}\n0–2: Explain the task and invite participants to pass on sharing.\n2–5: Clarify the finish line: {task}\n5–12: Individual attempts; no account or public evidence required for the worksheet.\n12–17: Optional discussion: what happened, what was unclear, what would you change?\n17–20: Choose an optional retry. Ask whether participants want another session.\nHandout: {url}\nDo not collect attendance lists for Rize marketing.',
        'creator_lesson': f'Subject: Unpaid mini-lesson idea — {topic}\n\nHello,\nI’m Aayush, the developer of Rize, a public iPhone practice-app beta. I’m exploring an unpaid teaching collaboration around this specific task: {task}\nA useful format would be your own example, one genuine attempt and an independent explanation of a correction. Would this fit your teaching? There is no requirement for a positive opinion or public learner evidence.\nFree track resource: {url}\nAayush Soni · rise.app13@gmail.com\nNot sent: choose a relevant recipient who welcomes this type of enquiry; personalise the reason for contacting them and apply the approved sender footer.',
        'tutor_pilot': f'Subject: Optional no-cost practice pilot — {topic}\n\nHello,\nI’m developing Rize in Brampton. Would this task fit a voluntary between-session exercise for interested adult learners? {task}\nYou can use the free worksheet without sending learner names, records or work to me. If useful, I would welcome anonymous feedback about confusing instructions. No purchase or testimonial is required.\nResource: {url}\nAayush Soni · rise.app13@gmail.com\nNot sent: verify the tutor’s interest and contact policy before sending.',
        'newsletter_tip': f'Subject: Free reader exercise — {topic}\n\nHello,\nFor a practical reader tip, here is a small exercise: {task}\nReaders can predict a result, make one attempt and name one adjustment. I’m the developer of Rize, whose free {p["track"]} page collects a related practice format: {url}\nIf this fits your editorial submissions, you are welcome to assess it independently. I am requesting unpaid editorial consideration, not a paid placement.\nAayush Soni · rise.app13@gmail.com\nNot sent: verify a relevant publication and its submission instructions.',
        'podcast_demo': f'Proposed segment: {topic}\nOpening question: What makes a small practice task concrete enough to try?\nLive exercise: {task}\nDiscussion: predict a result, attempt it, inspect the result and choose one adjustment.\nTrack example to adapt: {source}\nFounder disclosure: Rize is my public iPhone beta; I do not have independently measured learning gains to announce.\nClose: {url}\nUnsent pitch angle; host fit, agreement and founder availability remain required.',
        'community_reply': f'Use only in response to an actual matching question.\n\nOne small exercise you could try is: {task} Before starting, predict what you expect; afterwards compare the result and name one adjustment. You can do this without an app.\nOptional disclosure/link, only if permitted: I’m building Rize around short practice sessions; here is the related free resource: {url}\nNot posted. Answer the person’s specific question before considering a link.',
        'live_walkthrough': f'Walkthrough: {topic}\nAsk: What do you think this task is asking you to do?\nShow task: {task}\nAllow an uninterrupted attempt. Do not coach immediately.\nAsk: Where did you hesitate? What would make the next step clearer?\nOffer a retry and the free resource: {url}\nRecording is off by default. This script does not book a session.',
        'before_after': f'Comparison title: {topic}\nCapture A: your genuine starting attempt at “{task}”\nMake one adjustment; capture B.\nCaption structure: “In my first attempt I noticed [actual observation]. I changed [actual choice]. In the retry I noticed [actual difference]. I still need to work on [actual gap].”\nDo not fill these observations with invented results. No claim that Rize alone caused an improvement.\nResource: {url}',
        'myth_check': f'Editorial outline: {topic}\nStart with a real misconception from your own observation or a reliable source. Do not invent what “everyone” believes.\nPractical check: {task}\nBounded example for this track: {source}\nWorked correction: {correction}\nExplain which specific case this establishes and what it does not establish. Verify any broader learning claim against a primary source before publication.\nResource: {url}',
        'two_question': f'Practice prompt: {task}\nQuestion 1: What do you predict you will notice in your attempt? Write a prediction before starting.\nQuestion 2: After trying it, what differs from that prediction? Name one observation rather than awarding yourself a score.\nSeparate track example with answer: {check}\nNext: retry with one adjustment.\n{url}',
        'founder_diary': f'Entry title: {topic}\nToday I tried: {task}\nRecord your real starting point, one difficulty, the adjustment you chose and what happened on retry.\nSay which part remains difficult. Do not present this script as an event that already happened.\nOptional caption: “A small attempt from the person building Rize. Today’s observation: [your real observation].”\n{url}',
        'followup_article': f'Article brief: {topic}\nOpening task: {task}\n1. Define a small, inspectable finish line.\n2. Provide an original example relevant to this exact task. Starting reference for the track: {source}\n3. Show a real or explicitly labelled illustrative attempt.\n4. Explain one correction and invite a new attempt.\n5. State the limits and link {url}.\nThis is an editorial outline, not a finished sourced article. Avoid broad performance claims or duplicate SEO pages.',
        'accessibility_demo': f'Task under review: {task}\nProduction checklist: caption speech; describe visual changes in words; use readable text and static alternatives.\nOffer typed or spoken observations instead of requiring public photos. Keep private work out of the demonstration.\nDemonstrate the actual supported interface using large text and a screen reader before claiming it works.\nRecord tested device/build, actions, observed result and unresolved barriers.\nNot an accessibility certification or a completed device test.\n{url}',
        'group_handout': f'ORGANISER HANDOUT — {topic}\nVoluntary activity: {task}\nPrepare: a safe place and material participants own or may use.\nAgenda: 2 minutes explain; 10 minutes practise; 5 minutes optional discussion; 3 minutes choose a retry.\nFeedback: Was the task clear? Was comparing the result useful? Would you choose another session?\nNo compulsory recording, testimonials, account creation or marketing signup for this handout.\n{url}',
        'permissioned_story': f'Interview topic: {topic}\nAsk: Have you actually tried this task? {task}\nWhat did you do? What was difficult? What changed on a retry, if anything? What did not help?\nTranscribe the person’s actual words. Show the exact proposed quote, image, attribution, destination and context for separate publication permission.\nKeep unknown results unknown. Declining must not affect app access.\nNo story or testimonial exists until a participant provides one.\nContact: rise.app13@gmail.com',
    }
    return formats[p['format']]


def svg(p, width=1080, height=1080):
    lines = textwrap.wrap(p['task'], width=35)
    title = textwrap.wrap(p['topic'], width=30)
    nodes = ['<rect width="100%" height="100%" fill="#0b100e"/>', '<path d="M80 160H1000" stroke="#9bf2bd" stroke-width="5"/>']
    def label(value, y, size, colour='#f5f7f5'):
        nodes.append(f'<text x="80" y="{y}" font-family="Arial,sans-serif" font-size="{size}" fill="{colour}">{E(value)}</text>')
    label('Rize / ' + p['track'], 110, 36, '#9bf2bd')
    y = 260
    for line in title:
        label(line, y, 49); y += 62
    y += 65
    for line in lines:
        label(line, y, 42); y += 56
    label('Try. Check. Choose one adjustment.', height-185, 31, '#9bf2bd')
    label('Free practice · ' + p['cta'].split('/')[-1], height-120, 29)
    label('Original practice graphic · not an iPhone screenshot', height-65, 23, '#b3bdb6')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 1080 {height}">' + ''.join(nodes) + '</svg>'


def build():
    ideas = json.loads((ROOT / 'marketing/ideas-1040.json').read_text(encoding='utf-8'))['ideas']
    OUT.mkdir(exist_ok=True)
    entries, preview, seen = [], [], set()
    for p in ideas:
        body = content(p)
        kind = 'production_script' if p['format'] in {'short_clip','worked_demo','before_after','founder_diary','accessibility_demo'} else 'editorial_outline' if p['format'] in {'myth_check','followup_article'} else 'permission_workflow' if p['format']=='permissioned_story' else 'copy_or_handout'
        filename = p['id'] + '.txt'
        text = f"{p['id']} | {p['topic']} | {p['format']}\nMATERIAL: {kind}\nSTATUS: prepared_not_distributed\nBUDGET: 0; no paid placement authorised\n\n{body}\n\nBEFORE EXTERNAL USE\n{p['requiredBeforeExecution']}\nReview relevance, accuracy and the recipient/community rules. No automated bulk sending.\n"
        (OUT / filename).write_text(text, encoding='utf-8')
        entries.append({'id':p['id'], 'track':p['track'], 'topic':p['topic'], 'format':p['format'], 'material':kind, 'file':filename, 'status':'prepared_not_distributed', 'distributionEvidence':None, 'requires':p['requiredBeforeExecution'], 'costBudget':0})
        preview.append(f'<details><summary>{E(p["id"])} · {E(p["track"])} · {E(p["topic"])} · {E(p["format"])}</summary><pre>{E(text)}</pre></details>')
        key = (p['track'],p['topic'])
        if key not in seen:
            seen.add(key)
            number = len(seen)
            (OUT / f'card-{number:02}.svg').write_text(svg(p), encoding='utf-8')
    manifest = {'note':'All 1,040 entries have materials. Preparation is not distribution, completed filming, a booked session or an actual participant story.', 'entries':entries}
    (OUT / 'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    style = 'body{background:#0b100e;color:#f5f7f5;font:18px/1.6 system-ui;max-width:960px;margin:auto;padding:24px}a{color:#9bf2bd}details{border-top:1px solid #405048;padding:16px 0}summary{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}summary:focus-visible{outline:3px solid #9bf2bd}@media print{body{background:white;color:black}details{break-inside:avoid}}'
    (OUT / 'index.html').write_text('<!doctype html><html lang="en-CA"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rize campaign workspace</title><style>'+style+'</style><h1>1,040 campaign materials</h1><p>Local working library. Materials are prepared; external campaigns remain unexecuted until publication or delivery is confirmed. Use your browser’s Find to locate a topic or format. No trackers, accounts or external scripts.</p>'+''.join(preview)+'</html>',encoding='utf-8')
    (OUT / 'README.txt').write_text('RIZE CAMPAIGN MATERIALS\nOpen index.html to browse, or manifest.json to filter by track, format and prerequisites.\n1,040 text materials and 52 original SVG cards. Some entries are production scripts, article outlines or permission workflows: they are not finished videos, sourced articles, live sessions or actual stories.\nNo material is marked sent or published. Evidence belongs in the private campaign log after verification.\nNo paid service or external account was used by this generator.\n',encoding='utf-8')
    with zipfile.ZipFile(OUT / 'rize-campaign-materials.zip','w',zipfile.ZIP_DEFLATED) as bundle:
        for path in sorted(OUT.iterdir()):
            if path.suffix in {'.txt','.svg','.png','.json','.html'}:
                info = zipfile.ZipInfo(path.name, date_time=(2026,12,8,0,0,0))
                info.compress_type = zipfile.ZIP_DEFLATED
                bundle.writestr(info,path.read_bytes())
    print(json.dumps({'materials':len(entries),'cards':len(seen),'types':dict(Counter(p['material'] for p in entries)),'distributed':0}))


if __name__ == '__main__':
    build()
