/* Original vector lessons, not app screenshots, founder footage or user results.
 * node marketing/render-teaching-videos.cjs <absolute Resvg module> <absolute ffmpeg>
 * Rendering tools stay in ignored local scratch, outside production dependencies. */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { Resvg } = require(process.argv[2]);
const encoder = process.argv[3];
if (!path.isAbsolute(encoder || '')) throw Error('Absolute FFmpeg path required');
const root = path.resolve(path.dirname(process.argv[1]), '..');
const output = path.join(root, 'public/growth-assets');
const scratch = path.join(root, '.pytest_cache/release-audit/teaching-videos');
fs.mkdirSync(scratch, { recursive: true });
const green = '#9bf2bd', white = '#f4f7f4', muted = '#b6c1b9';
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function text(x, y, size, value, colour = white, weight = '400') {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${colour}">${escape(value)}</text>`;
}
function triangle(right = false) {
  return `<path d="${right ? 'M300 1000V620L800 1000Z' : 'M300 1000L550 610L800 1000Z'}" fill="#15291f" stroke="${green}" stroke-width="9" stroke-linejoin="round"/>${right ? `<path d="M300 940H360V1000" fill="none" stroke="${white}" stroke-width="6"/>${text(400, 930, 55, '90°', green, '700')}` : ''}`;
}
function mug(offset = 0, small = false) {
  const drawing = `<rect x="180" y="590" width="720" height="530" rx="12" fill="#d9e2da"/><path d="M${650 + offset} 620V1090" stroke="#345d49" stroke-width="36"/><ellipse cx="615" cy="850" rx="83" ry="91" fill="none" stroke="#fffdf5" stroke-width="32"/><rect x="340" y="710" width="225" height="290" rx="26" fill="#fffdf5"/><ellipse cx="452" cy="715" rx="112" ry="24" fill="#b7c6ba"/><path d="M220 1040H860" stroke="#a7b8aa" stroke-width="6"/>`;
  return small ? `<g transform="translate(45 340) scale(.49)">${drawing}</g><g transform="translate(510 340) scale(.49)">${drawing.replace('x="650"', 'x="820"').replace('M650 ', 'M820 ')}</g>` : drawing;
}
function code(lines) {
  return `<rect x="140" y="600" width="800" height="500" rx="18" fill="#142019" stroke="#345342" stroke-width="3"/>${text(190, 675, 29, 'TOY EXAMPLE', muted)}<g font-family="Consolas,monospace">${lines.map((line, i) => text(190, 790 + i * 95, 43, line, i === lines.length - 1 ? green : white)).join('')}</g>`;
}
const end = { title: ['Make one', 'useful attempt.'], detail: ['Free iPhone beta.', 'TestFlight + app account required.'], art: `${text(140, 800, 75, 'Rize', green, '700')}${text(140, 925, 44, 'Learn. Try. Review. Repeat.')}` };
const lessons = [
  { slug: 'study-condition', title: 'Keep the missing condition', hook: 'Quick check: does every triangle have a 90-degree angle?', scenes: [
    { title: ['Every triangle has', 'a 90° angle?'], detail: ['True or false?', 'Make a prediction.'], art: triangle() },
    { title: ['Choose before', 'the reveal.'], detail: ['A triangle has three straight sides.', 'Does that require a right angle?'], art: `${triangle()}${text(330, 1130, 40, 'TRUE', green, '700')}${text(650, 1130, 40, 'FALSE', green, '700')}` },
    { title: ['False. Keep', 'the condition.'], detail: ['A right triangle has a 90° angle.', 'Not every triangle is a right triangle.'], art: triangle(true) },
    { title: ['Close the source.', 'Explain it again.'], detail: ['Say the rule in your own words.', 'Check that you kept “right”.'], art: `${text(145, 810, 68, 'RIGHT', green, '700')}${text(145, 910, 58, 'TRIANGLE')}` }, end,
  ] },
  { slug: 'coding-predict', title: 'Predict before Run', hook: 'A toy total should multiply price by quantity. What should total(4, 3) return?', scenes: [
    { title: ['Before Run:', 'what is the result?'], detail: ['The function should multiply.', 'Predict total(4, 3).'], art: code(['price = 4', 'quantity = 3', 'expected = ?']) },
    { title: ['This version', 'returns 7.'], detail: ['It adds instead of multiplying.', 'Compare actual with expected.'], art: code(['return price + quantity', 'actual:   7', 'expected: 12']) },
    { title: ['Change the', 'operation.'], detail: ['Multiply, then rerun the case.', 'Check the result.'], art: code(['return price * quantity', 'total(4, 3)', 'actual: 12']) },
    { title: ['One pass is', 'not the finish.'], detail: ['Now test quantity 0.', 'Then test invalid inputs separately.'], art: code(['total(4, 0)', 'expected: 0', 'What about quantity -1?']) }, end,
  ] },
  { slug: 'photo-framing', title: 'One framing change', hook: 'Try two frames of an object you own. Change one position and compare the background.', scenes: [
    { title: ['Your subject:', 'the mug handle.'], detail: ['Look at the background.', 'What overlaps the handle?'], art: mug() },
    { title: ['Notice the line', 'behind it.'], detail: ['Choose one distraction to change.', 'Keep the other choices steady.'], art: mug() + '<circle cx="650" cy="850" r="115" fill="none" stroke="#0b100e" stroke-width="7" stroke-dasharray="12 12"/>' },
    { title: ['Move sideways.', 'Take frame B.'], detail: ['Work from a safe position.', 'Compare with your first frame.'], art: mug(170) },
    { title: ['Which frame fits', 'your intention?'], detail: ['Describe one visible difference.', 'Choose your next adjustment.'], art: mug(0, true) + text(210, 990, 32, 'FRAME A', green) + text(680, 990, 32, 'FRAME B', green) }, end,
  ] },
];
const manifest = [];
for (const lesson of lessons) {
  const stem = 'lesson-' + lesson.slug;
  for (let i = 0; i < lesson.scenes.length; i++) {
    const scene = lesson.scenes[i];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><rect width="1080" height="1920" fill="#0b100e"/><g font-family="Arial,sans-serif">${text(108, 200, 44, 'Rize', green, '700')}${text(108, 275, 27, `TRY THIS / ${i + 1} OF 5`, muted)}<path d="M108 310H972" stroke="#304638" stroke-width="3"/>${scene.title.map((line, j) => text(108, 430 + j * 96, 76, line, white, '700')).join('')}${scene.art}${scene.detail.map((line, j) => text(108, 1270 + j * 70, 42, line, j === 0 ? white : muted)).join('')}${text(108, 1500, 29, 'rise-daily-skill-missions.vercel.app', green)}${text(108, 1565, 42, '/start', green, '700')}${text(108, 1665, 25, 'Original teaching illustration · not app footage', muted)}<rect x="108" y="1715" width="${864 * (i + 1) / 5}" height="5" fill="${green}"/></g></svg>`;
    fs.writeFileSync(path.join(scratch, `${stem}-${i}.svg`), svg);
    const png = new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng();
    const frame = path.join(scratch, `${stem}-${i}.png`);
    fs.writeFileSync(frame, png);
    if (i === 0) { fs.writeFileSync(path.join(output, stem + '.png'), png); fs.writeFileSync(path.join(output, stem + '.svg'), svg); }
    const result = spawnSync(encoder, ['-y', '-loop', '1', '-i', frame, '-vf', "zoompan=z='1+0.012*on/95':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=96:s=1080x1920:fps=24,format=yuv420p,fade=t=in:st=0:d=0.12", '-frames:v', '96', '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '22', path.join(scratch, `${stem}-${i}.mp4`)], { stdio: 'pipe' });
    if (result.status !== 0) throw Error(result.stderr.toString().slice(-1800));
  }
  const concat = path.join(scratch, stem + '-concat.txt');
  fs.writeFileSync(concat, lesson.scenes.map((_, i) => `file '${path.join(scratch, `${stem}-${i}.mp4`).replaceAll('\\', '/')}'`).join('\n'));
  const combined = spawnSync(encoder, ['-y', '-f', 'concat', '-safe', '0', '-i', concat, '-c', 'copy', '-movflags', '+faststart', path.join(output, stem + '.mp4')], { stdio: 'pipe' });
  if (combined.status !== 0) throw Error(combined.stderr.toString().slice(-1800));
  const timestamp = seconds => `00:${String(seconds).padStart(2, '0')}.000`;
  const cues = lesson.scenes.map((scene, i) => `${timestamp(i * 4)} --> ${timestamp((i + 1) * 4)}\n${[...scene.title, ...scene.detail].join(' ')}`).join('\n\n');
  fs.writeFileSync(path.join(output, stem + '.vtt'), 'WEBVTT\n\n' + cues + '\n');
  const transcript = lesson.scenes.map((scene, i) => `${i * 4}-${(i + 1) * 4}s: ${[...scene.title, ...scene.detail].join(' ')}`).join('\n');
  fs.writeFileSync(path.join(output, stem + '.txt'), `${lesson.title}\n\nPOST CAPTION\n${lesson.hook}\n\nTry guided practice in Rize’s free public iPhone beta:\nhttps://testflight.apple.com/join/gwYy6GNr\nInstallation help: https://rise-daily-skill-missions.vercel.app/start\nTestFlight and an app account required.\nOriginal teaching illustration; not iPhone footage or a user result.\n\n#Rize #LearnByDoing #Practice\n\nTRANSCRIPT\n${transcript}\n\nPUBLISHING\nPrepared, not posted to social media. Share only where promotion is allowed.\nKeep any required own-brand or collaboration disclosure. No paid boost or\nborrowed music. Captions and transcript supplied; keep original credit.\n`);
  manifest.push({ stem, title: lesson.title, durationSeconds: 20, width: 1080, height: 1920, framesPerSecond: 24, audio: 'none', status: 'prepared_not_socially_published', files: ['mp4', 'png', 'svg', 'vtt', 'txt'].map(ext => `${stem}.${ext}`) });
  console.log(`Rendered ${stem}: 20 seconds, 1080x1920, captions and transcript.`);
}
fs.writeFileSync(path.join(output, 'teaching-videos-manifest.json'), JSON.stringify({ originalIllustrations: true, appFootage: false, userOutcomes: false, videos: manifest }, null, 2) + '\n');
