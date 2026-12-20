"""Original public-launch stage, not a learner testimonial or app mockup."""
import bpy,math
from mathutils import Vector
S=bpy.context.scene
def material(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);return m
ivory=material('Launch ivory',(.88,.90,.85));mint=material('Launch mint',(.30,.78,.51));dark=material('Launch charcoal',(.023,.055,.04))
remove=('Oak desktop','Desk leg','Notebook','Lamp','Plant','Shelf book','Floating shelf','Wall print','Print motif','Graphite pencil','Held phone','Phone case','Phone illuminated screen','Saved tip line')
for o in list(bpy.data.objects):
 if o.name.startswith(remove):bpy.data.objects.remove(o,do_unlink=True)
for name in ['Studio floor','Back wall']:
 o=bpy.data.objects[name];o.data.materials.clear();o.data.materials.append(ivory)
def block(name,loc,size,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 b=o.modifiers.new('Soft edge','BEVEL');b.width=.05;b.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
block('Launch mint plinth',(0,.6,-.10),(3.8,2,.12),mint)
for i in range(3):block('Stage architectural fin',(-2.1+i*.25,2.85,1.6),(.12,.12,3.2-i*.35),mint)
block('Stage end column',(2.25,2.6,1.4),(.16,.2,2.8),dark)
# Background release number is a build reference, not a user-count or outcome.
font=bpy.data.curves.new('Release build number','FONT');font.body='43';font.align_x='CENTER';font.size=1.2
ob=bpy.data.objects.new('Build43 stage number',font);S.collection.objects.link(ob);ob.location=(.2,2.82,2.5);ob.rotation_euler=(math.pi/2,0,0);ob.data.materials.append(mint)
for frame in range(1,433):
 S.frame_set(frame);t=(frame-1)/24
 for name,sign in [('Maya',1),('Theo',-1)]:
  body=bpy.data.objects[name+' torso'];head=bpy.data.objects[name+' head']
  if t<3:head.rotation_euler=(.025*math.sin(t*3),0,.13*sign);head.keyframe_insert(data_path='rotation_euler',frame=frame)
  arms=sorted((o for o in body.children if o.name.startswith('Shoulder')),key=lambda o:o.location.x)
  for i,upper in enumerate(arms):
   el=next(o for o in upper.children if o.name.startswith('Elbow'))
   upper.rotation_euler=(0,0,(-.1 if i==0 else .1));el.rotation_euler=(-.12,0,0)
   speaking=ENVELOPES[name][frame-1]>.07
   if speaking and i==0:upper.rotation_euler=(-.45,.05,.5);el.rotation_euler=(-1.0,0,.12*math.sin(t*3))
   if name=='Maya' and t<3:upper.rotation_euler=(-.15,0,(-.55 if i==0 else .55));el.rotation_euler=(-.8,0,0)
   if 14<=t<16 and i==1:upper.rotation_euler=(-.3,0,-.4);el.rotation_euler=(-1.2,0,.1*math.sin(t*4))
   upper.keyframe_insert(data_path='rotation_euler',frame=frame);el.keyframe_insert(data_path='rotation_euler',frame=frame)
cam=S.camera;cam.animation_data_clear();cam.data.animation_data_clear()
shots=[(1,72,(2.7,-7,3.8),(.1,.4,1.9),5.0),(73,144,(-3.4,-7,3.7),(.2,.5,1.85),5.1),(145,240,(.30,-8,2.5),(0,-1.1,1.95),4.5),(241,336,(3.1,-7,3.5),(.1,.5,1.95),4.6),(337,384,(-3,-7,3.7),(.2,.5,1.8),4.9),(385,432,(2.8,-7,3.9),(.2,.45,1.75),5.2)]
for a,b,loc,target,scale in shots:
 for f,k in [(a,1),(b,.97)]:
  cam.location=Vector(target)+(Vector(loc)-Vector(target))*k;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
  cam.keyframe_insert(data_path='location',frame=f);cam.keyframe_insert(data_path='rotation_euler',frame=f);cam.data.keyframe_insert(data_path='ortho_scale',frame=f)
for obj in [cam,cam.data]:
 for fc in obj.animation_data.action.fcurves:
  for kp in fc.keyframe_points:kp.interpolation='LINEAR' if int(kp.co.x) in [s[0] for s in shots] else 'CONSTANT'
