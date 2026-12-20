// Original motion graphics + owner-supplied app captures. No borrowed creator media.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {spawnSync} = require('node:child_process');
const {Resvg} = require(process.argv[2]);
const ffmpeg = process.argv[3];
const date = process.argv[4];
const aiAssetDir = process.argv[5];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw Error('Supply a Toronto publication date.');
const out = path.resolve(`marketing/product-story-reels-${date}`);
const scratch = path.resolve(`.pytest_cache/release-audit/product-story-${date}`);
if (fs.existsSync(path.join(out,'manifest.json')) && JSON.parse(fs.readFileSync(path.join(out,'manifest.json'))).status !== 'prepared_not_published') throw Error('Distributed assets are frozen.');
fs.mkdirSync(out,{recursive:true}); fs.mkdirSync(scratch,{recursive:true});
const fonts={font:{loadSystemFonts:false,fontFiles:['C:/Windows/Fonts/arial.ttf','C:/Windows/Fonts/arialbd.ttf']}};
const ink='#0C1712', green='#99F0BE', paper='#F3F4EE', muted='#526359';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const text=(x,y,size,s,c=ink,weight=700)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-weight="${weight}">${esc(s)}</text>`;
const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="720" height="1280"><g font-family="Arial,sans-serif">${body}</g></svg>`;
const captures=[3674,3675,3676,3677,3678].map(n=>{
 const file=`C:/Users/prans/Downloads/IMG_${n}.jpeg`,data=fs.readFileSync(file);
 return {fileName:`IMG_${n}.jpeg`,data,sha256:crypto.createHash('sha256').update(data).digest('hex')};
});
const crops=['0 330 1179 1710','0 180 1179 1580','0 350 1179 1510','0 345 1179 1550','0 1190 1179 1010'];
function screen(index){return `<rect x="86" y="290" width="548" height="770" rx="26" fill="${ink}"/><svg x="100" y="304" width="520" height="742" viewBox="${crops[index]}" preserveAspectRatio="xMidYMid meet"><image x="0" y="0" width="1179" height="${index<3?2379:2556}" href="data:image/jpeg;base64,${captures[index].data.toString('base64')}"/></svg>`;}
function person(happy){return svg(`<g transform="translate(0,-70)"><path d="M145 1080V925Q145 815 360 815Q575 815 575 925V1080" fill="${green}" stroke="${ink}" stroke-width="8"/><rect x="328" y="760" width="64" height="90" rx="25" fill="#D9A57E" stroke="${ink}" stroke-width="6"/><ellipse cx="360" cy="665" rx="132" ry="145" fill="#D9A57E" stroke="${ink}" stroke-width="8"/><path d="M230 640Q205 480 365 505Q520 490 490 645L445 575Q360 625 260 580Z" fill="${ink}"/><path d="${happy?'M283 636L320 629M398 629L435 636':'M280 622L321 637M399 637L440 622'}" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><circle cx="302" cy="665" r="9" fill="${ink}"/><circle cx="418" cy="665" r="9" fill="${ink}"/><path d="${happy?'M309 718Q360 773 411 718':'M313 740Q360 713 407 740'}" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><path d="M210 930L174 1045M510 930L546 1045" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><rect x="270" y="930" width="180" height="130" rx="16" fill="${paper}" stroke="${ink}" stroke-width="7"/>${text(306,1008,36,happy?'TRY':'LATER')}</g>`);}
for(const mood of ['happy','worried']) fs.writeFileSync(path.join(scratch,`${mood}.png`),new Resvg(person(mood==='happy'),fonts).render().asPng());
const stories=[
 {id:'saved-tips-to-first-try',pillar:'Relatable illustrated story',hook:['Saved every tip.','Still not started?'],sub:'Turn one saved idea into an attempt.',shots:[0,2],titles:[['Choose one','direction.'],['See the task.','Make a start.']],details:['A skill you actually want to practise.','Follow the mission, then save your work.'],question:'What is one skill you keep meaning to start?',tags:'#RizeApp #LearnByDoing #DailyGoals'},
 {id:'what-is-todays-mission',pillar:'Real product demonstration',hook:['What do I','do today?'],sub:'Here is what a Rize mission shows.',shots:[2,3],titles:[['One mission.','A clear next step.'],['See an example.','Then try it.']],details:['Your task, time and completion checklist.','Make a prediction before practising.'],question:'Which part of a new skill is hardest to start?',tags:'#RizeApp #SkillBuilding #ProductivityApp'},
 {id:'built-in-ontario',pillar:'Factual product-building story',hook:['Built in Ontario.','Made for practice.'],sub:'A goal needs a useful next step.',shots:[1,0],titles:[['Need a hand?','Replay the tour.'],['Your direction.','Your time.']],details:['Today, Learn and Progress explained.','Choose 5, 10 or 20 minutes.'],question:'What would make a practice app useful to you?',tags:'#RizeApp #OntarioCanada #BuildInPublic'},
 {id:'predict-before-practice',pillar:'Educational example',hook:['Watching is easy.','Try predicting.'],sub:'Pause. What would you try next?',shots:[3,4],titles:[['Notice one','tricky part.'],['Use a resource.','Return to practise.']],details:['The music example slows down a rhythm.','Guides, videos and projects are in Learn.'],question:'What did your most recent attempt teach you?',tags:'#RizeApp #LearnByDoing #SkillPractice'},
 {id:'one-small-mission-beta',pillar:'Factual beta invitation',hook:['A big goal?','Start smaller.'],sub:'One guided mission is a place to begin.',shots:[0,2],titles:[['Choose a goal.','Keep it small.'],['Practise. Save.','Check what stuck.']],details:['Set a time that fits today.','Four steps, summary, media and daily quiz.'],question:'What would you choose as your first goal?',tags:'#RizeApp #DailyPractice #iPhoneApps'},
];
const manifest={dateToronto:date,account:'rize.app0',status:'prepared_not_published',format:'720x1280, 24fps H.264/AAC, 18 seconds',source:aiAssetDir?'Owner-supplied app captures plus original built-in AI-generated character artwork, animated with camera movement. Not full generative-video motion.':'Owner-supplied December 15 app screenshots plus original vector story graphics; screenshots predate Build 42.',referenceReview:'All three reference recordings sampled across their full duration. Two cloud decodes failed; local FFmpeg frame overviews inspected. Audio not reviewed or reused.',originalAudio:'Locally synthesized instrumental from December 15; no commercial music or voice imitation.',captures:captures.map(({data,...r})=>r),posts:[]};
const covers=[];
function run(args){const r=spawnSync(ffmpeg,['-v','error','-y',...args],{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.error?.message);}
for(const [k,story] of stories.entries()){
 const folder=path.join(out,story.id);fs.mkdirSync(folder,{recursive:true});const segments=[];
 const aiPath=aiAssetDir?path.join(aiAssetDir,story.id+'.png'):null;
 const aiImage=aiPath?fs.readFileSync(aiPath):null;
 for(let scene=0;scene<4;scene++){
  const last=scene===3,first=scene===0,duration=first?3:last?5:5;
  const title=first?story.hook:last?['Try one mission.','See how it feels.']:story.titles[scene-1];
  const detail=first?story.sub:last?'Free iPhone beta · link in bio':story.details[scene-1];
  const content=first?'':last?`<circle cx="360" cy="600" r="145" fill="${green}"/>${text(277,630,74,'Rize')}${text(105,850,36,'Choose → Practise → Review')}${text(105,940,26,'TestFlight + Rize account required.',muted,500)}`:screen(story.shots[scene-1]);
  const aiBackground=first&&aiImage?`<image width="720" height="1280" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${aiImage.toString('base64')}"/><rect y="1068" width="720" height="212" fill="${paper}"/>`:'';
  const body=`<rect width="720" height="1280" fill="${paper}"/>${aiBackground}${text(48,102,28,'RIZE / '+String(k+1).padStart(2,'0'))}${title.map((line,i)=>text(48,194+i*64,54,line)).join('')}${content}${text(48,1110,27,detail,muted,500)}${!first&&!last?text(48,1154,20,'Actual beta screenshot · framed for this video',muted,400):''}${first?text(48,1154,20,aiImage?'AI-illustrated fictional scenario':'Original illustrated scenario',muted,400):''}${[0,1,2,3].map(i=>`<rect x="${48+i*156}" y="1190" width="138" height="5" fill="${i<=scene?ink:'#CBD6CD'}"/>`).join('')}`;
  const png=path.join(folder,`scene-${scene+1}.png`);fs.writeFileSync(png,new Resvg(svg(body),fonts).render().asPng());
  if(first){const cover=new Resvg(svg(body+(aiImage?'':person(k%2!==0).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,''))),fonts).render().asPng();fs.writeFileSync(path.join(folder,'cover.png'),cover);covers.push(cover);}
  const segment=path.join(scratch,`${story.id}-${scene}.mp4`);segments.push(segment);
  const args=['-loop','1','-framerate','24','-i',png];
  if(first&&!aiImage)args.push('-loop','1','-framerate','24','-i',path.join(scratch,k%2?'happy.png':'worried.png'),'-filter_complex',"[0:v][1:v]overlay=x='3*sin(t*1.8)':y='5*sin(t*2.2)':shortest=1,format=yuv420p");
  else args.push('-vf',"scale=736:1308,crop=720:1280:x='8+4*sin(t*.7)':y='14+6*sin(t*.6)',format=yuv420p");
  args.push('-t',String(duration),'-c:v','libx264','-threads','2','-preset','veryfast','-crf','20',segment);run(args);
 }
 const list=path.join(scratch,story.id+'.txt');fs.writeFileSync(list,segments.map(p=>`file '${p.replaceAll('\\','/')}'`).join('\n'));
 const silent=path.join(scratch,story.id+'-silent.mp4');run(['-f','concat','-safe','0','-i',list,'-c','copy',silent]);
 const video=path.join(folder,'reel.mp4');run(['-i',silent,'-stream_loop','-1','-i','marketing/instagram-clear-2026-12-15/original-instrumental.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-af','afade=t=in:d=0.3,afade=t=out:st=16.5:d=1.5,loudnorm=I=-20:TP=-2:LRA=7','-c:a','aac','-b:a','128k','-t','18','-movflags','+faststart',video]);
 const caption=`${story.hook.join(' ')} 👀\n\n${story.sub}\n\n1️⃣ ${story.details[0]}\n2️⃣ ${story.details[1]}\n3️⃣ Keep one observation for your next attempt.\n\nTry Rize’s FREE iPhone beta. 💚\n🎯 Choose a skill goal\n⚡ Follow a guided mission\n🧠 Check what you learnt\n\nTestFlight and a Rize account required.\nLink in bio: @rize.app0\nhttps://testflight.apple.com/join/gwYy6GNr\n\n${story.question} 👇\n\nOriginal illustrations and actual beta screenshots. Illustrations are scenarios, not user results. Screens shown predate Build 42.\n${story.tags}\n`;
 if(caption.length>2200)throw Error('Caption too long');fs.writeFileSync(path.join(folder,'caption.txt'),caption);
 fs.writeFileSync(path.join(folder,'captions.vtt'),`WEBVTT\n\n00:00:00.000 --> 00:00:03.000\n${story.hook.join(' ')} ${story.sub}\n\n00:00:03.000 --> 00:00:08.000\n${story.titles[0].join(' ')} ${story.details[0]}\n\n00:00:08.000 --> 00:00:13.000\n${story.titles[1].join(' ')} ${story.details[1]}\n\n00:00:13.000 --> 00:00:18.000\nTry one mission. Free iPhone beta. TestFlight and Rize account required.\n`);
 if(aiImage){const captionPath=path.join(folder,'caption.txt');fs.writeFileSync(captionPath,fs.readFileSync(captionPath,'utf8').replace('Original illustrations and actual beta screenshots.','Original AI-generated illustrations animated with camera motion, plus actual beta screenshots.'));}
 manifest.posts.push({id:story.id,pillar:story.pillar,status:'prepared_not_published',asset:path.relative(process.cwd(),video).replaceAll('\\','/'),sha256:crypto.createHash('sha256').update(fs.readFileSync(video)).digest('hex'),aiArtwork:aiPath?path.relative(process.cwd(),aiPath).replaceAll('\\','/'):null,captionFile:`marketing/product-story-reels-${date}/${story.id}/caption.txt`,scheduledAt:null,url:null});console.log('Prepared '+story.id);
}
fs.writeFileSync(path.join(out,'covers.png'),new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="320">${covers.map((p,i)=>`<image x="${i*180}" width="180" height="320" href="data:image/png;base64,${p.toString('base64')}"/>`).join('')}</svg>`).render().asPng());
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
