// HXA · the app icons, drawn by the app's own home scene code (js/home.js), the X exactly in the middle
// node tools/make_icon.js   (needs Playwright; writes icon-512.png and icon-180.png next to index.html)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..'),
    b = await chromium.launch(),
    p = await b.newPage();
  await p.goto('file://' + path.join(root, 'index.html'));
  await p.evaluate(() => document.fonts.load('900 30px "HXA Doto"'));
  await p.waitForTimeout(500);
  for (const px of [512, 180]) {
    const data = await p.evaluate(n => HXA.Home.icon(n).toDataURL('image/png'), px);
    fs.writeFileSync(path.join(root, 'icon-' + px + '.png'), Buffer.from(data.split(',')[1], 'base64'));
  }
  await b.close();
})();
