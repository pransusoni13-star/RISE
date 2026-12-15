/* Original vector slides. Local rendering only; no remote or paid dependencies. */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const specPath = path.resolve(process.argv[2] || '');
const { Resvg } = require(process.argv[3]);
const encoder = process.argv[4];
if (!path.isAbsolute(encoder || '')) throw Error('Provide the existing local FFmpeg path.');
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
if (!/^\d{4}-\d{2}-\d{2}$/.test(spec.date) || !/^[a-z0-9-]+$/.test(spec.id)) throw Error('Invalid date or content ID.');
if (!Array.isArray(spec.slides) || spec.slides.length < 3 || spec.slides.length > 7) throw Error('Use 3–7 slides.');
const folder = path.dirname(specPath);
const windowsFontFolder = path.join(process.env.WINDIR || 'C:/Windows', 'Fonts');
const arialFonts = ['arial.ttf', 'arialbd.ttf'].map(f => path.join(windowsFontFolder, f));
const renderOptions = arialFonts.every(f => fs.existsSync(f))
  ? {font: {loadSystemFonts: false, fontFiles: arialFonts}}
  : {font: {loadSystemFonts: true}};
const ink = '#080d0b', white = '#f5f6f2', green = '#94edbd', muted = '#b5c4ba';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const text = (x, y, size, value, colour = white, weight = 400) => `<text x="${x}" y="${y}" font-size="${size}" fill="${colour}" font-weight="${weight}">${esc(value)}</text>`;
function art(kind) {
  if (kind === 'code-predict' || kind === 'code-answer' || kind === 'code-try') {
    const multiply = kind === 'code-try';
    return `<rect x="84" y="485" width="912" height="370" rx="18" fill="#14231b" stroke="#486a55" stroke-width="2"/>${text(120, 545, 30, 'JAVASCRIPT', green, 700)}${text(120, 635, 49, multiply ? 'console.log(2 * 3);' : 'console.log(2 + 3);', white, 700)}<path d="M120 680H960" stroke="#486a55" stroke-width="2"/>${text(120, 745, 30, kind === 'code-answer' ? 'OUTPUT' : 'PREDICT THE OUTPUT', muted)}${text(120, 820, 60, kind === 'code-answer' ? '5' : '?', green, 700)}`;
  }
  if (kind === 'shapes' || kind === 'answer') return `<g fill="none" stroke-width="10"><rect x="140" y="510" width="240" height="240" stroke="${white}"/><path d="M580 510H820L940 717.846H700Z" stroke="${green}"/>${kind === 'answer' ? `<path d="M140 550H180V510M340 510V550H380M380 710H340V750M180 750V710H140" stroke="${green}" stroke-width="6"/>` : ''}</g>${text(140, 850, 48, kind === 'answer' ? 'A: SQUARE' : 'A', white, 700)}${text(580, 850, 48, kind === 'answer' ? 'B: NOT A SQUARE' : 'B', green, 700)}`;
  if (kind === 'question') return `${text(130, 660, 160, '?', green, 700)}${text(330, 565, 42, 'Four equal sides.')}${text(330, 640, 42, 'Enough information?')}${text(330, 740, 32, 'Decide before you swipe.', muted)}`;
  if (kind === 'practice') return ['Cover the answer.', 'Name both rules.', 'Check what you missed.'].map((s, i) => `<circle cx="125" cy="${548 + i * 135}" r="33" fill="none" stroke="${green}" stroke-width="3"/>${text(114, 560 + i * 135, 34, i + 1, green, 700)}${text(185, 566 + i * 135, 55, s)}`).join('');
  if (kind === 'cta') return ['Choose your goal.', 'Try one guided mission.', 'Check what you learnt.'].map((s, i) => `${text(92, 550 + i * 132, 34, String(i + 1).padStart(2, '0'), green, 700)}${text(175, 550 + i * 132, 53, s, white, 700)}<path d="M92 ${585 + i * 132}H960" stroke="#31463b" stroke-width="2"/>`).join('');
  throw Error('Unknown vector artwork kind.');
}
const frames = [];
for (const [index, slide] of spec.slides.entries()) {
  if (!slide.alt || !slide.title?.length || slide.title.length > 2 || slide.title.some(s => s.length > 26) || !Array.isArray(slide.detail) || slide.detail.length > 3 || slide.detail.some(s => s.length > 40)) throw Error(`Slide ${index + 1}: edit copy to fit the layout and provide alt text.`);
  for (const [format, height, transform] of [['instagram', 1350, 'translate(0 0)'], ['vertical', 1920, 'translate(20 260) scale(0.82)']]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${height}" viewBox="0 0 1080 ${height}"><rect width="1080" height="${height}" fill="${ink}"/><g font-family="Arial,sans-serif" transform="${transform}">${text(84, 110, 44, 'Rize', green, 700)}${text(770, 110, 32, slide.stage || 'PRACTISE', muted)}<path d="M84 155H996" stroke="#31463b" stroke-width="2"/>${slide.title.map((line, j) => text(84, 275 + 102 * j, 88, line, white, 700)).join('')}${art(slide.art)}${slide.detail.map((line, j) => text(84, 1010 + 64 * j, 44, line, j === 0 ? white : muted)).join('')}<path d="M84 1190H996" stroke="#31463b" stroke-width="2"/>${text(84, 1245, 28, 'Original lesson · not app footage', muted)}${text(930, 1245, 32, `${index + 1}/${spec.slides.length}`, green)}</g></svg>`;
    const stem = `${format}-${String(index + 1).padStart(2, '0')}`;
    fs.writeFileSync(path.join(folder, stem + '.svg'), svg);
    fs.writeFileSync(path.join(folder, stem + '.png'), new Resvg(svg, renderOptions).render().asPng());
    if (format === 'vertical') frames.push(path.join(folder, stem + '.png'));
  }
}
// Eight seconds per card leaves time to read and think. No flashing or borrowed music.
const seconds = 8;
const concat = path.join(folder, 'video-frames.txt');
fs.writeFileSync(concat, frames.map(f => `file '${f.replaceAll('\\', '/')}'\nduration ${seconds}`).join('\n') + `\nfile '${frames.at(-1).replaceAll('\\', '/')}'\n`);
const video = path.join(folder, 'tiktok-slides.mp4');
const result = spawnSync(encoder, ['-y', '-f', 'concat', '-safe', '0', '-i', concat, '-t', String(spec.slides.length * seconds), '-vf', 'fps=24,format=yuv420p', '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '22', '-movflags', '+faststart', video], { encoding: 'utf8' });
fs.unlinkSync(concat);
if (result.status !== 0) throw Error(result.error?.message || result.stderr?.slice(-1500) || 'Video rendering failed.');
const time = n => `00:${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}.000`;
fs.writeFileSync(path.join(folder, 'captions.vtt'), 'WEBVTT\n\n' + spec.slides.map((s, i) => `${time(i * seconds)} --> ${time((i + 1) * seconds)}\n${s.alt}`).join('\n\n') + '\n');
fs.writeFileSync(path.join(folder, 'caption.txt'), spec.caption + '\n');
fs.writeFileSync(path.join(folder, 'alt-text.txt'), spec.slides.map((s, i) => `${i + 1}. ${s.alt}`).join('\n\n') + '\n');
const previews = spec.slides.map((_, i) => `<image x="${i * 216}" y="0" width="216" height="270" href="data:image/png;base64,${fs.readFileSync(path.join(folder, `instagram-${String(i + 1).padStart(2, '0')}.png`)).toString('base64')}"/>`).join('');
fs.writeFileSync(path.join(folder, 'review-sheet.png'), new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${spec.slides.length * 216}" height="270">${previews}</svg>`).render().asPng());
// Review at an actual phone-like CSS width, not only a tiny contact sheet.
for (let i = 0; i < spec.slides.length; i++) {
  const png = fs.readFileSync(path.join(folder, `instagram-${String(i + 1).padStart(2, '0')}.png`));
  fs.writeFileSync(path.join(folder, `phone-preview-${i + 1}.png`), new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="390" height="488"><image width="390" height="487.5" href="data:image/png;base64,${png.toString('base64')}"/></svg>`).render().asPng());
}
console.log(`Prepared ${spec.slides.length} carousel slides, vertical images, MP4, captions and alt text. Not published.`);
