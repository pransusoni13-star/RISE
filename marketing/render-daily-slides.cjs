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
const ink = '#080d0b', white = '#f5f6f2', green = '#94edbd', muted = '#b5c4ba';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const text = (x, y, size, value, colour = white, weight = 400) => `<text x="${x}" y="${y}" font-size="${size}" fill="${colour}" font-weight="${weight}">${esc(value)}</text>`;
function art(kind) {
  if (kind === 'shapes' || kind === 'answer') return `<g fill="none" stroke-width="9"><rect x="140" y="510" width="240" height="240" stroke="${white}"/><path d="M580 510H820L940 717.846H700Z" stroke="${green}"/>${kind === 'answer' ? `<path d="M140 548H178V510" stroke="${green}" stroke-width="6"/>` : ''}</g>${text(200, 835, 36, kind === 'answer' ? 'SQUARE' : 'A')}${text(650, 835, 36, kind === 'answer' ? 'RHOMBUS' : 'B', green)}`;
  if (kind === 'question') return `${text(130, 660, 160, '?', green, 700)}${text(330, 565, 42, 'Four equal sides.')}${text(330, 640, 42, 'Enough information?')}${text(330, 740, 32, 'Decide before you swipe.', muted)}`;
  if (kind === 'practice') return ['Write one rule.', 'Add its condition.', 'Try a counterexample.'].map((s, i) => `<circle cx="145" cy="${548 + i * 115}" r="31" fill="none" stroke="${green}" stroke-width="3"/>${text(135, 559 + i * 115, 30, i + 1, green, 700)}${text(210, 565 + i * 115, 46, s)}`).join('');
  if (kind === 'cta') return `${text(125, 590, 62, 'Learn.', green, 700)}${text(125, 690, 62, 'Try. Review. Repeat.', white, 700)}<path d="M130 805H915M870 765L915 805L870 845" fill="none" stroke="${green}" stroke-width="6"/>`;
  throw Error('Unknown vector artwork kind.');
}
const frames = [];
for (const [index, slide] of spec.slides.entries()) {
  if (!slide.alt || !slide.title?.length || slide.title.length > 2 || slide.title.some(s => s.length > 26) || !Array.isArray(slide.detail) || slide.detail.length > 3 || slide.detail.some(s => s.length > 40)) throw Error(`Slide ${index + 1}: edit copy to fit the layout and provide alt text.`);
  for (const [format, height, shift] of [['instagram', 1350, 0], ['vertical', 1920, 230]]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${height}" viewBox="0 0 1080 ${height}"><rect width="1080" height="${height}" fill="${ink}"/><g font-family="Arial,sans-serif" transform="translate(0 ${shift})">${text(84, 106, 36, 'Rize', green, 700)}${text(710, 106, 24, 'ONE USEFUL ATTEMPT', muted)}<path d="M84 155H996" stroke="#31463b" stroke-width="2"/>${slide.title.map((line, j) => text(84, 270 + 95 * j, 80, line, white, 700)).join('')}${art(slide.art)}${slide.detail.map((line, j) => text(84, 1005 + 58 * j, 38, line, j === 0 ? white : muted)).join('')}<path d="M84 1190H996" stroke="#31463b" stroke-width="2"/>${text(84, 1245, 21, 'Original teaching illustration · not an app screenshot', muted)}${text(930, 1245, 25, `${index + 1}/${spec.slides.length}`, green)}</g></svg>`;
    const stem = `${format}-${String(index + 1).padStart(2, '0')}`;
    fs.writeFileSync(path.join(folder, stem + '.svg'), svg);
    fs.writeFileSync(path.join(folder, stem + '.png'), new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng());
    if (format === 'vertical') frames.push(path.join(folder, stem + '.png'));
  }
}
// Static, readable five-second cards; no borrowed music or flashing effects.
const concat = path.join(folder, 'video-frames.txt');
fs.writeFileSync(concat, frames.map(f => `file '${f.replaceAll('\\', '/')}'\nduration 5`).join('\n') + `\nfile '${frames.at(-1).replaceAll('\\', '/')}'\n`);
const video = path.join(folder, 'tiktok-slides.mp4');
const result = spawnSync(encoder, ['-y', '-f', 'concat', '-safe', '0', '-i', concat, '-t', String(spec.slides.length * 5), '-vf', 'fps=24,format=yuv420p', '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '22', '-movflags', '+faststart', video], { encoding: 'utf8' });
if (result.status !== 0) throw Error(result.stderr.slice(-1500));
const time = n => `00:${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}.000`;
fs.writeFileSync(path.join(folder, 'captions.vtt'), 'WEBVTT\n\n' + spec.slides.map((s, i) => `${time(i * 5)} --> ${time((i + 1) * 5)}\n${[...s.title, ...s.detail].join(' ')}`).join('\n\n') + '\n');
fs.writeFileSync(path.join(folder, 'caption.txt'), spec.caption + '\n');
fs.writeFileSync(path.join(folder, 'alt-text.txt'), spec.slides.map((s, i) => `${i + 1}. ${s.alt}`).join('\n\n') + '\n');
const previews = spec.slides.map((_, i) => `<image x="${i * 216}" y="0" width="216" height="270" href="data:image/png;base64,${fs.readFileSync(path.join(folder, `instagram-${String(i + 1).padStart(2, '0')}.png`)).toString('base64')}"/>`).join('');
fs.writeFileSync(path.join(folder, 'review-sheet.png'), new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${spec.slides.length * 216}" height="270">${previews}</svg>`).render().asPng());
console.log(`Prepared ${spec.slides.length} carousel slides, vertical images, MP4, captions and alt text. Not published.`);
