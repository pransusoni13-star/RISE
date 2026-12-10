"""Add 100 materials and a combined 1,140-entry library, without publishing posts."""
import html
import importlib.util
import json
from pathlib import Path
import zipfile

ROOT=Path(__file__).resolve().parent
def module(name,filename):
    spec=importlib.util.spec_from_file_location(name,ROOT/filename)
    value=importlib.util.module_from_spec(spec); spec.loader.exec_module(value)
    return value
bank=module('idea_bank','build-idea-bank.py')
pack=module('campaign_pack','build-campaign-pack.py')
topics=[
 ('study','Separate evidence from a conclusion','Read one short paragraph. Mark a stated fact and a conclusion drawn from it. Explain which words support the conclusion.'),
 ('study','Use and remove a memory cue','Choose a term from your own notes. Try its definition, check one helpful cue, then hide the cue and try again. Compare both attempts with the source.'),
 ('coding','A timestamp with a stated zone','For a fixed UTC timestamp, write the expected date and time at the fixed offset UTC+02:00. Check the conversion and keep the offset visible in the label.'),
 ('coding','One intent after a repeated press','Sketch a submit button while a request is pending. Describe what a second press should do and how success or failure returns control to the user.'),
 ('photography','Choose a deliberate horizon','Photograph an object you own with a visible horizontal edge. Compare a level frame and a deliberately tilted frame, changing only the rotation. Explain your choice.'),
]
original=json.loads((ROOT/'campaign-pack/manifest.json').read_text(encoding='utf-8'))['entries']
existing={(r['track'],r['topic'],r['format']) for r in original}
examples={
 'Separate evidence from a conclusion': ('Source: A learner answered two example questions correctly. The source gives no result for other questions.','Observation: two examples were correct. A separate conclusion might be that this learner can solve a new example.','The two answers alone do not establish that every future question will be correct. Label the prediction as a prediction.','Does this source prove mastery of a whole subject? No; it describes two examples.'),
 'Use and remove a memory cue': ('Use the term right triangle from a reliable source: one angle is 90 degrees.','First try the definition without looking. If stuck, use the cue 90, then hide it and explain again.','Compare the explanation with the actual definition, including the condition about one angle.','Does a correct answer with a cue prove you can recall it tomorrow without the cue? No.'),
 'A timestamp with a stated zone': ('Fixed timestamp: 2026-12-09T17:00:00Z. Required display uses the fixed offset UTC+02:00.','Expected display: 2026-12-09 19:00 UTC+02:00.','A bare 19:00 hides the offset. A display of 17:00 UTC+02:00 failed to apply the two-hour conversion.','Does this fixed-offset example establish the daylight-saving rules for a named region? No.'),
 'One intent after a repeated press': ('Toy flow: Idle -> Pending -> Success or Error. One press while Idle starts a request.','A second press during Pending should not start another client request. An Error returns the control for an intentional retry.','A disabled button alone does not establish server-side duplicate protection; describe that as a separate requirement.','Does a sketch prove the running backend prevents duplicates? No; actual client and server behaviour must be tested.'),
 'Choose a deliberate horizon': ('Use an object you own and a horizontal table edge. Keep the object, position and lighting steady.','Take a level frame and a frame with a deliberate tilt. Compare the direction of the table edge.','If you also change the framing distance, you cannot attribute every visible difference to rotation alone.','Is a level frame always better? No. State the intended visual effect and compare it with the actual image.'),
}
entries=[]; texts={}
for track,topic,task in topics:
    pack.EXAMPLES[track]=examples[topic]
    for fmt,action,execution,required in bank.FORMATS:
        p={'id':f'RIZE-{1041+len(entries):04}','track':track,'topic':topic,'task':task,'format':fmt,'action':action,'execution':execution,'requiredBeforeExecution':required,'cta':'https://rise-daily-skill-missions.vercel.app/'+track,'publicBeta':'https://testflight.apple.com/join/gwYy6GNr'}
        assert (track,topic,fmt) not in existing
        text=f"{p['id']} | {topic} | {fmt}\nMATERIAL: draft_material\nSTATUS: prepared_not_distributed\nBUDGET: 0\n\n"+pack.content(p)+f'\n\nBEFORE EXTERNAL USE\n{required}\nReview relevance, sources, recipient rules and permission before distribution. Not an executed campaign.\n'
        filename=p['id']+'.txt'; texts[filename]=text
        entries.append({'id':p['id'],'track':track,'topic':topic,'format':fmt,'material':'draft_material','file':filename,'status':'prepared_not_distributed','distributionEvidence':None,'requires':required,'costBudget':0})
assert len(entries)==100
out=ROOT/'campaign-pack-1140'; out.mkdir(exist_ok=True)
merged=original+entries
manifest={'note':'1,140 local topic-format materials, not 1,140 acquisition channels or externally executed campaigns. The original 1,040-entry pack remains intact. The extension adds five topics in twenty formats.','entries':merged}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
with zipfile.ZipFile(ROOT/'campaign-pack/rize-campaign-materials.zip') as old:
    original_files={n:old.read(n) for n in old.namelist() if n not in {'manifest.json','index.html','README.txt'}}
all_texts={n:b.decode('utf-8') for n,b in original_files.items() if n.startswith('RIZE-') and n.endswith('.txt')}
all_texts.update(texts)
assert len(all_texts)==1140 and len({r['id'] for r in merged})==1140
style='body{font:17px/1.6 system-ui;max-width:960px;margin:auto;padding:24px;background:#0b100e;color:#f5f7f5}details{border-top:1px solid #405048;padding:14px 0}summary{cursor:pointer}summary:focus-visible{outline:3px solid #9bf2bd}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}'
page='<!doctype html><html lang="en-CA"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rize 1,140 campaign materials</title><style>'+style+'</style><h1>1,140 prepared materials</h1><p>Local working library. These are scripts, drafts and permission workflows. Distribution, filming and participant outcomes remain separate. Use Find to choose one relevant topic.</p>'
for r in merged:
    page+='<details><summary>'+html.escape(r['id']+' / '+r['track']+' / '+r['topic']+' / '+r['format'])+'</summary><pre>'+html.escape(all_texts[r['file']])+'</pre></details>'
page+='</html>'
(out/'index.html').write_text(page,encoding='utf-8')
(out/'README.txt').write_text('RIZE 1,140 MATERIALS\nOriginal 1,040 plus 100 supplemental drafts. Open index.html locally. Preparation is not publication, a booked event or a real participant story. No paid marketing purchased.\n',encoding='utf-8')
files={**original_files,**{n:t.encode('utf-8') for n,t in texts.items()}}
for name in ['manifest.json','index.html','README.txt']: files[name]=(out/name).read_bytes()
with zipfile.ZipFile(out/'rize-campaign-materials-1140.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
    for name,data in sorted(files.items()):
        info=zipfile.ZipInfo(name,date_time=(2026,12,9,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,data)
print('Prepared 100 additional materials; combined library has 1,140. No external distribution claimed.')
