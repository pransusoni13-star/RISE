"""Original local Blender film. No API, purchased models, or borrowed recordings.
blender -b -t 6 --python marketing/render-local-3d-rize.py -- --preview
Remove --preview to render all 432 frames. Output is a review draft, not a post.
"""
import bpy, math, os, sys, random, json, time
from mathutils import Vector
random.seed(19)
SPEC=json.load(open(os.environ['RIZE_FILM_SPEC'],encoding='utf-8-sig')) if os.environ.get('RIZE_FILM_SPEC') else {}
ROOT=os.path.abspath(SPEC.get('outputFolder','marketing/local-3d-rize-2026-12-16'))
if os.path.commonpath([ROOT,os.path.abspath('marketing')])!=os.path.abspath('marketing'):raise ValueError('Film output must stay under marketing')
os.makedirs(ROOT,exist_ok=True)
if os.path.exists(ROOT+'/manifest.json') and json.load(open(ROOT+'/manifest.json')).get('status') in ['scheduled_native','published','published_verified']:raise RuntimeError('Distributed film is frozen; use a new output folder')
os.makedirs(ROOT+'/frames',exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
S=bpy.context.scene
S.render.engine='BLENDER_EEVEE_NEXT'
S.render.resolution_x=720; S.render.resolution_y=1280; S.render.resolution_percentage=100
S.render.fps=24; S.frame_start=1; S.frame_end=432
S.render.image_settings.file_format='PNG'; S.render.film_transparent=False
S.world.color=(.25,.25,.25)
S.view_settings.view_transform='AgX'
S.render.threads_mode='FIXED'; S.render.threads=6
S.render.image_settings.color_mode='RGB'
S.render.filepath=ROOT+'/frames/'
if '--studio' in sys.argv:
 S.render.engine='BLENDER_WORKBENCH'
 sh=S.display.shading;sh.light='STUDIO';sh.studiolight_rotate_z=.4
 sh.color_type='TEXTURE';sh.show_shadows=True;sh.show_cavity=True;sh.cavity_type='BOTH'
 sh.curvature_ridge_factor=1.4;sh.curvature_valley_factor=1.1
 sh.cavity_ridge_factor=1.1;sh.cavity_valley_factor=1.3
 sh.show_specular_highlight=False;sh.background_type='WORLD';sh.show_object_outline=False
 sh.shadow_intensity=.28
 S.display.render_aa='16'
try: S.eevee.taa_render_samples=16
except: pass

def mat(name,c,rough=.55,metal=0,emission=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1)
 p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emission:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emission
 return m
INK=mat('Deep charcoal',(.014,.026,.021)); GREEN=mat('Rize mint',(.31,.87,.56))
PAPER=mat('Warm ivory',(.88,.87,.80)); WHITE=mat('White',(.97,.98,.95))
WOOD=mat('Honey oak',(.32,.20,.11)); WALL=mat('Sage plaster',(.11,.18,.15))
SKIN=mat('Warm brown skin',(.43,.21,.115)); SKIN2=mat('Warm tan skin',(.67,.39,.23))
HAIR=mat('Curly espresso hair',(.025,.014,.01)); JEANS=mat('Charcoal trousers',(.03,.045,.04))
GOLD=mat('Warm accent',(.98,.55,.12)); IRIS=mat('Brown irises',(.12,.057,.021))
TEXTWHITE=mat('Caption ivory',(.95,.98,.94),emission=1)
TEXTMINT=mat('Caption mint',(.37,.95,.65),emission=1)

def smooth(o):
 if o.type=='MESH':
  for p in o.data.polygons:p.use_smooth=True
 return o
def sphere(name,loc,scale,m,parent=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=loc)
 o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(m);smooth(o)
 if parent:o.parent=parent;o.location=loc
 return o
def box(name,loc,scale,m,bevel=.07,parent=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name
 o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(m)
 if bevel:
  mod=o.modifiers.new('Soft rounded edges','BEVEL');mod.width=bevel;mod.segments=3
  o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 if parent:o.parent=parent;o.location=loc
 return o
def empty(name,loc,parent=None):
 o=bpy.data.objects.new(name,None);S.collection.objects.link(o);o.location=loc
 if parent:o.parent=parent
 return o
def curve(name,points,m,r=.018,parent=None):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3
 q=c.splines.new('BEZIER');q.bezier_points.add(len(points)-1)
 for p,co in zip(q.bezier_points,points):p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
 o=bpy.data.objects.new(name,c);S.collection.objects.link(o);o.data.materials.append(m)
 if parent:o.parent=parent
 return o
def txt(name,body,loc,size,m,parent=None):
 c=bpy.data.curves.new(name,'FONT');c.body=body;c.align_x='CENTER';c.size=size;c.space_line=1.1
 c.extrude=.0001
 font='C:/Windows/Fonts/arialbd.ttf'
 if os.path.exists(font):c.font=bpy.data.fonts.load(font,check_existing=True)
 o=bpy.data.objects.new(name,c);S.collection.objects.link(o);o.location=loc;o.data.materials.append(m)
 if parent:o.parent=parent
 return o
def key(o,prop,frame,value):
 setattr(o,prop,value);o.keyframe_insert(data_path=prop,frame=frame)
def vis(o,start,end):
 for f,v in [(1,True),(max(1,start-1),True),(start,False),(end,False),(end+1,True)]:
  o.hide_render=v;o.keyframe_insert(data_path='hide_render',frame=f)

# An authored miniature set, softly lit from three directions.
box('Studio floor',(0,0,-.18),(200,200,.3),WALL,.05)
box('Back wall',(0,3.1,2.2),(10,.20,5),WALL)
box('Oak desktop',(0,-.10,1.20),(3.25,1.25,.13),WOOD,.09)
for x in [-1.32,1.32]:
 for y in [-.54,.36]:box('Desk leg',(x,y,.53),(.10,.10,1.2),INK)
box('Notebook',(-.3,-.45,1.30),(.70,.43,.055),PAPER,.025)
for i in range(5):box('Notebook ruled line',(-.30,-.57+i*.06,1.333),(.51,.006,.002),WALL,0)
box('Notebook spine',(-.63,-.45,1.337),(.02,.39,.01),GREEN,.003)
box('Lamp base',(1.05,.2,1.31),(.40,.30,.06),INK)
curve('Lamp stem',[(1.05,.2,1.31),(1.05,.2,2.10),(.80,.1,2.35)],INK,.03)
sphere('Lamp shade',(.77,.1,2.28),(.26,.22,.12),GREEN)
sphere('Plant pot',(-1.25,.28,1.43),(.16,.16,.20),PAPER)
for i in range(6):
 a=i*2.4;sphere('Plant leaf',(-1.25+math.cos(a)*.13,.28+math.sin(a)*.12,1.72+(i%3)*.12),(.07,.035,.22),GREEN)
for i in range(3):
 box('Shelf book',(-1.1+i*.30,2.83,1.93),(.23,.32,.6+ i*.07),[PAPER,GREEN,GOLD][i])
box('Floating shelf',(-.75,2.85,1.59),(1.5,.50,.09),WOOD)
box('Wall print',(1.48,2.94,2.23),(1.0,.07,1.27),PAPER)
sphere('Print motif',(1.48,2.88,2.23),(.30,.018,.30),GREEN)

def character(name,x,y,skin,coat,glasses=False,curly=False):
 root=empty(name,(x,y,0)); body=empty(name+' torso',(0,0,0),root)
 sphere('Rounded jacket',(0,0,1.45),(.40,.27,.56),coat,body)
 box('Jacket seam',(0,-.27,1.5),(.018,.015,.65),INK,.005,body)
 for side in [-1,1]:
  leg=empty('Hip',(.18*side,0,.94),body)
  sphere('Trousers',(0,0,-.37),(.15,.16,.44),JEANS,leg)
  sphere('Sneaker',(0,-.08,-.81),(.18,.27,.12),WHITE,leg)
 sphere('Neck',(0,0,1.99),(.13,.13,.2),skin,body)
 head=empty(name+' head',(0,0,2.36),body)
 sphere('Sculpted face',(0,0,0),(.40,.33,.48),skin,head)
 for side in [-1,1]:
  sphere('Ear',(.4*side,0,0),(.075,.055,.12),skin,head)
  sphere('Eye white',(.155*side,-.294,.07),(.11,.06,.125),WHITE,head)
  sphere('Iris',(.155*side,-.347,.066),(.050,.023,.060),IRIS,head)
  sphere('Pupil',(.155*side,-.368,.066),(.025,.012,.038),INK,head)
  sphere('Eye highlight',(.155*side-.014,-.38,.087),(.012,.009,.014),WHITE,head)
  curve('Expressive eyebrow',[(side*.055,-.316,.25),(side*.16,-.34,.27),(side*.25,-.29,.22)],HAIR,.028,head)
 sphere('Nose',(0,-.34,-.04),(.075,.08,.1),skin,head)
 mouth=curve('Small smile',[(-.12,-.30,-.21),(0,-.337,-.23),(.12,-.30,-.21)],INK,.012,head)
 if curly:
  sphere('Curly hair foundation',(0,.055,.31),(.39,.32,.23),HAIR,head)
  for i in range(30):
   a=i*2.399;z=.29+(i%5)*.045;r=.35*math.sqrt(max(.1,1-(z/.56)**2))
   sphere('Sculpted curl',(math.cos(a)*r,math.sin(a)*r+.035,z),(.075,.09,.08),HAIR,head)
 else:
  sphere('Swept hair',(0,.04,.36),(.40,.32,.21),HAIR,head)
  for i in range(5):sphere('Hair wave',(-.26+i*.12,-.17,.37+i*.01),(.13,.14,.11),HAIR,head)
 if glasses:
  for side in [-1,1]:
   points=[(.155*side+.13*math.cos(a),-.371,.07+.145*math.sin(a)) for a in [j*math.tau/20 for j in range(21)]]
   curve('Round glasses',points,INK,.012,head)
  curve('Glasses bridge',[(-.03,-.377,.08),(0,-.39,.10),(.03,-.377,.08)],INK,.012,head)
 arms=[]
 for side in [-1,1]:
  upper=empty('Shoulder',(.37*side,0,1.78),body)
  sphere('Jacket sleeve',(0,0,-.22),(.145,.145,.29),coat,upper)
  elbow=empty('Elbow',(0,0,-.43),upper)
  sphere('Forearm',(0,0,-.18),(.095,.095,.24),skin,elbow)
  hand=sphere('Hand',(0,0,-.40),(.11,.075,.14),skin,elbow)
  sphere('Thumb',(.085*side,-.035,-.35),(.045,.045,.08),skin,elbow)
  arms.append((upper,elbow,hand))
 eyes=[o for o in head.children if o.name.startswith(('Eye white','Iris','Pupil','Eye highlight'))]
 for ob in eyes:ob['restScaleZ']=ob.scale.z
 return dict(root=root,body=body,head=head,arms=arms,mouth=mouth,eyes=eyes)

ca,cb=SPEC.get('characters',[{},{}])
def costume(config,default,name):return mat(name,tuple(config['coat'])) if 'coat' in config else default
def complexion(config,default,name):return mat(name,tuple(config['skin'])) if 'skin' in config else default
A=character('Maya',-.58,.48,complexion(ca,SKIN,'New protagonist skin'),costume(ca,GREEN,'New protagonist coat'),ca.get('glasses',False),ca.get('curly',True))
B=character('Theo',1.25,.95,complexion(cb,SKIN2,'New companion skin'),costume(cb,PAPER,'New companion coat'),cb.get('glasses',True),cb.get('curly',False))
for c,config in [(A,ca),(B,cb)]:
 c['head'].scale=tuple(config.get('headScale',[1,1,1]))
 if 'hair' in config:
  hm=mat('Individual hair',tuple(config['hair']))
  for ob in c['head'].children:
   if ob.name.startswith(('Sculpted curl','Curly hair foundation','Swept hair','Hair wave')):ob.data.materials.clear();ob.data.materials.append(hm)
B['root'].scale=(.94,.94,.94)
# Pencil held in the practising character's right hand.
pencil=box('Graphite pencil',(.04,-.04,-.43),(.018,.018,.37),GOLD,.005,A['arms'][1][1]);pencil.rotation_euler=(.6,0,.2)
vis(pencil,241,336)

# Small phone held at chest height in the opening shot.
held=empty('Held phone',(-.56,-.35,1.80))
box('Phone case',(0,0,0),(.27,.045,.49),INK,.04,held)
box('Phone illuminated screen',(0,-.027,.02),(.23,.009,.40),GREEN,.025,held)
for i in range(4):box('Saved tip line',(0,-.034,.14-i*.07),(.16,.006,.025),PAPER,.005,held)
for o in [held]+list(held.children):vis(o,1,72)

# A real supplied beta screenshot mounted on a 3D phone for the middle shot.
phone=empty('Product phone',(0,-1.12,1.60))
case=box('Product phone case',(0,0,0),(1.23,.12,2.63),INK,.13,phone)
screenpath=SPEC.get('screenshot','C:/Users/prans/Downloads/IMG_3676.jpeg')
im=bpy.data.images.load(screenpath);im.pack()
screenmat=bpy.data.materials.new('Genuine beta screenshot');screenmat.use_nodes=True
nodes=screenmat.node_tree.nodes;nodes.clear();out=nodes.new('ShaderNodeOutputMaterial');em=nodes.new('ShaderNodeEmission');tex=nodes.new('ShaderNodeTexImage');tex.image=im
screenmat.node_tree.links.new(tex.outputs['Color'],em.inputs['Color']);em.inputs['Strength'].default_value=.8;screenmat.node_tree.links.new(em.outputs[0],out.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=1);screen=bpy.context.object;screen.name='Actual Rize beta capture';screen.parent=phone;screen.location=(0,-.066,0);screen.rotation_euler=(math.pi/2,0,0);screen.scale=(2.24*im.size[0]/im.size[1],2.24,1);screen.data.materials.append(screenmat)
for o in [phone,case,screen]:vis(o,145,240)

# Camera and soft studio lighting.
bpy.ops.object.camera_add(location=(5,-10,5.6));cam=bpy.context.object;S.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=5.8;cam.data.lens=45
def point(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;point(o,(0,0,1.2))
light('Large warm key',(-3,-4,7),650,5,(1,.86,.71))
light('Soft face fill',(4,-3,4),380,4,(.76,.87,1))
light('Mint rim',(.5,3,5),750,3,(.67,1,.80))

# Camera-space captions keep a consistent readable hierarchy in every shot.
brand=txt('Brand','R I Z E',(-.89,2.30,-5),.12,TEXTMINT,cam)
captions=[(1,72,'Saved every tip.\nStarted none?'),(73,144,'One small task.\nStart there.'),(145,240,'Your next step.\nRight here.'),(241,336,'Try it.\nNotice one thing.'),(337,384,'Keep the lesson.\nTry again.'),(385,432,'A little practice.\nRize.')]
for a,b,line in captions:
 o=txt('Story caption',line,(0,1.68,-5),.25,TEXTWHITE,cam);vis(o,a,b)
detail=txt('Beta qualifier','Free iPhone beta · link in bio',(0,-2.05,-5),.12,TEXTWHITE,cam)
fine=txt('Account requirement','TestFlight + Rize account required',(0,-2.28,-5),.085,TEXTWHITE,cam)
proof=txt('Fictional scene','Original 3D animation · fictional learners',(0,-2.42,-5),.069,TEXTWHITE,cam)
for o in [detail,fine]:vis(o,385,432)
screencredit=txt('Screen provenance','Actual beta screenshot · captured before Build 43',(0,-2.08,-5),.067,TEXTWHITE,cam);vis(screencredit,145,240)
overlay=empty('Phone-safe caption layout',(0,0,-5),cam)
for ob in list(cam.children):
 if ob.type=='FONT':ob.parent=overlay;ob.location.z=0
for axis in range(3):
 driver=overlay.driver_add('scale',axis).driver;driver.expression='framing / 5.8'
 var=driver.variables.new();var.name='framing';var.targets[0].id_type='CAMERA';var.targets[0].id=cam.data;var.targets[0].data_path='ortho_scale'
# Final typography is composited after rendering so it cannot cast shadows or be occluded.
for ob in list(bpy.data.objects):
 if ob.type=='FONT':bpy.data.objects.remove(ob,do_unlink=True)

def pose(t):
 f=round(t*24)+1
 # Breath, head turns, independent shoulders/elbows and hand gestures.
 A['body'].location.z=.012*math.sin(t*2.8)
 B['body'].location.z=.010*math.sin(t*2.6+1)
 A['head'].rotation_euler=(.025*math.sin(t*2),0,.06*math.sin(t*1.2))
 B['head'].rotation_euler=(.03*math.sin(t*1.4),0,-.15+.05*math.sin(t))
 for c in [A,B]:
  for upper,elbow,hand in c['arms']:upper.rotation_euler=(.04*math.sin(t*2),0,0);elbow.rotation_euler=(-.10,0,0)
 if t<3:
  A['head'].rotation_euler.x=.14+.055*math.sin(t*2.4)
  A['head'].rotation_euler.z=.18*math.sin(t*2.0)
  for up,el,hand in A['arms']:up.rotation_euler.x=-.80+.07*math.sin(t*3);el.rotation_euler.x=-.95+.06*math.sin(t*3+.5)
 elif t<6:
  A['head'].rotation_euler.z=.35*math.sin(min(1,(t-3))*math.pi/2)
  up,el,_=B['arms'][0];up.rotation_euler=(-.65,-.3,-.35);el.rotation_euler=(-.8,0,.1*math.sin(t*4))
 elif t<10:
  A['head'].rotation_euler.z=-.12;B['head'].rotation_euler.z=.1
 elif t<14:
  A['head'].rotation_euler.x=.17
  up,el,_=A['arms'][1];up.rotation_euler=(-1.05,-.1,-.19+.07*math.sin(t*6));el.rotation_euler=(-.52,0,.07*math.sin(t*8))
  A['arms'][0][0].rotation_euler.x=-.9;A['arms'][0][1].rotation_euler.x=-.6
 elif t<16:
  A['head'].rotation_euler.x=-.07
  A['arms'][1][0].rotation_euler=(-.7,-.2,-.7);A['arms'][1][1].rotation_euler=(-1.6,0,0)
  B['arms'][0][0].rotation_euler=(-.6,.2,.7);B['arms'][0][1].rotation_euler=(-1.55,0,0)
 else:
  A['arms'][0][0].rotation_euler=(-.35,0,.7);A['arms'][0][1].rotation_euler=(-1.85,0,.15*math.sin(t*8))
 for c in [A,B]:
  phase=(t+(0 if c is A else 1.3))%4.1
  blink=1-.94*math.sin((phase-3.88)/.22*math.pi) if phase>3.88 else 1
  for ob in c['eyes']:
   ob.scale.z=ob['restScaleZ']*blink;ob.keyframe_insert(data_path='scale',frame=f)
  for o in [c['body'],c['head']]+[v for arm in c['arms'] for v in arm[:2]]:
   o.keyframe_insert(data_path='rotation_euler',frame=f);o.keyframe_insert(data_path='location',frame=f)

for f in range(1,433,2):pose((f-1)/24)
pose(431/24)
# Six deliberate compositions: close-up, two-shot, product, practice, reaction, end.
shots=[(1,72,(3,-6,3.5),(-.48,.4,2.1),3.9),(73,144,(4.3,-8,4.1),(.12,.25,1.8),5.0),(145,240,(.30,-8,2.5),(0,-1.1,1.95),4.5),(241,336,(2.5,-5.5,4.8),(-.32,-.2,1.55),4.5),(337,384,(3,-7,3.9),(.35,.5,2),4.8),(385,432,(4,-8,4.4),(.25,.3,1.65),5.4)]
for start,end,loc,target,scale in shots:
 for f,k in [(start,1.0),(end,.975)]:
  cam.location=Vector(target)+(Vector(loc)-Vector(target))*k;point(cam,target);cam.data.ortho_scale=scale
  cam.keyframe_insert(data_path='location',frame=f);cam.keyframe_insert(data_path='rotation_euler',frame=f);cam.data.keyframe_insert(data_path='ortho_scale',frame=f)
# Keep camera transitions as clean cuts, with a subtle push within each shot.
for obj in [cam,cam.data]:
 if obj.animation_data and obj.animation_data.action:
  for fc in obj.animation_data.action.fcurves:
   for kp in fc.keyframe_points:kp.interpolation='LINEAR' if int(kp.co.x) in [x[0] for x in shots] else 'CONSTANT'

S.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/rize-one-small-task.blend')
if '--scene-only' in sys.argv:sys.exit(0)
if '--preview' in sys.argv:
 for f in [36,108,192,288,360,408]:
  S.frame_set(f);S.render.filepath=ROOT+f'/preview-{f}.png';bpy.ops.render.render(write_still=True)
else:
 for f in range(1,433):
  dest=ROOT+f'/frames/{f:04d}.png'
  if os.path.exists(dest):continue
  S.frame_set(f);S.render.filepath=dest;bpy.ops.render.render(write_still=True)
  if f%24==0:print('RIZE_RENDER_PROGRESS',f,flush=True)
print('RIZE_RENDER_COMPLETE',flush=True)
