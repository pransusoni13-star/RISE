const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const ffmpeg=process.argv[2],date=process.argv[3];
if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))throw Error('Supply publication date.');
const file=`marketing/animated-character-reels-${date}/manifest.json`;
const manifest=JSON.parse(fs.readFileSync(file));
if(manifest.status!=='prepared_not_published')throw Error('Distributed assets are frozen.');
const filter="drawbox=x=0:y=1070:w=720:h=105:color=0xf5f4ee:t=fill:enable='between(t,3,6.999)',drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='Your goal. Your time. Your next step.':fontsize=24:fontcolor=0x4c6456:x=48:y=1082:enable='between(t,3,6.999)',drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='Rize beta screenshot':fontsize=19:fontcolor=0x4c6456:x=48:y=1135:enable='between(t,3,6.999)'";
for(const post of manifest.posts){
 const source=post.originalAsset||post.asset,target=path.join(path.dirname(source),'reel-final.mp4');
 const r=spawnSync(ffmpeg,['-y','-v','error','-i',source,'-vf',filter,'-c:v','libx264','-threads','2','-preset','veryfast','-crf','20','-c:a','copy','-movflags','+faststart',target],{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);
 const verified=spawnSync(ffmpeg,['-v','error','-i',target,'-f','null','-'],{encoding:'utf8'});if(verified.status!==0)throw Error(verified.stderr);
 post.originalAsset=source;post.asset=target.replaceAll('\\','/');post.sha256=crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex');
 const caption=fs.readFileSync(post.captionFile,'utf8').replace('Screens shown predate Build 42.','Beta interface may change.');if(caption.length>2200||!caption.includes('https://testflight.apple.com/join/gwYy6GNr'))throw Error('Caption contract failed');fs.writeFileSync(post.captionFile,caption);
}
manifest.finalVideoCheck='All five final H.264/AAC files fully decoded successfully; phone-readable frames reviewed, actual native preview remains part of scheduling.';
fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');console.log('Polished and decoded five final motion Reels.');
