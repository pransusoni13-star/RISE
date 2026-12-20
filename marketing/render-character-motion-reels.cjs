// Continuous original 2D character/action animation. No paid animation service.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {Resvg}=require(process.argv[2]);
const ffmpeg=process.argv[3],date=process.argv[4];
if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))throw Error('Supply publication date.');
const root=path.resolve(`marketing/animated-character-reels-${date}`);
fs.mkdirSync(root,{recursive:true});
const previous=path.join(root,'manifest.json');
if(fs.existsSync(previous)&&JSON.parse(fs.readFileSync(previous)).status!=='prepared_not_published')throw Error('Distributed media is frozen.');
const fonts={font:{loadSystemFonts:false,fontFiles:['C:/Windows/Fonts/arial.ttf','C:/Windows/Fonts/arialbd.ttf']}};
const ink='#102019',green='#9BF0C1',paper='#F5F4EE',muted='#4C6456';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const txt=(x,y,n,s,c=ink)=>`<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${n}" font-weight="700" fill="${c}">${esc(s)}</text>`;
const ease=x=>{x=Math.max(0,Math.min(1,x));return 1-Math.pow(1-x,3);};
const captionManifest=`marketing/product-story-reels-${date}/manifest.json`;
const data=fs.existsSync(captionManifest)?JSON.parse(fs.readFileSync(captionManifest)):{posts:[]};
const configs=process.argv[5]?JSON.parse(fs.readFileSync(process.argv[5],'utf8')):[
 {id:'saved-tips-to-first-try',kind:'study',hook:['Saved every tip.','Still not started?'],action:['Close the notes.','Try one idea.'],detail:'An attempt gives you something to check.',screen:3674},
 {id:'what-is-todays-mission',kind:'code',hook:['What do I','do today?'],action:['Predict first.','Then check.'],detail:'Example: 2 + 3. What changes with ×?',screen:3676},
 {id:'built-in-ontario',kind:'plan',hook:['Built in Ontario.','Made for practice.'],action:['Keep it small.','Try one task.'],detail:'An original illustrated scenario.',screen:3675},
 {id:'predict-before-practice',kind:'rhythm',hook:['Watching is easy.','Try a rhythm.'],action:['Slow it down.','Notice one beat.'],detail:'Try four steady taps at your own pace.',screen:3677},
 {id:'one-small-mission-beta',kind:'photo',hook:['A big goal?','Start smaller.'],action:['Change one thing.','Compare both.'],detail:'Same mug. Two different viewpoints.',screen:3678},
];
if(!Array.isArray(configs)||configs.length!==5||new Set(configs.map(c=>c.id)).size!==5)throw Error('Provide five distinct motion stories.');
for(const c of configs){if(!/^[a-z0-9-]+$/.test(c.id)||!['study','code','plan','rhythm','photo'].includes(c.kind)||![3674,3675,3676,3677,3678].includes(c.screen)||![c.hook,c.action].every(a=>Array.isArray(a)&&a.length===2&&a.every(s=>typeof s==='string'&&s.length<=24))||typeof c.detail!=='string'||c.detail.length>55||(!c.caption&&!data.posts.some(p=>p.id===c.id)))throw Error('Invalid story or missing caption.');}
const captures=Object.fromEntries(configs.map(c=>[c.screen,fs.readFileSync(`C:/Users/prans/Downloads/IMG_${c.screen}.jpeg`).toString('base64')]));
function character(x,y,t,mood,working,kind){
 const blink=(t%3.8)>3.66,walk=t>3&&t<5?Math.sin(t*11)*16:0;
 const tap=working?Math.sin(t*(kind==='rhythm'?Math.PI*2:5))*22:Math.sin(t*2)*5;
 const armX=working?100:65,armY=working?40+tap:90;
 return `<g transform="translate(${x},${y+Math.sin(t*2)*3})"><path d="M-30 140L${-38+walk} 245M30 140L${38-walk} 245" stroke="${ink}" stroke-width="28" stroke-linecap="round"/><path d="M-75 160V40Q-75-5 0-5Q75-5 75 40V160Z" fill="${green}" stroke="${ink}" stroke-width="5"/><path d="M-58 35Q-95 85 -65 112M58 35Q95 60 ${armX} ${armY}" fill="none" stroke="${ink}" stroke-width="20" stroke-linecap="round"/><circle cx="${armX}" cy="${armY}" r="13" fill="#D8A47E"/><rect x="-16" y="-28" width="32" height="38" rx="12" fill="#D8A47E"/><g transform="rotate(${working?Math.sin(t*1.5)*3:Math.sin(t)*4},0,-85)"><ellipse cy="-87" rx="61" ry="73" fill="#D8A47E" stroke="${ink}" stroke-width="5"/><path d="M-60-97Q-75-180 0-166Q75-177 60-98L35-135Q0-105-45-128Z" fill="${ink}"/>${blink?'<path d="M-33-87h18M15-87h18" stroke="'+ink+'" stroke-width="5"/>':'<circle cx="-24" cy="-87" r="5" fill="'+ink+'"/><circle cx="24" cy="-87" r="5" fill="'+ink+'"/>'}<path d="${mood?'M-21-52Q0-30 21-52':'M-21-42Q0-56 21-42'}" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/></g></g>`;
}
function notebook(t){const progress=ease((t-8)/3);return `<g transform="translate(330,775)"><path d="M-120 0Q-60-18 0 0Q60-18 120 0V150Q60 135 0 150Q-60 135-120 150Z" fill="white" stroke="${ink}" stroke-width="5"/><path d="M0 0V150" stroke="${ink}" stroke-width="3"/>${[0,1,2].map(i=>`<path d="M22 ${35+i*30}h${Math.max(0,Math.min(72,(progress*3-i)*72))}" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`).join('')}<g transform="translate(${20+progress*74},${35+(Math.floor(progress*2.99))*30}) rotate(-25)"><path d="M0 0L28-85" stroke="${green}" stroke-width="12"/><path d="M0 0L5-16" stroke="${ink}" stroke-width="5"/></g></g>`;}
function practice(c,t){
 if(c.kind==='study'||c.kind==='plan')return notebook(t);
 if(c.kind==='code'){const checked=t>10;return `<rect x="300" y="715" width="320" height="215" rx="16" fill="${ink}"/>${txt(332,805,42,checked?'2 + 3 = 5':'2 + 3 = ?',green)}${txt(330,880,30,t>12?'2 × 3 = ?':'Predict, then check',paper)}<path d="M280 945H640" stroke="${ink}" stroke-width="12" stroke-linecap="round"/>`;}
 if(c.kind==='rhythm')return `<g>${[0,1,2,3].map((n)=>{const beat=Math.floor(t-7)%4===n;return `<circle cx="${160+n*135}" cy="825" r="${beat?44:34}" fill="${beat?green:'#DCE2D9'}" stroke="${ink}" stroke-width="4"/>${txt(150+n*135,837,30,String(n+1))}`;}).join('')}</g>`;
 const move=ease((t-8)/3)*65;
 return `<rect x="415" y="680" width="90" height="240" rx="10" fill="#B1BEB0"/><rect x="300" y="765" width="115" height="130" rx="16" fill="white" stroke="${ink}" stroke-width="5"/><path d="M415 790Q490 790 450 850H415" fill="none" stroke="${ink}" stroke-width="7"/><g transform="translate(${170+move},660)"><rect width="80" height="140" rx="14" fill="${ink}"/><circle cx="20" cy="20" r="8" fill="${green}"/><circle cx="43" cy="20" r="8" fill="${green}"/></g>${txt(220,985,25,'Original practice illustration')}`;
}
function frame(c,t){
 let body=`<rect width="720" height="1280" fill="${paper}"/>${txt(48,110,28,'RIZE / PRACTISE A LITTLE')}`;
 const stage=t<3?0:t<7?1:t<13?2:t<15?3:4;
 const lines=stage===0?c.hook:stage===1?['Choose one goal.','Set your time.']:stage===2?c.action:stage===3?['What changed?','Keep one note.']:['Try one mission.','Rize.'];
 body+=lines.map((s,i)=>txt(48,205+i*67,52,s)).join('');
 if(stage===0){body+=character(360,705,t,false,false,c.kind);for(let i=0;i<3;i++){const y=420+i*70+Math.sin(t*2+i)*9;body+=`<g transform="translate(${75+i*190},${y}) rotate(${Math.sin(t+i)*5})"><rect width="155" height="55" rx="10" fill="white" stroke="${ink}" stroke-width="3"/>${txt(18,36,21,['SAVE','LATER','ONE DAY'][i])}</g>`;}}
 else if(stage===1){const x=140+ease((t-3)/2)*70;body+=character(x,725,t,true,true,c.kind);const crop=c.screen===3678?'0 1190 1179 1010':c.screen===3677?'0 345 1179 1550':c.screen===3676?'0 350 1179 1510':'0 200 1179 1750';body+=`<rect x="330" y="365" width="336" height="630" rx="22" fill="${ink}"/><svg x="341" y="377" width="314" height="606" viewBox="${crop}" preserveAspectRatio="xMidYMid meet"><image width="1179" height="${c.screen<3677?2379:2556}" href="data:image/jpeg;base64,${captures[c.screen]}"/></svg>`;}
 else if(stage===2){body+=character(c.kind==='rhythm'?100:165,665,t,true,true,c.kind);body+=practice(c,t);}
 else if(stage===3){body+=character(180,710,t,true,true,c.kind)+notebook(t);}
 else{body+=`<circle cx="360" cy="645" r="${120+Math.sin(t*2)*3}" fill="${green}"/>${txt(267,671,74,'Rize')}${txt(110,900,32,'Free iPhone beta · link in bio')}${txt(100,955,24,'TestFlight + Rize account required',muted)}`;}
 const detail=stage===0?'Less waiting. One useful attempt.':stage===1?'Actual beta screenshot · not a fabricated interface':stage===2?c.detail:stage===3?'A short summary can guide your next try.':'Original animation · no promised outcome';
 body+=txt(48,1105,24,detail,muted)+txt(48,1150,19,stage===1?'Screens captured before Build 42.':'Fictional character and practice scenario.',muted);
 body+=`<rect x="48" y="1190" width="624" height="5" fill="#D2DCD3"/><rect x="48" y="1190" width="${624*t/18}" height="5" fill="${ink}"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280">${body}</svg>`;
}
async function main(){
 const manifest={dateToronto:date,status:'prepared_not_published',format:'720x1280 H.264/AAC, 24fps, 18 seconds',method:'Continuous original 2D character animation: walking, jointed arms, writing strokes, blinking, tapping and object movement. Actual screenshots appear as framed references. This is AI-assisted code animation, not a 3D generative-video service.',posts:[]};const previews=[];
 for(const c of configs){
  const folder=path.join(root,c.id);fs.mkdirSync(folder,{recursive:true});const silent=path.join(folder,'silent.mp4');
  const encoder=spawn(ffmpeg,['-y','-v','error','-f','image2pipe','-vcodec','png','-framerate','24','-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','21','-pix_fmt','yuv420p',silent],{stdio:['pipe','ignore','pipe']});let error='';encoder.stderr.on('data',d=>error+=d);const completed=once(encoder,'close');
  for(let i=0;i<432;i++){const png=new Resvg(frame(c,i/24),fonts).render().asPng();if([24,108,228,336,396].includes(i))fs.writeFileSync(path.join(folder,`preview-${i}.png`),png);if(i===24){fs.writeFileSync(path.join(folder,'cover.png'),png);previews.push(png);}if(!encoder.stdin.write(png))await once(encoder.stdin,'drain');}
  encoder.stdin.end();const [status]=await completed;if(status!==0)throw Error(error);
  const output=path.join(folder,'reel.mp4');const audio=spawn(ffmpeg,['-y','-v','error','-i',silent,'-stream_loop','-1','-i','marketing/instagram-clear-2026-12-15/original-instrumental.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-af','afade=t=in:d=0.3,afade=t=out:st=16.5:d=1.5,loudnorm=I=-20:TP=-2:LRA=7','-c:a','aac','-b:a','128k','-t','18','-movflags','+faststart',output],{stdio:['ignore','ignore','pipe']});let err='';audio.stderr.on('data',d=>err+=d);const [code]=await once(audio,'close');if(code!==0)throw Error(err);fs.unlinkSync(silent);
  const prior=data.posts.find(p=>p.id===c.id);let caption=(c.caption||fs.readFileSync(prior.captionFile,'utf8')).replace('Original AI-generated illustrations animated with camera motion, plus actual beta screenshots.','Original animated cartoon and actual beta screenshots.');
  if(c.kind==='rhythm')caption=caption.replace('Watching is easy. Try predicting.','Watching is easy. Try a rhythm.').replace('Pause. What would you try next?','Try four steady taps at your own pace.');
  fs.writeFileSync(path.join(folder,'caption.txt'),caption);manifest.posts.push({id:c.id,pillar:c.pillar||prior?.pillar||'Original animated teaching story',status:'prepared_not_published',asset:path.relative(process.cwd(),output).replaceAll('\\','/'),sha256:crypto.createHash('sha256').update(fs.readFileSync(output)).digest('hex'),captionFile:path.relative(process.cwd(),path.join(folder,'caption.txt')).replaceAll('\\','/'),scheduledAt:null,url:null});console.log('Animated '+c.id);
 }
 fs.writeFileSync(path.join(root,'covers.png'),new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="320">${previews.map((p,i)=>`<image x="${i*180}" width="180" height="320" href="data:image/png;base64,${p.toString('base64')}"/>`).join('')}</svg>`).render().asPng());fs.writeFileSync(previous,JSON.stringify(manifest,null,2)+'\n');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
