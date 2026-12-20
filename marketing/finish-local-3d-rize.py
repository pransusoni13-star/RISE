"""Create an original soundtrack and encode the reviewed Blender frame sequence."""
import os, math, wave, struct, subprocess, json, hashlib, shutil, sys
from pathlib import Path
import imageio_ffmpeg
from release_copy import load_release, public_caption
SPEC=json.load(open(os.environ['RIZE_FILM_SPEC'],encoding='utf-8-sig')) if os.environ.get('RIZE_FILM_SPEC') else {}
ROOT=Path(SPEC['outputFolder'])
if not ROOT.resolve().is_relative_to(Path('marketing').resolve()) or ROOT.resolve()==Path('marketing').resolve():
 raise ValueError('Use a new output folder under marketing')
ROOT.mkdir(exist_ok=True)
if (ROOT/'manifest.json').exists() and json.loads((ROOT/'manifest.json').read_text(encoding='utf-8')).get('status') in ['scheduled_native','published','published_verified']:raise RuntimeError('Distributed film is frozen; use a new output folder')
RELEASE=load_release()
caption=public_caption(SPEC,RELEASE)
portrait=SPEC.get('filmTreatment')=='studio-portrait'
RATE=48000;SECONDS=18;BPM=SPEC.get('music',{}).get('bpm',108);beat=60/BPM
notes=SPEC.get('music',{}).get('notes',[60,64,67,71,62,65,69,72,57,60,64,67,55,59,62,67])
pcm=bytearray()
for i in range(RATE*SECONDS):
 t=i/RATE;slot=int(t/(beat/2));p=t%(beat/2);note=notes[slot%len(notes)];hz=440*2**((note-69)/12)
 # Original bell/pluck melody, warm bass and restrained percussion.
 melody=(math.sin(2*math.pi*hz*p)+SPEC.get('music',{}).get('harmonic',.28)*math.sin(4*math.pi*hz*p))*math.exp(-p*SPEC.get('music',{}).get('decay',12))*.14
 if SPEC.get('music',{}).get('style')=='wooden-mallets':
  # A slower wooden-mallet phrase with a separate timbre and rhythm.
  p=t%beat;note=notes[int(t/beat)%len(notes)];hz=440*2**((note-69)/12)
  melody=(math.sin(2*math.pi*hz*p)*math.exp(-p*7)+.35*math.sin(6*math.pi*hz*p)*math.exp(-p*22))*.17
 bar=int(t/(beat*4));root=SPEC.get('music',{}).get('bassNotes',[48,50,45,43])[bar%4];freq=440*2**((root-69)/12)
 bass=math.sin(2*math.pi*freq*t)*.09*(.7+.3*math.exp(-(t%beat)*6))
 k=t%beat;kick=math.sin(2*math.pi*(47*k+4*(1-math.exp(-k*35))))*math.exp(-k*29)*.22
 noise=math.sin(i*12.9898)*math.cos(i*4.1414)
 hat=noise*math.exp(-p*130)*.035
 snare=0
 if int(t/beat)%2:snare=noise*math.exp(-k*40)*.065
 if SPEC.get('music',{}).get('style')=='wooden-mallets':kick*=.22;snare=0;hat*=.35
 # A subtle success chime at the story's reaction cut, not a borrowed sample.
 chime=0
 for onset,nn in [(14,72),(14.14,76),(14.28,79)]:
  d=t-onset
  if 0<=d<1:chime+=math.sin(2*math.pi*440*2**((nn-69)/12)*d)*math.exp(-d*5)*.07
 fade=max(0,min(1,t/.15,(SECONDS-t)/.8));v=(melody+bass+kick+hat+snare+chime)*fade
 if SPEC.get('sceneVariant')=='prototype_workshop':
  # Wooden impact, then a softer bounce. The animated block lands at frame 49.
  for when,strength in [(2,.48),(2.075,.19)]:
   d=t-when
   if 0<=d<.25:v+=strength*(math.sin(910*d)+.6*math.sin(2890*d)+noise*.36)*math.exp(-d*44)
 if SPEC.get('music',{}).get('style')=='beat-challenge':
  # Original Rhodes-like syncopated chords. Drop out for a call-and-response.
  phase=t%2
  cue=phase-(1.25 if phase>=1.25 else .75 if phase>=.75 else 0)
  melody=0
  if 2<=t<10 or t>=14:
   for key in notes[bar%4*4:bar%4*4+4]:
    theta=math.tau*440*2**((key-69)/12)*cue
    melody+=.069*math.sin(theta+.38*math.sin(theta*2)*math.exp(-cue*8))*math.exp(-3*cue)*min(1,cue*300)
   v=(melody+bass*.76+kick*.6+snare*.46+hat*.45)*fade
  else:v=0
  for start in [0,10,12]:
   elapsed=t-start
   if 0<=elapsed<2:
    index=int(elapsed*2)
    if start==0 and index==2:continue
    d=elapsed-index*.5
    loud=.58 if start==10 else .17 if start==12 else .62
    fundamental=145 if index==0 else 210
    v+=loud*(math.sin(math.tau*(d*fundamental+.9*(1-math.exp(-d*65))))*math.exp(-d*18)+noise*.33*math.exp(-d*50))
 l=max(-.95,min(.95,v));r=max(-.95,min(.95,v+melody*.08*math.sin(t*1.4)))
 pcm.extend(struct.pack('<hh',int(l*32767),int(r*32767)))
