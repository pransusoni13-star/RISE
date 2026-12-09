/* Captioned original motion cards. Does not fabricate founder or app footage. */
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {Resvg} = require(process.argv[2]);
const encoder = process.argv[3];
if (!path.isAbsolute(encoder || '')) throw Error('Absolute FFmpeg path required');
const root = path.resolve(path.dirname(process.argv[1]), '..');
const output = path.join(root,'public/growth-assets');
const scratch = path.join(root,'.pytest_cache/release-audit/challenge-series');
fs.mkdirSync(scratch,{recursive:true});
const days = [
 ['Find your starting point','Choose one small idea from material you trust. Close it and explain it in three sentences. Reopen it and mark one gap.'],
 ['Correct one gap','Read the part you missed. Cover it and explain it again. Compare the two explanations; keep one correction.'],
 ['Ask a useful question','Write one question that needs an explanation. Answer it without looking, then check your source.'],
 ['Change the example','Apply the idea to a different example. Explain what stays the same and what changes. Check your source.'],
 ['Explain the mistake','Make up a plausible wrong answer. Explain why it is wrong. Then write a corrected answer.'],
 ['Return without rereading','Before opening your notes, try the first question again. Compare with your earlier answer and correct one gap.'],
 ['Choose what comes next','Compare your first and latest attempts. Name one thing that became clearer, one uncertainty and the next small task.']
];
function wrap(s,n) { const out=[]; let line=''; for(const word of s.split(' ')){if((line+' '+word).trim().length>n){out.push(line);line=word;}else line=(line+' '+word).trim();}if(line)out.push(line);return out; }
const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
for(let i=0;i<days.length;i++){
 const [title,task]=days[i];
 let y=310;
 const titleText=wrap(title,25).map(s=>{const node=`<text x="70" y="${y}" font-size="48" font-weight="700" fill="#f5f7f5">${escape(s)}</text>`;y+=60;return node;}).join('');
 y+=70;
 const taskText=wrap(task,32).map(s=>{const node=`<text x="70" y="${y}" font-size="35" fill="#f5f7f5">${escape(s)}</text>`;y+=48;return node;}).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280"><rect width="720" height="1280" fill="#0b100e"/><g font-family="Arial,sans-serif"><text x="70" y="100" font-size="38" fill="#9bf2bd">Rize / day ${i+1}</text><path d="M70 150H650" stroke="#9bf2bd" stroke-width="4"/>${titleText}${taskText}<text x="70" y="1080" font-size="28" fill="#9bf2bd">Free seven-day study challenge</text><text x="70" y="1135" font-size="19" fill="#f5f7f5">rise-daily-skill-missions.vercel.app/challenge</text><text x="70" y="1200" font-size="19" fill="#b3bdb6">Practice graphic · no iPhone or founder footage</text></g></svg>`;
 const stem=`challenge-day-${i+1}`;
 fs.writeFileSync(path.join(output,stem+'.svg'),svg);
 fs.writeFileSync(path.join(output,stem+'.png'),new Resvg(svg,{font:{loadSystemFonts:true}}).render().asPng());
 const result=spawnSync(encoder,['-y','-loop','1','-i',path.join(output,stem+'.png'),'-t','12','-vf','fps=12,format=yuv420p,fade=t=in:st=0:d=0.2','-c:v','libx264','-preset','ultrafast','-crf','25','-movflags','+faststart',path.join(output,stem+'.mp4')],{stdio:'pipe'});
 if(result.status!==0)throw Error(result.stderr.toString().slice(-1500));
 fs.writeFileSync(path.join(output,stem+'.vtt'),`WEBVTT\n\n00:00.000 --> 00:12.000\nDay ${i+1}: ${title}. ${task}\n`);
 console.log(`Rendered day ${i+1}: PNG, SVG, silent MP4, VTT.`);
}
