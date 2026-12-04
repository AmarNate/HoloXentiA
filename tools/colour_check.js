/* HXA · the lamp colour check (settled #20, #21): on every kit photo, lamps switched off still read at 4.5:1 or more.
 * Usage: node tools/colour_check.js <index.html> <kit folder>
 */
const { chromium } = require('playwright');
const fs = require('fs'),
  path = require('path');
const [, , INDEX, KIT] = process.argv;
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage();
  await p.goto('file://' + path.resolve(INDEX));
  const files = fs
    .readdirSync(KIT)
    .filter(f => /\.(jpe?g|png)$/i.test(f))
    .sort();
  let worst = 99,
    fails = 0;
  for (const f of files) {
    const data = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(KIT, f)).toString('base64');
    const r = await p.evaluate(async src => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = Math.round((256 * img.height) / img.width);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const L = HXA.Plates.beamColour(c);
      const lum = v => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      const Y = q => 0.2126 * lum(q[0]) + 0.7152 * lum(q[1]) + 0.0722 * lum(q[2]);
      return { beam: L.beam, off: L.off, ratio: (Y(L.off) + 0.05) / (0.0025 + 0.05) };
    }, data);
    worst = Math.min(worst, r.ratio);
    if (r.ratio < 4.5) fails++;
    console.log(`| ${f} | rgb(${r.beam}) | rgb(${r.off}) | ${r.ratio.toFixed(2)} | ${r.ratio >= 4.5 ? 'PASS' : 'FAIL'} |`);
  }
  console.log(`\n${files.length} photos, worst off-lamp contrast ${worst.toFixed(2)}:1, ${fails} FAIL`);
  await b.close();
})();
