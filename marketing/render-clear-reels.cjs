// Original illustrated Reels with large text and a gently animated character.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {Resvg}=require(process.argv[2]);const ffmpeg=process.argv[3];
const date=process.argv[4]||new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Use an ISO date for the output folder.');
const out=path.resolve('marketing/instagram-clear-'+date);
const priorManifest=path.join(out,'manifest.json');
if(fs.existsSync(priorManifest)&&JSON.parse(fs.readFileSync(priorManifest)).status!=='prepared_not_published')throw Error('Published or scheduled assets are frozen. Create a new dated pack with a fresh lesson specification.');
const scratch=path.resolve('.pytest_cache/release-audit/clear-reels-'+date);
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(scratch,{recursive:true});
const fonts={font:{loadSystemFonts:false,fontFiles:['C:/Windows/Fonts/arial.ttf','C:/Windows/Fonts/arialbd.ttf']}};
const bg='#f5f5ef',ink='#101a15',green='#8ee8b5',muted='#496154';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const text=(x,y,size,s,colour=ink,weight=700)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${colour}">${esc(s)}</text>`;
const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280"><g font-family="Arial,sans-serif">${body}</g></svg>`;
const character=happy=>svg(`<path d="M145 980V900Q145 775 300 775Q455 775 455 900V980Z" fill="${green}" stroke="${ink}" stroke-width="7"/><rect x="270" y="720" width="60" height="90" rx="20" fill="#dba781"/><ellipse cx="300" cy="650" rx="100" ry="115" fill="#dba781" stroke="${ink}" stroke-width="7"/><path d="M200 635Q175 500 300 520Q430 500 400 635L362 580Q290 625 220 590Z" fill="${ink}"/><circle cx="266" cy="650" r="8" fill="${ink}"/><circle cx="335" cy="650" r="8" fill="${ink}"/><path d="${happy?'M268 695Q300 730 334 695':'M268 710Q300 682 334 710'}" stroke="${ink}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M205 840L180 940M395 840L420 940" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`);
for(const mood of ['happy','worried'])fs.writeFileSync(path.join(scratch,mood+'.png'),new Resvg(character(mood==='happy'),fonts).render().asPng());
const defaultLessons=[
 {id:'study-start',hook:'Saved another study tip. Still not sure where to start? 😭',steps:['Pick ONE idea.','Read one example.','Close your notes and explain it.'],question:'What subject are you working on today?',tags:'#RISEApp #StudySkills #LearnByDoing #StudentLife',scenes:[[['Saved tips.','Still stuck?'],'One idea is enough.'],[['Pick ONE','small idea.'],'Read one example.'],[['Close notes.','Explain it.'],'Then check what you missed.']]},
 {id:'predict-first',hook:'Watching a coding example feels easy. Predicting it yourself is the useful part. 👀',steps:['Predict: what is 2 + 3?','Check the answer: 5.','Change + to ×. Predict again.'],question:'Did you predict 6 for the last one?',tags:'#RISEApp #BeginnerCoding #LearnByDoing #SkillBuilding',scenes:[[['Predict first.','Then check.'],'2 + 3 = ?'],[['Check your','prediction.'],'2 + 3 = 5'],[['Change ONE','thing.'],'2 × 3 = ?']]},
 {id:'photo-background',hook:'Your subject looks good. But what is the background doing? 📷',steps:['Photograph one object.','Move a little to one side.','Compare what distracts from your subject.'],question:'Which background makes your subject clearer?',tags:'#RISEApp #PhotographyPractice #LearnByDoing #CreativeSkills',scenes:[[['See the mug.','Or the clutter?'],'Pick one object to photograph.'],[['Move a little.','Try again.'],'Give the subject some space.'],[['Compare both.','What changed?'],'Keep one useful observation.']]},
 {id:'small-goal',hook:'“I’ll get better at everything tomorrow.” Where do you actually start? 😭',steps:['Choose one skill.','Pick a task you can try in five minutes.','Make one attempt and review it.'],question:'What is one small task you could try today?',tags:'#RISEApp #DailyGoals #SkillBuilding #StudentProductivity',scenes:[[['Big goal?','Start small.'],'Choose just one skill.'],[['Five minutes.','One task.'],'Make the first step clear.'],[['Try it.','Review it.'],'Decide what to practise next.']]},
 {id:'notice-mistake',hook:'Ticking “done” is a start. What did your attempt teach you? 👀',steps:['Keep a note or photo of your attempt.','Name one thing to improve.','Try that change next time.'],question:'What would you change in your next attempt?',tags:'#RISEApp #SkillPractice #LearnByDoing #PersonalGrowth',scenes:[[['Practice done?','Look closer.'],'Keep a note of your attempt.'],[['Find ONE','thing to improve.'],'Be specific about the change.'],[['Try the change.','Compare again.'],'Progress starts with an attempt.']]}
];
const lessons=process.argv[5]?JSON.parse(fs.readFileSync(process.argv[5],'utf8')):defaultLessons;
if(!Array.isArray(lessons)||lessons.length!==5)throw Error('Provide exactly five distinct lesson objects.');
const ids=new Set();
for(const lesson of lessons){
 if(!/^[a-z0-9-]+$/.test(lesson.id)||ids.has(lesson.id)||typeof lesson.hook!=='string'||typeof lesson.question!=='string'||typeof lesson.tags!=='string'||!Array.isArray(lesson.steps)||lesson.steps.length!==3||!Array.isArray(lesson.scenes)||lesson.scenes.length!==3)throw Error('Invalid or duplicate lesson.');
 ids.add(lesson.id);
 for(const [title,detail] of lesson.scenes)if(!Array.isArray(title)||title.length!==2||title.some(l=>typeof l!=='string'||l.length>18)||typeof detail!=='string'||detail.length>40)throw Error('Shorten the scene text to keep it readable.');
}
function mug(clear){return `<rect x="${clear?510:340}" y="570" width="85" height="310" rx="8" fill="#a9b7aa"/><rect x="205" y="660" width="180" height="210" rx="24" fill="white" stroke="${ink}" stroke-width="7"/><path d="M385 700Q485 700 420 795H385" fill="none" stroke="${ink}" stroke-width="10"/><path d="M160 895H600" stroke="${ink}" stroke-width="6"/>`;}
const previews=[];
for(const lesson of lessons){
 const folder=path.join(out,lesson.id);fs.mkdirSync(folder,{recursive:true});
 const scenes=[...lesson.scenes,[['Try a mission.','Rize.'],'Free iPhone beta · link in bio']];
 const segmentPaths=[];
 for(let i=0;i<4;i++){
  const [title,detail]=scenes[i];const last=i===3;
  const illustration=lesson.id==='photo-background'&&!last?mug(i>0):'';
  const body=`<rect width="720" height="1280" fill="${bg}"/>${text(60,150,42,'Rize')}${title.map((l,j)=>text(60,290+j*86,70,l)).join('')}${text(60,last?1025:460,last?32:30,detail,muted,500)}${illustration}${last?text(60,1080,24,'TestFlight + app account required.',muted,500):''}${text(60,1150,19,'Original illustration · not app footage',muted,400)}${[0,1,2,3].map(j=>`<rect x="${60+j*135}" y="1180" width="115" height="5" fill="${j<=i?ink:'#cbd6cd'}"/>`).join('')}`;
  const base=path.join(scratch,`${lesson.id}-${i}.png`);fs.writeFileSync(base,new Resvg(svg(body),fonts).render().asPng());
  const personFile=path.join(scratch,i===0?'worried.png':'happy.png');
  // Still covers show the complete composition; the actual video animates the person layer.
  const coverBody=body+(illustration?'':character(i!==0).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,''));
  const cover=new Resvg(svg(coverBody),fonts).render().asPng();fs.writeFileSync(path.join(folder,`scene-${i+1}.png`),cover);
  if(i===0){fs.writeFileSync(path.join(folder,'cover.png'),cover);previews.push(cover);}
  const segment=path.join(scratch,`${lesson.id}-${i}.mp4`);segmentPaths.push(segment);
  const args=['-y','-v','error','-loop','1','-framerate','24','-i',base];
  if(!illustration)args.push('-loop','1','-framerate','24','-i',personFile,'-filter_complex',"[0:v][1:v]overlay=x=0:y='4*sin(t*2.5)':shortest=1,format=yuv420p");
  else args.push('-vf','format=yuv420p');
  args.push('-t','4','-c:v','libx264','-threads','2','-preset','veryfast','-crf','21',segment);
  const r=spawnSync(ffmpeg,args,{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.error?.message);
 }
 const list=path.join(scratch,lesson.id+'-concat.txt');fs.writeFileSync(list,segmentPaths.map(p=>`file '${p.replaceAll('\\','/')}'`).join('\n'));
 const r=spawnSync(ffmpeg,['-y','-v','error','-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',path.join(folder,'reel.mp4')],{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);
 const caption=lesson.hook+'\n\nTry this today:\n'+lesson.steps.map((s,i)=>['1️⃣','2️⃣','3️⃣'][i]+' '+s).join('\n')+'\n\nThat is the practice behind Rize. 💚\n🎯 Choose a goal\n⚡ Follow a guided mission\n🧠 Check what you learnt\n📈 Keep track of your attempts\n\nRize Beta is FREE to try on iPhone. 🚀\nTestFlight and a Rize account required.\nTry it through the link in bio: @rize.app0\nhttps://testflight.apple.com/join/gwYy6GNr\n\n'+lesson.question+' 👇\n\nOriginal cartoon illustration, not app footage or a learner result.\n\n'+lesson.tags+'\n';
 fs.writeFileSync(path.join(folder,'caption.txt'),caption);
 fs.writeFileSync(path.join(folder,'captions.vtt'),'WEBVTT\n\n'+scenes.map(([title,detail],i)=>`00:00:${String(i*4).padStart(2,'0')}.000 --> 00:00:${String((i+1)*4).padStart(2,'0')}.000\n${title.join(' ')} ${detail}`).join('\n\n')+'\n');
 console.log('Prepared '+lesson.id+'; not published.');
}
fs.writeFileSync(path.join(out,'covers.png'),new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="320">${previews.map((p,i)=>`<image x="${i*180}" width="180" height="320" href="data:image/png;base64,${p.toString('base64')}"/>`).join('')}</svg>`).render().asPng());
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({created:date,format:'720x1280 H.264, 24fps, 16 seconds, silent',account:'rize.app0',status:'prepared_not_published',lessons:lessons.map(({id,hook})=>({id,hook}))},null,2)+'\n');
