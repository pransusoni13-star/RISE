"""Run two published local Piper voices for original fictional character dialogue."""
import os,json,wave
from pathlib import Path
from piper_tts import PiperVoice,SynthesisConfig
specpath=os.environ.get('RIZE_FILM_SPEC','marketing/local-3d-rize-talking-2026-12-17/film-spec.json')
spec=json.loads(Path(specpath).read_text(encoding='utf-8-sig'));root=Path(spec['outputFolder'])
voices=Path('C:/Users/prans/.codex/tools/rize-neural-voices')
models={'Maya':'en_US-ljspeech-high','Theo':'en_US-joe-medium'}
loaded={speaker:PiperVoice.load(str(voices/(model+'.onnx'))) for speaker,model in models.items()}
cues=json.loads((root/'dialogue.json').read_text(encoding='utf-8-sig'))
for i,cue in enumerate(cues):
 speaker=cue['speaker'];text=cue['text'].replace('Rize','Rise')
 config=SynthesisConfig(length_scale=.92,noise_scale=.55,noise_w_scale=.55,sentence_silence=.10)
 with wave.open(str(root/f'voice-{i}.wav'),'wb') as out:loaded[speaker].synthesize_wav(text,out,syn_config=config)
 cue['voice']='Piper '+models[speaker]+' (local synthetic stock model)'
(root/'dialogue.json').write_text(json.dumps(cues,indent=2)+'\n',encoding='utf-8')
print('Six local neural dialogue clips generated, no cloud API or charge.')
