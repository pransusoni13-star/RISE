Rize — One small task
Original 18-second local 3D animation, 16 December 2026.

Deliverable: rize-one-small-task-3d.mp4
Editable scene: rize-one-small-task.blend
Social copy: caption.txt
Provenance and verification: manifest.json

Two original fictional characters, authored mesh geometry, jointed arm and head
animation, blinks, a real supplied Rize beta screenshot and original synthesised
instrumental music. No footage, character models, voices or music were copied
from the third-party screen recording. The recording inspired the story and cuts.
The screenshot predates Build 43 and is labelled accordingly in the film.

This uses a stylised studio/clay render, not the reference's cinematic generative
video model. All rendering and music synthesis run locally. No paid API, credit
purchase, subscription or external video-generation service was used.

Build with the official Blender 4.5.9 Windows portable distribution:
blender -b -t 6 --python marketing/render-local-3d-rize.py -- --studio
Then use the project's Python environment with imageio-ffmpeg:
backend/.venv/Scripts/python.exe marketing/finish-local-3d-rize.py

The initial EEVEE preview was too slow on this machine; the completed film uses
Blender's Workbench studio renderer. Captions are composited afterwards so scene
objects cannot hide them or cast their letters onto the set. System Arial Bold
is used for the local render; the font file is not included in this deliverable.

The output is a review video. Publication/scheduling requires a separate verified
platform receipt and must respect the existing per-day posting limit.
