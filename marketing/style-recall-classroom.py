"""Distinct classroom performance for the second film; invoked before rendering."""
import bpy, math
from mathutils import Vector
S=bpy.context.scene

def material(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);return m
cream=material('Classroom warm white',(.87,.86,.79))
mint=material('Classroom mint',(.37,.81,.59))
dark=material('Classroom ink',(.025,.07,.055))
chalk=material('Classroom chalk',(.96,.97,.90))
wood=material('Light ash',(.64,.53,.37))

def cube(name,loc,scale,mat,parent=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.scale=scale
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 mod=o.modifiers.new('Rounded edge','BEVEL');mod.width=.035;mod.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 if parent:o.parent=parent;o.location=loc
 return o

def ball(name,loc,scale,mat,parent=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat)
 for p in o.data.polygons:p.use_smooth=True
 if parent:o.parent=parent;o.location=loc
 return o

# Replace the room, furniture and old props rather than recolouring the desk set.
remove=('Oak desktop','Desk leg','Notebook','Lamp','Plant','Shelf book','Floating shelf','Wall print','Print motif','Graphite pencil','Held phone','Phone case','Phone illuminated screen','Saved tip line')
for o in list(bpy.data.objects):
 if o.name.startswith(remove):bpy.data.objects.remove(o,do_unlink=True)
for n in ['Studio floor','Back wall']:
 o=bpy.data.objects[n];o.data.materials.clear();o.data.materials.append(cream)
cube('Classroom skirting',(0,2.92,.18),(10,.1,.23),wood)
cube('Blackboard frame',(.1,2.93,2.24),(3.3,.12,1.65),wood)
cube('Blackboard',(.1,2.85,2.24),(3.13,.04,1.48),dark)
for i in range(3):
 cube('Chalk recall line',(-.56+i*.1,2.81,2.65-i*.3),(1.5-i*.25,.018,.025),chalk)
for x in [-.94,1.03]:ball('Chalk idea', (x,2.80,1.86),(.12,.012,.12),mint)
cube('Bright classroom window',(-2.35,2.89,2.3),(1.05,.1,1.7),chalk)
for x in [-2.84,-2.35,-1.86]:cube('Window frame',(x,2.81,2.3),(.035,.05,1.7),wood)
cube('Window crossbar',(-2.35,2.80,2.3),(1.05,.04,.035),wood)
# A small standing lectern and a blank answer card replace the full desk.
cube('Recall lectern top',(-.55,-.15,1.18),(1.15,.66,.08),cream)
cube('Recall lectern stem',(-.55,-.05,.58),(.13,.14,1.12),mint)
cube('Recall lectern foot',(-.55,-.05,.04),(.65,.42,.07),dark)
cube('Blank answer card',(-.55,-.24,1.24),(.59,.36,.025),chalk)

heads={n:bpy.data.objects[n+' head'] for n in ['Maya','Theo']}
# Nora: high ponytail; Eli: mint cap, distinct from the morning curls/glasses.
ball('Nora ponytail',(-.04,.34,.24),(.18,.19,.43),heads['Maya'].children[0].data.materials[0],heads['Maya'])
hairmat=material('Nora auburn ponytail',(.22,.07,.025));o=bpy.data.objects['Nora ponytail'];o.data.materials.clear();o.data.materials.append(hairmat)
ball('Nora hair tie',(-.02,.35,.40),(.19,.16,.045),mint,heads['Maya'])
for o in list(heads['Theo'].children):
 if o.name.startswith(('Swept hair','Hair wave')):bpy.data.objects.remove(o,do_unlink=True)
ball('Eli cap',(0,.03,.35),(.42,.34,.22),mint,heads['Theo'])
cube('Eli cap brim',(0,-.34,.34),(.62,.28,.035),dark,heads['Theo'])

# Book visibly closes before the retrieval attempt. Not a phone/scrolling opening.
book=bpy.data.objects.new('Closing practice book',None);S.collection.objects.link(book);book.location=(-.54,-.39,1.48)
cube('Book pages',(0,0,0),(.52,.04,.54),chalk,book)
cube('Book back cover',(0,.03,0),(.56,.025,.58),dark,book)
hinge=bpy.data.objects.new('Closing book hinge',None);S.collection.objects.link(hinge);hinge.parent=book;hinge.location=(-.28,0,0)
cover=cube('Moving book cover',(.28,-.035,0),(.56,.025,.58),mint,hinge)
for f,v in [(1,-1.65),(48,-1.65),(80,0),(432,0)]:hinge.rotation_euler.z=v;hinge.keyframe_insert(data_path='rotation_euler',frame=f)
for o in [book,hinge,cover]+list(book.children):
 for f,h in [(1,False),(144,False),(145,True),(432,True)]:o.hide_render=h;o.keyframe_insert(data_path='hide_render',frame=f)

# Distinct lateral framing and standing recall gestures, retaining speech mouths.
for frame in range(1,433):
 S.frame_set(frame);t=(frame-1)/24
 for name in ['Maya','Theo']:
  body=bpy.data.objects[name+' torso'];arms=sorted([o for o in body.children if o.name.startswith('Shoulder')],key=lambda o:o.location.x)
  for i,upper in enumerate(arms):
   elbow=next(o for o in upper.children if o.name.startswith('Elbow'))
   upper.rotation_euler=(.02,0,(-.08 if i==0 else .08));elbow.rotation_euler=(-.12,0,0)
   if name=='Maya' and t<6:
    upper.rotation_euler.x=-.78;elbow.rotation_euler.x=-1.0
   elif name=='Maya' and 10<=t<14:
    if i==1:upper.rotation_euler=(-.48,0,-.28);elbow.rotation_euler=(-1.5,0,.1*math.sin(t*3))
   elif ENVELOPES[name][frame-1]>.07 and i==0:
    upper.rotation_euler=(-.55,0,.32);elbow.rotation_euler=(-1.05,0,.12*math.sin(t*3))
   upper.keyframe_insert(data_path='rotation_euler',frame=frame);elbow.keyframe_insert(data_path='rotation_euler',frame=frame)
cam=S.camera;cam.animation_data_clear();cam.data.animation_data_clear()
shots=[(1,72,(-2.4,-6,3.5),(-.35,.4,1.88),4.3),(73,144,(-2.9,-7,3.4),(.15,.45,1.85),4.9),(145,240,(.3,-8,2.5),(0,-1.1,1.95),4.5),(241,336,(-2.5,-6,3.6),(-.25,.45,1.9),4.5),(337,384,(-2.6,-6,3.5),(.22,.55,1.95),4.8),(385,432,(-2.9,-7,3.8),(.2,.5,1.7),5.1)]
for a,b,loc,target,scale in shots:
 for f,k in [(a,1),(b,.97)]:
  cam.location=Vector(target)+(Vector(loc)-Vector(target))*k;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
  cam.keyframe_insert(data_path='location',frame=f);cam.keyframe_insert(data_path='rotation_euler',frame=f);cam.data.keyframe_insert(data_path='ortho_scale',frame=f)
for obj in [cam,cam.data]:
 for fc in obj.animation_data.action.fcurves:
  for kp in fc.keyframe_points:kp.interpolation='LINEAR' if int(kp.co.x) in [s[0] for s in shots] else 'CONSTANT'
