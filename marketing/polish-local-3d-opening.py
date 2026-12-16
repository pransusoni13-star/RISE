"""Strengthen the opening performance after the first full render."""
import bpy,os,math
ROOT=os.path.abspath('marketing/local-3d-rize-2026-12-16')
bpy.ops.wm.open_mainfile(filepath=ROOT+'/rize-one-small-task.blend')
head=bpy.data.objects['Maya head'];body=bpy.data.objects['Maya torso']
arms=[o for o in body.children if o.name.startswith('Shoulder')]
for frame in range(1,74,2):
 t=(frame-1)/24
 head.rotation_euler.x=.14+.055*math.sin(t*2.4);head.rotation_euler.z=.18*math.sin(t*2)
 head.keyframe_insert(data_path='rotation_euler',frame=frame)
 for upper in arms:
  elbow=next(o for o in upper.children if o.name.startswith('Elbow'))
  upper.rotation_euler.x=-.80+.07*math.sin(t*3)
  elbow.rotation_euler.x=-.95+.06*math.sin(t*3+.5)
  upper.keyframe_insert(data_path='rotation_euler',frame=frame);elbow.keyframe_insert(data_path='rotation_euler',frame=frame)
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/rize-one-small-task.blend')
for f in range(1,73):
 bpy.context.scene.frame_set(f);bpy.context.scene.render.filepath=ROOT+f'/frames/{f:04d}.png';bpy.ops.render.render(write_still=True)
print('RIZE_OPENING_POLISHED',flush=True)
