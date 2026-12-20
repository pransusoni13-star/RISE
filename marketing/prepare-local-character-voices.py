"""Time local stock TTS clips and derive an amplitude envelope for mouth animation."""
from pathlib import Path
import json,wave,array,math,subprocess,imageio_ffmpeg,os
spec=json.load(open(os.environ['RIZE_FILM_SPEC'],encoding='utf-8-sig')) if os.environ.get('RIZE_FILM_SPEC') else {}
ROOT=Path(spec.get('outputFolder','marketing/local-3d-rize-talking-2026-12-17'));RATE=48000
cues=json.loads((ROOT/'dialogue.json').read_text(encoding='utf-8-sig'))
ff=imageio_ffmpeg.get_ffmpeg_exe();master=array.array('h',[0])*(RATE*18)
levels={name:[0.0]*432 for name in ['Maya','Theo']}
for i,c in enumerate(cues):
 source=ROOT/f'voice-{i}.wav'
 with wave.open(str(source)) as w:duration=w.getnframes()/w.getframerate()
 speed=max(1,duration/(c['end']-c['start']-.06));target=ROOT/f'voice-timed-{i}.wav'
 subprocess.run([ff,'-hide_banner','-loglevel','error','-y','-i',str(source),'-af',f'atempo={speed:.6f},loudnorm=I=-19:TP=-3:LRA=7','-ar',str(RATE),'-ac','1','-c:a','pcm_s16le',str(target)],check=True)
 with wave.open(str(target)) as w:samples=array.array('h',w.readframes(w.getnframes()))
 if len(samples)/RATE>c['end']-c['start']+.05:raise RuntimeError('Speech exceeds cue')
 at=round(c['start']*RATE)
 for j,s in enumerate(samples):
  if at+j<len(master):master[at+j]=max(-32767,min(32767,master[at+j]+s))
 c.update({'rawSeconds':duration,'tempoFactor':speed,'timedSeconds':len(samples)/RATE,'sourceFile':str(source).replace('\\','/')})
 # Per-frame RMS gives speech-timed opening, not a claim of phoneme-level lip sync.
 rms=[]
 for f in range(432):
  start=int(((f/24)-c['start'])*RATE);chunk=samples[max(0,start):min(len(samples),start+RATE//24)] if start+RATE//24>0 and start<len(samples) else []
  rms.append(math.sqrt(sum(s*s for s in chunk)/len(chunk))/32768 if chunk else 0)
 norm=max(.02,sorted(rms)[int(.97*len(rms))]);prev=0
 for f,r in enumerate(rms):
  val=min(1,r/norm);prev=.35*prev+.65*val
  levels[c['speaker']][f]=max(levels[c['speaker']][f],prev if prev>.035 else 0)
with wave.open(str(ROOT/'dialogue-master.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(RATE);w.writeframes(master.tobytes())
(ROOT/'speech-envelope.json').write_text(json.dumps(levels))
(ROOT/'dialogue-timing.json').write_text(json.dumps(cues,indent=2)+'\n')
print(json.dumps([{'speaker':c['speaker'],'duration':round(c['timedSeconds'],2),'speed':round(c['tempoFactor'],2)} for c in cues]))
