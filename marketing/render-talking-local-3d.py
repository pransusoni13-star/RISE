"""Add speech-timed mouths to the approved original local 3D film; preserve its source."""
import bpy,os,json,math,sys
spec=json.load(open(os.environ['RIZE_FILM_SPEC'],encoding='utf-8-sig')) if os.environ.get('RIZE_FILM_SPEC') else {}
ROOT=os.path.abspath(spec.get('outputFolder','marketing/local-3d-rize-talking-2026-12-17'));os.makedirs(ROOT+'/frames',exist_ok=True)
if os.path.exists(ROOT+'/manifest.json') and json.load(open(ROOT+'/manifest.json')).get('status') in ['scheduled_native','published','published_verified']:raise RuntimeError('Distributed film is frozen; use a new output folder')
if os.path.commonpath([ROOT,os.path.abspath('marketing')])!=os.path.abspath('marketing'):raise ValueError('Film output must stay under marketing')
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(spec.get('baseScene','marketing/local-3d-rize-2026-12-16/rize-one-small-task.blend')))
S=bpy.context.scene;S.render.threads_mode='FIXED';S.render.threads=6
held=bpy.data.objects.get('Held phone')
if held:
 for ob in [held]+list(held.children):
  ob.animation_data_clear()
  for frame,hidden in [(1,False),(72,False),(73,True),(432,True)]:
   ob.hide_render=hidden;ob.keyframe_insert(data_path='hide_render',frame=frame)
envelopes=json.load(open(ROOT+'/speech-envelope.json'))
if spec.get('conversationPerformance'):
 roots={n:bpy.data.objects[n] for n in ['Maya','Theo']}
 bodies={n:bpy.data.objects[n+' torso'] for n in roots}
 heads={n:bpy.data.objects[n+' head'] for n in roots}
 # Inward body orientation, mutual attention, listener nods and speaking gestures.
 for frame in range(1,433):
  S.frame_set(frame);t=(frame-1)/24
  roots['Maya'].rotation_euler.z=.10;roots['Theo'].rotation_euler.z=-.16
  for name,sign in [('Maya',1),('Theo',-1)]:
   speaking=envelopes[name][frame-1]>.07
   head=heads[name];body=bodies[name]
   if name=='Maya' and t<3:
    head.rotation_euler.z=.20*math.sin(t*2)+max(0,t-1.9)*.30
   elif name=='Maya' and 10<=t<14:
    head.rotation_euler.x=.18;head.rotation_euler.z=.12
   else:
    yaw=(.85 if speaking else .98) if name=='Maya' else (.60 if speaking else .72)
    head.rotation_euler.z=sign*yaw+.035*math.sin(t*2.4)
    head.rotation_euler.x=(.025 if speaking else .045)*math.sin(t*3.1)
   body.rotation_euler.y=.018*math.sin(t*2.3)
   head.keyframe_insert(data_path='rotation_euler',frame=frame);body.keyframe_insert(data_path='rotation_euler',frame=frame)
   roots[name].keyframe_insert(data_path='rotation_euler',frame=frame)
   if name=='Theo' and ((3<=t<6) or (10<=t<14) or t>=16):
    upper=min((o for o in body.children if o.name.startswith('Shoulder')),key=lambda o:o.location.x)
    elbow=next(o for o in upper.children if o.name.startswith('Elbow'))
    upper.rotation_euler=(-.85+.10*math.sin(t*3),.1,.20)
    elbow.rotation_euler=(-.95+.18*math.sin(t*2.5),0,.1*math.sin(t*2))
    upper.keyframe_insert(data_path='rotation_euler',frame=frame);elbow.keyframe_insert(data_path='rotation_euler',frame=frame)
def material(name,color):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);return m
dark=material('Mouth interior',(.045,.009,.008));tooth=material('Teeth',(.87,.85,.78))
if spec.get('conversationPerformance'):
 for name in ['Maya','Theo']:
  head=bpy.data.objects[name+' head'];skin=next(o for o in head.children if o.name.startswith('Sculpted face')).data.materials[0]
  eyes=[o for o in head.children if o.name.startswith(('Eye white','Iris','Pupil','Eye highlight'))]
  lids=[]
  for side in [-1,1]:
   bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12);lid=bpy.context.object;lid.name='Natural closed eyelid';lid.parent=head;lid.location=(side*.155,-.302,.07);lid.scale=(.119,.075,.137);lid.data.materials.append(skin)
   for p in lid.data.polygons:p.use_smooth=True
   lids.append(lid)
  for frame in range(1,433):
   t=(frame-1)/24;phase=(t+(0 if name=='Maya' else 1.3))%4.1
   closed=phase>3.90 and phase<4.07
   for eye in eyes:
    eye.scale.z=eye.get('restScaleZ',eye.scale.z);eye.hide_render=closed;eye.keyframe_insert(data_path='scale',frame=frame);eye.keyframe_insert(data_path='hide_render',frame=frame)
   for lid in lids:lid.hide_render=not closed;lid.keyframe_insert(data_path='hide_render',frame=frame)
for name in ['Maya','Theo']:
 head=bpy.data.objects[name+' head'];smile=next(o for o in head.children if o.name.startswith('Small smile'))
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12);mouth=bpy.context.object;mouth.name=name+' speech mouth';mouth.parent=head;mouth.location=(0,-.323,-.215);mouth.scale=(.125,.033,.001);mouth.data.materials.append(dark)
 for p in mouth.data.polygons:p.use_smooth=True
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8);teeth=bpy.context.object;teeth.name=name+' teeth';teeth.parent=head;teeth.location=(0,-.354,-.184);teeth.scale=(.088,.006,.012);teeth.data.materials.append(tooth)
 for frame,amp in enumerate(envelopes[name],1):
  active=amp>.045
  mouth.scale=(.122+.015*amp,.033,.008+.072*amp)
  mouth.hide_render=not active;teeth.hide_render=amp<.28;smile.hide_render=active
  mouth.keyframe_insert(data_path='scale',frame=frame);mouth.keyframe_insert(data_path='hide_render',frame=frame)
  teeth.keyframe_insert(data_path='hide_render',frame=frame);smile.keyframe_insert(data_path='hide_render',frame=frame)
  teeth.location.z=-.215+(.008+.072*amp)*.6;teeth.keyframe_insert(data_path='location',frame=frame)
if spec.get('sceneVariant')=='recall_classroom':
 import runpy
 runpy.run_path('marketing/style-recall-classroom.py',init_globals={'SPEC':spec,'ENVELOPES':envelopes})
if spec.get('sceneVariant')=='launch_studio':
 import runpy
 runpy.run_path('marketing/style-launch-studio.py',init_globals={'SPEC':spec,'ENVELOPES':envelopes})
if spec.get('sceneVariant')=='practice_lab':
 import runpy
 runpy.run_path('marketing/style-practice-lab.py',init_globals={'SPEC':spec,'ENVELOPES':envelopes})
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/rize-talking-characters.blend')
frames=[24,96,168,264,348,408] if '--preview' in sys.argv else range(1,433)
for frame in frames:
 S.frame_set(frame);S.render.filepath=ROOT+(f'/preview-{frame}.png' if '--preview' in sys.argv else f'/frames/{frame:04d}.png');bpy.ops.render.render(write_still=True)
 if frame%24==0:print('RIZE_TALKING_PROGRESS',frame,flush=True)
print('RIZE_TALKING_DONE',flush=True)
