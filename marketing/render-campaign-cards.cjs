/* Render the 52 original campaign SVGs locally; no app or remote dependencies. */
const fs = require('node:fs');
const path = require('node:path');
const { Resvg } = require(process.argv[2]);
const folder = path.resolve(path.dirname(process.argv[1]), 'campaign-pack');
const fonts = ['C:/Windows/Fonts/arial.ttf','C:/Windows/Fonts/arialbd.ttf'].filter(fs.existsSync);
let count = 0;
for (const name of fs.readdirSync(folder).filter(n => /^card-\d\d\.svg$/.test(n))) {
  const svg = fs.readFileSync(path.join(folder, name), 'utf8');
  for (const [suffix, height] of [['square',1080],['portrait',1920],['landscape',1080]]) {
    let artwork = height === 1080 ? svg : svg.replace('height="1080"','height="1920"').replace('viewBox="0 0 1080 1080"','viewBox="0 0 1080 1920"');
    if (suffix === 'landscape') {
      artwork = svg.replace('width="1080"','width="1920"').replace('viewBox="0 0 1080 1080"','viewBox="0 0 1920 1080"').replace('/><path','/><g transform="translate(420 0)"><path').replace('</svg>','</g></svg>');
    }
    const bytes = new Resvg(artwork,{font:{fontFiles:fonts,loadSystemFonts:true}}).render().asPng();
    fs.writeFileSync(path.join(folder,name.replace('.svg',`-${suffix}.png`)),bytes);
    count++;
  }
}
console.log(`Rendered ${count} original PNGs. These are graphics, not app screenshots.`);
