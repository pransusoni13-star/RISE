/* Original 2D character animation. No stock characters, paid APIs or fake app footage. */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { Resvg } = require(process.argv[2]);
const ffmpeg = process.argv[3];
const selectedScenes = process.argv[4] ? new Set(process.argv[4].split(',').map(Number)) : null;
if (selectedScenes && [...selectedScenes].some(n => !Number.isInteger(n) || n < 1 || n > 5)) throw Error('Scene selection must use numbers 1–5.');
const out = path.resolve('marketing/cartoon-promo-2026-12-14');
const frames = path.resolve('.pytest_cache/release-audit/cartoon-promo-frames');
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(frames, { recursive: true });
const C = { bg: '#f5f5ef', ink: '#101a15', green: '#8ee8b5', muted: '#496154', skin: '#dba781' };
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const txt = (x,y,size,s,fill=C.ink,weight=600) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(s)}</text>`;
const ease = t => 1-Math.pow(1-Math.max(0,Math.min(1,t)),3);
const renderOptions = {font:{loadSystemFonts:false,fontFiles:['C:/Windows/Fonts/arial.ttf','C:/Windows/Fonts/arialbd.ttf']}};
const scenes = [
  {title:['Want to study.','Can’t get started?'], subtitle:'A big goal can leave you stuck.'},
  {title:['Start with','one small mission.'], subtitle:'Rize gives you a place to begin.'},
  {title:['Try it.','Save your attempt.'], subtitle:'Practise, then reflect on what you did.'},
  {title:['Check what','you learnt.'], subtitle:'Use a quiz to check your understanding.'},
  {title:['One useful','attempt today.'], subtitle:'Try Rize’s free iPhone TestFlight beta.'}
];
function person(x,y,t,worried=false,writing=false) {
  const bob=Math.sin(t*3)*3, hand=writing?Math.sin(t*10)*9:Math.sin(t*2)*4;
  return `<g transform="translate(${x} ${y+bob})"><ellipse cx="0" cy="170" rx="110" ry="16" fill="#dae3d9"/><path d="M-45 70L-50 150M45 70L52 150" stroke="${C.ink}" stroke-width="24" stroke-linecap="round"/><path d="M-70 154H-35M35 154H73" stroke="${C.ink}" stroke-width="20" stroke-linecap="round"/><path d="M-65 18Q-75-60 0-60Q75-60 65 18L55 90H-55Z" fill="${C.green}" stroke="${C.ink}" stroke-width="5"/><path d="M-56-24Q-85 10-62 48M56-24Q91 10 ${writing?110:73} ${35+hand}" fill="none" stroke="${C.ink}" stroke-width="24" stroke-linecap="round"/><path d="M-56-24Q-85 10-62 48M56-24Q91 10 ${writing?110:73} ${35+hand}" fill="none" stroke="${C.green}" stroke-width="16" stroke-linecap="round"/><circle cx="${writing?110:73}" cy="${35+hand}" r="12" fill="${C.skin}"/><rect x="-15" y="-92" width="30" height="40" rx="12" fill="${C.skin}"/><ellipse cy="-130" rx="50" ry="58" fill="${C.skin}" stroke="${C.ink}" stroke-width="5"/><path d="M-50-136Q-61-205 5-190Q63-194 51-137L30-163Q-6-141-37-163Z" fill="${C.ink}"/><circle cx="-18" cy="-129" r="4" fill="${C.ink}"/><circle cx="18" cy="-129" r="4" fill="${C.ink}"/><path d="${worried?'M-14-102Q0-113 14-102':'M-14-109Q0-94 14-109'}" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>${writing?`<path d="M110 ${28+hand}l22-35" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>`:''}</g>`;
}
function card(x,y,w,h) {return `<rect x="${x+6}" y="${y+8}" width="${w}" height="${h}" rx="20" fill="#dce5da"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="white" stroke="${C.ink}" stroke-width="3"/>`;}
function artwork(n,p,t) {
  const enter=(1-ease(p*2))*55;
  if(n===0) return `${person(330,740,t,true)}${[['Read more',70,470],['Learn it all',375,450],['Where first?',360,590]].map(([s,x,y],i)=>`<g transform="translate(0 ${Math.sin(t*2+i)*7})">${card(x,y,230,72)}${txt(x+18,y+46,27,s)}</g>`).join('')}`;
  if(n===1) return `${person(170,760,t)}<g transform="translate(${enter} 0)">${card(310,475,290,350)}${txt(333,525,24,'TODAY’S MISSION',C.muted)}${txt(333,590,32,'Explain one idea.')}<path d="M335 620H570" stroke="#dce5da" stroke-width="3"/>${['Read an example.','Try it yourself.','Check your answer.'].map((s,i)=>`${txt(335,674+i*50,25,s)}`).join('')}</g>`;
  if(n===2) return `${card(320,545,280,280)}${person(185,760,t,false,true)}${txt(340,595,25,'MY ATTEMPT',C.muted)}${[0,1,2].map((_,i)=>`<path d="M340 ${650+i*42}h${Math.max(0,Math.min(210,(p*3-i)*210))}" stroke="${i===2?C.green:C.ink}" stroke-width="8" stroke-linecap="round"/>`).join('')}`;
  if(n===3) return `${person(170,760,t)}${card(310,480,290,350)}${txt(335,530,26,'QUICK CHECK',C.muted)}${txt(335,575,25,'Which is a square?')}<rect x="345" y="620" width="75" height="75" fill="none" stroke="${C.ink}" stroke-width="5"/><path d="M460 620h65l30 66h-65Z" fill="none" stroke="${C.ink}" stroke-width="5"/>${p>.6?`<circle cx="383" cy="660" r="60" fill="${C.green}" fill-opacity=".45"/><path d="M356 662l17 17 38-42" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`:''}${txt(335,775,23,p>.6?'Sides + right angles.':'Choose an answer.')}`;
  return `${person(180,710,t)}<g transform="translate(${enter} 0)">${txt(325,555,42,'Rize')}${txt(325,615,28,'Choose a goal.')}${txt(325,665,28,'Try a mission.')}${txt(325,715,28,'Check and improve.')}<rect x="90" y="925" width="510" height="68" rx="34" fill="${C.ink}"/>${txt(135,970,29,'Free iPhone beta',C.green)}${txt(90,1040,24,'TestFlight + app account required.')}</g>`;
}
function frame(t) {
  const n=Math.min(4,Math.floor(t/4)),p=t/4-n,s=scenes[n];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280"><rect width="720" height="1280" fill="${C.bg}"/><g font-family="Arial,sans-serif">${txt(62,136,40,'Rize')}${txt(62,183,20,'ONE USEFUL ATTEMPT',C.muted)}${s.title.map((l,i)=>txt(62,290+i*59,48,l)).join('')}${artwork(n,p,t)}${n<4?txt(62,1040,19,'Original animation · illustrated concept',C.muted):''}${txt(62,1110,25,s.subtitle,C.ink,400)}${[0,1,2,3,4].map(i=>`<rect x="${62+i*104}" y="1165" width="90" height="5" rx="2" fill="${i<=n?C.ink:'#c9d4c8'}"/>`).join('')}</g></svg>`;
}
const fps=24,seconds=20;
for(let i=0;i<fps*seconds;i++) {
  if(selectedScenes && !selectedScenes.has(Math.floor(i/96)+1)) continue;
  const svg=frame(i/fps); const png=new Resvg(svg,renderOptions).render().asPng();
  fs.writeFileSync(path.join(frames,`${String(i).padStart(4,'0')}.png`),png);
  if(i%96===48){const n=Math.floor(i/96)+1;fs.writeFileSync(path.join(out,`scene-${n}.png`),png);fs.writeFileSync(path.join(out,`scene-${n}.svg`),svg);}
  if(i%96===0) console.log(`Rendering scene ${i/96+1}/5`);
}
const result=spawnSync(ffmpeg,['-y','-v','error','-framerate',String(fps),'-i',path.join(frames,'%04d.png'),'-c:v','libx264','-threads','2','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'rize-cartoon-promo.mp4')],{encoding:'utf8'});
if(result.status!==0) throw Error(result.error?.message||result.stderr);
const stamp=n=>`00:00:${String(n).padStart(2,'0')}.000`;
fs.writeFileSync(path.join(out,'captions.vtt'),'WEBVTT\n\n'+scenes.map((s,i)=>`${stamp(i*4)} --> ${stamp((i+1)*4)}\n${s.title.join(' ')} ${s.subtitle}`).join('\n\n')+'\n');
const previews=scenes.map((_,i)=>`<image x="${i*180}" width="180" height="320" href="data:image/png;base64,${fs.readFileSync(path.join(out,`scene-${i+1}.png`)).toString('base64')}"/>`).join('');
fs.writeFileSync(path.join(out,'storyboard.png'),new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="320">${previews}</svg>`).render().asPng());
console.log('Rendered original 20-second cartoon promo. Silent, captioned, not published.');
