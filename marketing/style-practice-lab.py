"""A photography workbench and moving subject for the second daily story."""
import bpy, math, runpy
from mathutils import Vector
runpy.run_path('marketing/style-launch-studio.py', init_globals={'ENVELOPES': ENVELOPES})
S = bpy.context.scene
for o in list(bpy.data.objects):
    if o.name.startswith(('Build43', 'Stage architectural', 'Stage end', 'Launch mint')):
        bpy.data.objects.remove(o, do_unlink=True)

def mat(name, colour):
    m=bpy.data.materials.new(name);m.diffuse_color=(*colour,1);return m
ink=mat('Photo studio ink',(.035,.055,.06))
paper=mat('Photo studio white',(.93,.94,.88))
mint=mat('Photo studio mint',(.30,.78,.51))
for name in ['Studio floor','Back wall']:
    o=bpy.data.objects[name];o.data.materials.clear();o.data.materials.append(ink)

def cube(name, loc, scale, material):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=bpy.context.object;o.name=name;o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material)
    b=o.modifiers.new('Soft photo prop edges','BEVEL');b.width=.045;b.segments=3
    return o

cube('Photo workbench',(-.35,.1,1.05),(1.65,.7,.1),paper)
for x in [-1.0,.3]:cube('Photo bench leg',(x,.15,.51),(.08,.42,1.02),mint)
# An original toy camera and a simple still-life subject, not an app screen.
camera=cube('Toy camera',(-.7,-.05,1.36),(.56,.18,.37),ink)
bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.13,depth=.20,location=(-.7,-.20,1.36),rotation=(math.pi/2,0,0))
bpy.context.object.name='Toy camera lens';bpy.context.object.data.materials.append(mint)
cube('Toy shutter',(-.85,-.05,1.56),(.11,.09,.04),mint)
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=(.10,.14,1.26))
subject=bpy.context.object;subject.name='Still life subject';subject.scale=(.16,.16,.16);subject.data.materials.append(mint)
cube('White photo backdrop',(.45,1.1,1.65),(1.0,.06,1.25),paper)
for frame in range(1,433):
    t=(frame-1)/24
    # The visible lateral change illustrates comparing two frames.
    subject.location.x=.1+(.22*min(1,max(0,(t-10)/2)))
    subject.keyframe_insert(data_path='location',frame=frame)
cam=S.camera
cam.animation_data_clear();cam.data.animation_data_clear()
shots=[(1,72,(-2.8,-7,3.7),(-.2,.3,1.9),4.5),(73,144,(3.1,-7,3.6),(.1,.4,1.85),4.8),(145,240,(.3,-8,2.5),(0,-1.1,1.95),4.5),(241,336,(-2.6,-6,3.3),(-.15,.3,1.8),4.1),(337,384,(2.6,-6,3.6),(.2,.3,1.85),4.7),(385,432,(-2.8,-7,3.8),(.1,.35,1.75),5.0)]
for a,b,loc,target,scale in shots:
    for f,k in [(a,1),(b,.97)]:
        cam.location=Vector(target)+(Vector(loc)-Vector(target))*k
        cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.ortho_scale=scale
        cam.keyframe_insert(data_path='location',frame=f);cam.keyframe_insert(data_path='rotation_euler',frame=f);cam.data.keyframe_insert(data_path='ortho_scale',frame=f)
for obj in [cam,cam.data]:
    for fc in obj.animation_data.action.fcurves:
        for kp in fc.keyframe_points:kp.interpolation='LINEAR' if int(kp.co.x) in [s[0] for s in shots] else 'CONSTANT'