wav=ROOT/'original-small-steps.wav'
with wave.open(str(wav),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(RATE);w.writeframes(pcm)
ff=imageio_ffmpeg.get_ffmpeg_exe();out=ROOT/SPEC.get('filename','rize-one-small-task-3d.mp4')
font=Path('.pytest_cache/release-audit/local3d-caption-font.ttf');shutil.copyfile('C:/Windows/Fonts/arialbd.ttf',font)
typework=ROOT/'typography';typework.mkdir(exist_ok=True)
filters=[]
if SPEC.get('captionPanel') and not portrait:
 filters+=['drawbox=x=18:y=142:w=684:h=139:color=0xF4F5EC@0.96:t=fill',"drawbox=x=28:y=963:w=664:h=100:color=0xF4F5EC@0.96:t=fill:enable='between(t,16,18)'"]
def text(body,y,size,start=0,end=18,colour=None):
 colour=colour or SPEC.get('captionColour','white')
 p=typework/f'line-{len(filters)}.txt';p.write_text(body,encoding='utf-8')
 filters.append(f"drawtext=fontfile='{font.as_posix()}':textfile='{p.as_posix()}':fontcolor={colour}:fontsize={size}:x=(w-text_w)/2:y={y}:shadowcolor=black@0.40:shadowx=1:shadowy=2:enable='between(t,{start},{end})'")
text('R I Z E',78,25,colour=SPEC.get('brandColour','0x9BF0C1'))
for a,b,l1,l2 in SPEC.get('captions',[(0,3,'Saved every tip.','Started none?'),(3,6,'One small task.','Start there.'),(6,10,'Your next step.','Right here.'),(10,14,'Try it.','Notice one thing.'),(14,16,'Keep the lesson.','Try again.'),(16,18,'A little practice.','Rize.')]):
 text(l1,157,43,a,b-.001);text(l2,213,43,a,b-.001)
text('Find Rize on the App Store',981,29,16,18)
text('Rize account required',1028,22,16,18)
if portrait:
 from portrait_mix import portrait_mix
 filters=portrait_mix(SPEC,ROOT)
if '--frame-preview' in sys.argv:
 for frame in [36,108,192,288,360,408]:
  source=ROOT/f'preview-{frame}.png';target=ROOT/f'caption-review-{frame}.jpg'
  subprocess.run([ff,'-hide_banner','-loglevel','error','-y','-i',str(source),'-vf',f'setpts=PTS+{(frame-1)/24}/TB,'+','.join(filters),'-frames:v','1',str(target)],check=True)
 print('Six caption layouts generated');sys.exit(0)
frames=list((ROOT/'frames').glob('*.png'))
if len(frames)!=432:raise RuntimeError(f'Expected 432 rendered frames, found {len(frames)}')
args=[ff,'-hide_banner','-loglevel','error','-y','-framerate','24','-start_number','1','-i',str(ROOT/'frames/%04d.png'),'-i',str(wav)]
talking=(ROOT/'dialogue-master.wav').exists()
if talking:
 args+=['-i',str(ROOT/'dialogue-master.wav'),'-filter_complex','[1:a]volume=0.18[music];[2:a]aformat=channel_layouts=stereo[voice];[voice][music]amix=inputs=2:duration=longest:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=8[mix]','-map','0:v:0','-map','[mix]']
else:args+=['-map','0:v:0','-map','1:a:0','-af','loudnorm=I=-16:TP=-1.5:LRA=8']
args+=['-vf',','.join(filters),'-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','48000','-t','18','-movflags','+faststart',str(out)]
subprocess.run(args,check=True)
subprocess.run([ff,'-hide_banner','-loglevel','error','-i',str(out),'-f','null','-'],check=True)
(ROOT/'caption.txt').write_text(caption,encoding='utf-8')
manifest={'status':'rendered_review_required_not_published','durationSeconds':18,'width':720,'height':1280,'fps':24,'asset':str(out).replace('\\','/'),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'method':'Original procedural 3D scene and keyframed characters rendered locally in Blender 4.5.9. AI-assisted authoring, no charged video generation.','music':'Original synthesized 108 BPM instrumental; not the reference recording or an Instagram-library track.','references':'Third-party recording used for general story/edit inspiration only; none of its footage, characters or audio is included.','screen':'Owner-supplied IMG_3676.jpeg, predates Build 43','paidSpend':0,'checks':{'432FramesPresent':True,'fullFileDecoded':True,'visualReview':False,'audioAudition':False},'captionFile':str(ROOT/'caption.txt').replace('\\','/')}
manifest['music']=f'Original locally synthesised {BPM} BPM instrumental; no borrowed song or recording.'
manifest['screen']=SPEC.get('screenshot','Owner-supplied IMG_3676.jpeg, predates Build 43')
manifest['availability']='app_store'
manifest['availabilityEvidence']=RELEASE
manifest['hasCharacterSpeech']=talking
if talking:manifest['speech']={'method':SPEC.get('voiceEngine','Installed stock Windows TTS')+' voices, timed locally; simple audio-amplitude mouth animation, not phoneme-level lip sync','cues':json.loads((ROOT/'dialogue.json').read_text(encoding='utf-8-sig')),'musicDucked':True,'conversationPerformance':SPEC.get('conversationPerformance',False)}
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print(json.dumps(manifest))
