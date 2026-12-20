// An original instrumental bed synthesized locally; no samples or commercial recordings.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {Buffer}=require('node:buffer');
const date=process.argv[3]||new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Use an ISO pack date.');
const root=path.resolve('marketing/instagram-clear-'+date),ffmpeg=process.argv[2];
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
if(manifest.status!=='prepared_not_published')throw Error('Published and scheduled assets are frozen; do not overwrite their audio.');
const rate=48000,seconds=16,samples=rate*seconds,pcm=Buffer.alloc(samples*2);
const melody=[329.6276,391.9954,440,391.9954,293.6648,329.6276,261.6256,293.6648];
for(let i=0;i<samples;i++){
 const t=i/rate,step=t%.5,note=melody[Math.floor(t/.5)%melody.length];
 const envelope=Math.min(1,step/.015)*Math.exp(-step*8);
 const lead=.13*envelope*(Math.sin(2*Math.PI*note*t)+.18*Math.sin(4*Math.PI*note*t));
 const bass=.045*Math.sin(2*Math.PI*[130.8128,110,87.3071,97.9989][Math.floor(t/4)]*t);
 const kick=.08*Math.exp(-45*(t%.5))*Math.sin(2*Math.PI*55*t);
 const fade=Math.min(1,t/.3,(seconds-t)/.6);pcm.writeInt16LE(Math.round((lead+bass+kick)*fade*32767),i*2);
}
const header=Buffer.alloc(44);header.write('RIFF');header.writeUInt32LE(36+pcm.length,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*2,28);header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);
const audio=path.join(root,'original-instrumental.wav');fs.writeFileSync(audio,Buffer.concat([header,pcm]));
for(const {id} of manifest.lessons){
 const folder=path.join(root,id),video=path.join(folder,'reel.mp4'),final=path.join(folder,'reel-with-music.mp4');
 const r=spawnSync(ffmpeg,['-y','-v','error','-i',video,'-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','128k','-af','loudnorm=I=-20:TP=-2:LRA=7','-shortest','-movflags','+faststart',final],{encoding:'utf8'});
 if(r.status!==0)throw Error(r.stderr||r.error?.message);
 const capFile=path.join(folder,'caption.txt');let caption=fs.readFileSync(capFile,'utf8');if(!caption.includes('https://testflight.apple.com/join/gwYy6GNr'))caption=caption.replace('Try it through the link in bio: @rize.app0','Try it through the link in bio: @rize.app0\nhttps://testflight.apple.com/join/gwYy6GNr');fs.writeFileSync(capFile,caption);
}
manifest.format='720x1280 H.264/AAC, 24fps, 16 seconds, original instrumental';manifest.audio='Original synthesized instrumental, not a popular commercial song or Instagram-library selection.';fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log('Prepared five music versions with direct TestFlight links. Not published.');
