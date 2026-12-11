/* Original text/vector media only: no fake iPhone captures or borrowed footage.
 * Usage: node marketing/render-media.cjs <absolute resvg module path> <ffmpeg exe>
 * The renderer and encoder are local tools, not app dependencies. */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { Resvg } = require(process.argv[2]);
const ffmpeg = process.argv[3];
if (!ffmpeg || !path.isAbsolute(ffmpeg)) throw Error('Pass an absolute encoder path');
const scriptDirectory = path.dirname(path.resolve(process.argv[1]));
const output = path.resolve(scriptDirectory, '../public/growth-assets');
const scratch = path.resolve(scriptDirectory, '../.pytest_cache/release-audit/growth-media-frames');
fs.mkdirSync(scratch, {recursive:true});
const fonts = ['C:/Windows/Fonts/arial.ttf','C:/Windows/Fonts/arialbd.ttf'].filter(fs.existsSync);
function png(svg) { return new Resvg(svg, {font:{fontFiles:fonts,loadSystemFonts:true}}).render().asPng(); }
for (const n of [1,3,7]) fs.writeFileSync(path.join(output, `practice-${n}.png`), png(fs.readFileSync(path.join(output, `practice-${n}.svg`), 'utf8')));
const scenes = [
  ['ONE IDEA.', 'Choose a small concept', 'from a source you trust.', '1 / 4 · PREPARE'],
  ['CLOSE THE NOTES.', 'Explain it in your own words.', 'Notice where you get stuck.', '2 / 4 · TRY'],
  ['CHECK ONE GAP.', 'Compare with your source.', 'Correct one detail. Try again.', '3 / 4 · REVIEW'],
  ['ONE NEXT STEP.', 'Try the free seven-day challenge.', 'No app or email signup required.', '4 / 4 · CONTINUE']
];
for (let i=0;i<scenes.length;i++) {
  const [title,line1,line2,step] = scenes[i];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><rect width="1080" height="1920" fill="#0b100e"/><text x="80" y="180" font-family="Arial" font-size="54" fill="#9bf2bd">Rize</text><path d="M80 240H1000" stroke="#9bf2bd" stroke-width="5"/><text x="80" y="560" font-family="Arial" font-size="26" fill="#9bf2bd">${step}</text><text x="80" y="730" font-family="Arial" font-weight="700" font-size="68" fill="#f5f7f5">${title}</text><text x="80" y="880" font-family="Arial" font-size="40" fill="#b3bdb6">${line1}</text><text x="80" y="950" font-family="Arial" font-size="40" fill="#b3bdb6">${line2}</text><text x="80" y="1450" font-family="Arial" font-size="29" fill="#f5f7f5">rise-daily-skill-missions.vercel.app</text><text x="80" y="1520" font-family="Arial" font-size="42" fill="#9bf2bd">/challenge</text><text x="80" y="1710" font-family="Arial" font-size="24" fill="#b3bdb6">Free web challenge explainer · not iPhone app footage</text></svg>`;
  fs.writeFileSync(path.join(output, `social-study-${i+1}.svg`), svg);
  fs.writeFileSync(path.join(output, `social-study-${i+1}.png`), png(svg));
  const result = spawnSync(ffmpeg, ['-y','-loop','1','-i',path.join(output, `social-study-${i+1}.png`),'-t','4','-vf','fps=24,format=yuv420p,fade=t=in:st=0:d=0.15','-c:v','libx264','-preset','fast','-crf','23',path.join(scratch,`scene-${i}.mp4`)], {stdio:'pipe'});
  if (result.status !== 0) throw Error(result.stderr.toString().slice(-1500));
}
const list = path.join(scratch, 'concat.txt');
fs.writeFileSync(list, scenes.map((_,i)=>`file '${path.join(scratch,`scene-${i}.mp4`).replaceAll('\\','/')}'`).join('\n'));
const result = spawnSync(ffmpeg, ['-y','-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',path.join(output,'study-challenge-explainer.mp4')],{stdio:'pipe'});
if (result.status !== 0) throw Error(result.stderr.toString().slice(-1500));
console.log('Rendered 7 PNG cards, original SVG sources and a 16-second silent challenge explainer.');
