/* HXA · the function check (statute Article 19)
 * Runs the build on an iPhone 16 Pro sized screen (402 x 874, 3x, touch) and uses every control,
 * proving each real result: a picture that must change is read back and compared; a saved file is opened.
 * Usage: node tools/check.js <path to index.html> <folder with test plates> <out folder>
 */
const { chromium } = require('playwright');
const fs = require('fs'),
  path = require('path');

const [, , INDEX, PLATES, OUT] = process.argv;
const results = [];
const log = (fn, should, proof, res) => results.push({ fn, should, proof, res });

// the picture on the plate, as numbers: mean brightness and a small fingerprint
async function picture(p) {
  return p.evaluate(() => {
    const c = document.getElementById('plate'),
      gl = c.getContext('webgl2');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const w = c.width,
      h = c.height,
      px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    // 16 x 16 blocks, each the mean of every pixel in it, so a change anywhere shows up
    let sum = 0;
    const fp = new Array(256).fill(0),
      cnt = new Array(256).fill(0);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4,
          v = px[i] + px[i + 1] + px[i + 2],
          k = Math.floor((y * 16) / h) * 16 + Math.floor((x * 16) / w);
        sum += v;
        fp[k] += v;
        cnt[k]++;
      }
    return { mean: sum / (w * h) / 3, fp: fp.map((v, k) => v / cnt[k] / 3), w, h };
  });
}
// how many pixels changed between two reads of the plate (for sparse plates, where a mean hides the change)
async function grab(p) {
  return p.evaluate(() => {
    const c = document.getElementById('plate'),
      gl = c.getContext('webgl2'),
      px = new Uint8Array(c.width * c.height * 4);
    gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return Array.from(px.filter((v, i) => i % 4 === 0));
  });
}
const changedPx = (a, b) => a.reduce((n, v, i) => n + (Math.abs(v - b[i]) > 2 ? 1 : 0), 0);
const diff = (a, b) => a.fp.reduce((t, v, i) => t + Math.abs(v - b.fp[i]), 0) / a.fp.length + Math.abs(a.mean - b.mean);
const settle = p => p.waitForTimeout(250);
const tapText = async (p, t) => {
  // the name must start the button's text, so 'mask' never hits a layer whose note says 'masked'
  const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await p
    .locator('#beam button', { hasText: new RegExp('^\\s*' + esc) })
    .first()
    .click();
  await settle(p);
};

async function hold(p, loc) {
  const b = await loc.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(650);
  await p.mouse.up();
  await settle(p);
}

async function drag(p, sel, dx, dy) {
  const b = await p.locator(sel).boundingBox(),
    x = b.x + b.width / 2,
    y = b.y + b.height / 2;
  await p.mouse.move(x, y);
  await p.mouse.down();
  for (let i = 1; i <= 6; i++) await p.mouse.move(x + (dx * i) / 6, y + (dy * i) / 6);
  await p.mouse.up();
  await settle(p);
}

async function run() {
  const b = await chromium.launch();
  const ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true
  });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const p = await ctx.newPage(),
    errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => {
    if (m.type() === 'error') errs.push(m.text());
  });
  await p.goto('file://' + path.resolve(INDEX));
  await p.waitForTimeout(600);
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  await shot('01_empty');
  log('empty bench', 'shows tap the X, no plate', 'text visible', (await p.locator('#empty').isVisible()) ? 'PASS' : 'FAIL');
  await p.waitForTimeout(600);
  const home = await p.evaluate(() => {
    const c = document.getElementById('home');
    if (c.hidden) return -1;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let lit = 0;
    for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 60) lit++;
    return lit;
  });
  log('the home scene', 'a spotlight onto the split hologram, before a photo', `${home} lit samples`, home > 500 ? 'PASS' : 'FAIL');
  log('X tap, no photo: photo picker', 'opens the iPhone photo picker', "picker is the phone's own", 'NEEDS HIS HANDS');

  // loading
  await p.setInputFiles('#pick', path.join(PLATES, 'base_lurker.jpg'));
  await p.waitForTimeout(1200);
  const base = await picture(p),
    ar = await p.evaluate(() => [HXA.Plates.state.plates[0].W / HXA.Plates.state.plates[0].H]);
  log(
    'load base photo',
    'the photo, whole, on the plate',
    `canvas ${base.w}x${base.h} ratio ${(base.w / base.h).toFixed(3)} vs photo ${ar[0].toFixed(3)}, mean ${base.mean.toFixed(1)}`,
    Math.abs(base.w / base.h - ar[0]) < 0.01 && base.mean > 3 ? 'PASS' : 'FAIL'
  );
  await shot('02_base');
  const homeGone = await p.evaluate(() => document.getElementById('home').hidden);
  log('a photo lands', 'the home scene goes, the photo on black', `home hidden ${homeGone}`, homeGone ? 'PASS' : 'FAIL');
  await p.setInputFiles('#add', [path.join(PLATES, 'tendrils_on_black.png'), path.join(PLATES, 'particles_on_black.png')]);
  await p.waitForTimeout(1500);
  const three = await picture(p),
    n = await p.evaluate(() => HXA.Plates.state.plates.length);
  log(
    '+ layer (two at once)',
    'adds both on top, screen',
    `${n} plates, picture moved ${diff(base, three).toFixed(1)}, mean ${base.mean.toFixed(1)} -> ${three.mean.toFixed(1)}`,
    n === 3 && three.mean > base.mean ? 'PASS' : 'FAIL'
  );
  await shot('03_three_plates');
  const blackKept = await p.evaluate(() => {
    // screen: where the top plates are black, the base shows unchanged; checked at one dark corner pixel
    const c = document.getElementById('plate'),
      gl = c.getContext('webgl2'),
      px = new Uint8Array(4);
    gl.readPixels(2, 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return Array.from(px).slice(0, 3);
  });
  log('screen drops black', 'black around particles vanishes', `corner pixel ${blackKept}`, Math.max(...blackKept) < 40 ? 'PASS' : 'FAIL');

  await frames(p);
  await blends(p, three);
  await opacity(p);
  await plateMenu(p);
  await moveAndPinch(p, ctx);
  await reviewFixes(p);
  await mask(p, shot);
  await effects(p, shot);
  await readable(p, shot);
  await chrome(p, shot);
  await save(p, shot);
  await guide(p, shot);
  await backAndOver(p, shot);
  await allBlends(b);
  await bigSave(b);
  await sideways(b);
  log('page errors', 'zero', errs.join(' | ') || 'none', errs.length ? 'FAIL' : 'PASS');
  await b.close();
  report();
}

// the frame line: every draw while a slider moves, timed; on this machine only (no graphics card), his phone reports its own in the guide
async function frames(p) {
  const ms = await p.evaluate(async () => {
    const out = [];
    for (let i = 0; i < 8; i++) {
      HXA.Plates.state.plates[HXA.Plates.state.sel].opacity = (i % 4) / 4;
      out.push(HXA.Compositor.measure());
    }
    HXA.Plates.state.plates[HXA.Plates.state.sel].opacity = 1;
    HXA.Compositor.draw();
    out.sort((a, b) => a - b);
    return { med: out[4], worst: out[7] };
  });
  log(
    'frame time, 3 plates, slider moving',
    'under 35.7 ms (28 fps) on the phone',
    `test machine (software graphics): median ${ms.med.toFixed(1)} ms, worst ${ms.worst.toFixed(1)} ms; phone reads its own in the guide`,
    'NEEDS HIS HANDS'
  );
}

async function blends(p, three) {
  await p.evaluate(() => HXA.App.setBlend('screen'));
  await settle(p);
  const back = await picture(p);
  log('back to screen', 'the same picture as before', `diff ${diff(three, back).toFixed(2)}`, diff(three, back) < 0.5 ? 'PASS' : 'FAIL');
  // the dial by hand: tap the neighbour on the right, then swipe back
  const right = await p.locator('.dial .word', { hasText: 'colour dodge' }).boundingBox();
  await p.mouse.click(right.x + right.width / 2, right.y + right.height / 2);
  await settle(p);
  const tapped = await p.evaluate(() => HXA.Plates.state.plates[HXA.Plates.state.sel].blend);
  log('blend dial: tap a neighbour', 'that blend is chosen and moves to the middle', tapped, tapped === 'colour dodge' ? 'PASS' : 'FAIL');
  const box = await p.locator('.dial').boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  for (let i = 1; i <= 8; i++) await p.mouse.move(box.x + box.width / 2 + (i * 70) / 8, box.y + box.height / 2);
  await p.mouse.up();
  await settle(p);
  const swiped = await p.evaluate(() => HXA.Plates.state.plates[HXA.Plates.state.sel].blend);
  log('blend dial: swipe right', 'turns back towards the darker blends', swiped, ['screen', 'lighten'].includes(swiped) ? 'PASS' : 'FAIL');
  await p.evaluate(() => HXA.App.setBlend('screen'));
  await settle(p);
  const lit = await p.locator('.dial .word.lit').allTextContents();
  log('blend dial: the chosen blend', 'lit, centred', lit.join(), lit.join() === 'screen' ? 'PASS' : 'FAIL');
}

async function opacity(p) {
  const before = await picture(p),
    t = await p.locator('#beam .track').boundingBox();
  await p.mouse.click(t.x + t.width * 0.2, t.y + t.height / 2);
  await settle(p);
  const after = await picture(p),
    v = await p.locator('#valueLine').textContent();
  log(
    'opacity slider',
    'plate fades, value follows',
    `value ${v}, picture moved ${diff(before, after).toFixed(1)}`,
    parseInt(v.replace(/\D+/g, ''), 10) > 10 && parseInt(v.replace(/\D+/g, ''), 10) < 30 && diff(before, after) > 1 ? 'PASS' : 'FAIL'
  );
  await p.mouse.click(t.x + t.width - 1, t.y + t.height / 2);
  await settle(p);
}

async function plateMenu(p) {
  await tapText(p, 'layer 2');
  const sel = await p.evaluate(() => HXA.Plates.state.sel);
  log('tap a layer name', 'selects it', `selected index ${sel}`, sel === 1 ? 'PASS' : 'FAIL');
  await hold(p, p.locator('#beam button', { hasText: 'layer 2' }).first());
  const menu = await p.locator('#beam .deckRow.menu button').allTextContents();
  log('hold a layer name', 'up / down and rename', menu.join(' / '), menu.join() === 'up,down' ? 'PASS' : 'FAIL');
  await tapText(p, 'layer 2');
  const a = await picture(p);
  await tapText(p, 'hide');
  const h = await picture(p);
  log('hide (right side)', 'layer disappears from the picture', `moved ${diff(a, h).toFixed(1)}`, diff(a, h) > 1 ? 'PASS' : 'FAIL');
  await tapText(p, 'show');
  const s = await picture(p);
  log('show', 'layer comes back', `diff to before hide ${diff(a, s).toFixed(2)}`, diff(a, s) < 0.5 ? 'PASS' : 'FAIL');
  await hold(p, p.locator('#beam button', { hasText: 'layer 2' }).first());
  await tapText(p, 'up');
  const order = await p.evaluate(() => HXA.Plates.state.plates.map(x => x.name).join(','));
  log('up', 'layer moves up the stack', order, order === 'photo,layer 3,layer 2' ? 'PASS' : 'FAIL');
  await hold(p, p.locator('#beam button', { hasText: 'layer 2' }).first());
  await tapText(p, 'down');
  const back = await p.evaluate(() => HXA.Plates.state.plates.map(x => x.name).join(','));
  log('down', 'layer moves down the stack', back, back === 'photo,layer 2,layer 3' ? 'PASS' : 'FAIL');
  p.once('dialog', d => d.accept('tendrils'));
  await hold(p, p.locator('#beam button', { hasText: 'layer 2' }).first());
  await p.locator('#beam button', { hasText: 'rename' }).click();
  await settle(p);
  const nm = await p.evaluate(() => HXA.Plates.state.plates[1].name);
  log('rename', 'the layer takes the new name', nm, nm === 'tendrils' ? 'PASS' : 'FAIL');
}

async function moveAndPinch(p, ctx) {
  await tapText(p, 'layer 3');
  const a = await picture(p);
  await drag(p, '#touch', 40, 30);
  const m = await picture(p);
  const mv = await p.evaluate(() => HXA.Plates.state.plates[2].move);
  log(
    'drag on photo (layer selected)',
    'moves that layer',
    `move ${mv.x.toFixed(3)},${mv.y.toFixed(3)}, picture moved ${diff(a, m).toFixed(1)}`,
    mv.x > 0 && diff(a, m) > 1 ? 'PASS' : 'FAIL'
  );
  const cdp = await ctx.newCDPSession(p),
    b = await p.locator('#touch').boundingBox(),
    cx = b.x + b.width / 2,
    cy = b.y + b.height / 2;
  const tp = d => [
    { x: cx - d, y: cy, id: 1 },
    { x: cx + d, y: cy, id: 2 }
  ];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(20) });
  for (const d of [30, 45, 60]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(d) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await settle(p);
  const sc = await p.evaluate(() => HXA.Plates.state.plates[2].scale);
  log('pinch on photo (layer selected)', 'sizes that layer', `scale ${sc.toFixed(2)}`, sc > 1.5 ? 'PASS' : 'FAIL');
  await p.evaluate(() => {
    const q = HXA.Plates.state.plates[2];
    q.scale = 1;
    q.move = { x: 0, y: 0 };
    HXA.App.changed('picture');
  });
  await settle(p);
}

// the independent review's findings, each proven fixed
async function reviewFixes(p) {
  await tapText(p, 'photo');
  await hold(p, p.locator('#beam button', { hasText: 'photo' }).first());
  const baseMenu = await p.locator('#beam .deckRow.menu button').allTextContents(),
    right = await p.locator('#beam button', { hasText: 'hide' }).count();
  log(
    'hold the photo (bottom layer)',
    'up only; no hide (the frame cannot be hidden or moved down)',
    `${baseMenu.join(' / ')}, hide rows ${right}`,
    baseMenu.join() === 'up' && right === 0 ? 'PASS' : 'FAIL'
  );
  await p.mouse.click(5, 5);
  await settle(p);
  await p.evaluate(() => {
    const s = HXA.Plates.state;
    s.plates[1].move = { x: 0.2, y: 0.1 };
    s.plates[1].scale = 2;
    HXA.App.changed('picture');
  });
  await settle(p);
  const before = await picture(p);
  await p.evaluate(() => HXA.Plates.movePlate(1, -1));
  const reset = await p.evaluate(() => {
    const s = HXA.Plates.state;
    return { place: s.plates.length && HXA.Compositor.placeOf(0) };
  });
  log(
    'a moved layer moved down to the bottom',
    'it frames the photo: drawn unmoved and unsized',
    JSON.stringify(reset),
    reset.place.join() === '1,1,0,0' ? 'PASS' : 'FAIL'
  );
  await p.evaluate(() => {
    HXA.Plates.movePlate(0, 1);
    HXA.App.changed('layout');
  });
  await settle(p);
  const ready = await picture(p);
  log(
    'base swap and back',
    'the picture returns to what it was',
    `diff ${diff(before, ready).toFixed(2)}`,
    diff(before, ready) < 1 ? 'PASS' : 'FAIL'
  );
  const lost = await p.evaluate(async () => {
    const ext = document.getElementById('plate').getContext('webgl2').getExtension('WEBGL_lose_context');
    if (!ext) return 'no extension';
    ext.loseContext();
    await new Promise(r => setTimeout(r, 200));
    ext.restoreContext();
    await new Promise(r => setTimeout(r, 600));
    return HXA.Plates.state.plates.length;
  });
  await p.waitForTimeout(400);
  const after = await picture(p);
  log(
    'graphics dropped and restored',
    'the layers come back without a reload',
    `plates ${lost}, diff to just before the drop ${diff(ready, after).toFixed(2)}`,
    lost === 3 && diff(ready, after) < 1 ? 'PASS' : 'FAIL'
  );
}

// a name on a dial, tapped where it shows (the dial's words are not buttons of their own)
async function dialTo(p, name) {
  const b = await p.locator('.dial .word', { hasText: name }).first().boundingBox();
  await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await settle(p);
}

async function mask(p, shot) {
  await tapText(p, 'layer 3');
  const a = await picture(p);
  await tapText(p, 'mask');
  const s = await picture(p),
    mode = await p.evaluate(() => HXA.Plates.state.mode);
  const ell = await p.locator('#over ellipse').count();
  log(
    'mask on a layer (first time)',
    'adds an oval mask, shows it as dashed lines',
    `mode ${mode}, ${ell} lines, picture moved ${diff(a, s).toFixed(1)}`,
    mode === 'mask' && ell === 2 && diff(a, s) > 1 ? 'PASS' : 'FAIL'
  );
  await shot('04_mask');
  await tapText(p, 'invert');
  const inv = await picture(p);
  log('invert', 'the layer shows outside the oval instead', `moved ${diff(s, inv).toFixed(1)}`, diff(s, inv) > 1 ? 'PASS' : 'FAIL');
  const t = await p.locator('#beam .track').boundingBox(),
    g0 = await grab(p);
  await p.mouse.click(t.x + t.width * 0.9, t.y + t.height / 2);
  await settle(p);
  const g1 = await grab(p);
  log(
    'feather slider',
    'edge softens, value in px',
    `${await p.locator('#valueLine').textContent()}, ${changedPx(g0, g1)} pixels changed`,
    changedPx(g0, g1) > 500 ? 'PASS' : 'FAIL'
  );
  await dialTo(p, 'size');
  await p.mouse.click(t.x + t.width * 0.2, t.y + t.height / 2);
  await settle(p);
  const g2 = await grab(p);
  log(
    'size (dial) and its slider',
    'oval grows or shrinks, value in %',
    `${await p.locator('#valueLine').textContent()}, ${changedPx(g1, g2)} pixels changed`,
    changedPx(g1, g2) > 500 ? 'PASS' : 'FAIL'
  );
  const c0 = await p.evaluate(() => ({ ...HXA.App.maskOwner().mask }));
  await drag(p, '#touch', -30, 40);
  const c1 = await p.evaluate(() => ({ ...HXA.App.maskOwner().mask }));
  log(
    'drag on photo (mask open)',
    'moves the oval',
    `centre ${c0.cx.toFixed(2)},${c0.cy.toFixed(2)} -> ${c1.cx.toFixed(2)},${c1.cy.toFixed(2)}`,
    c1.cx < c0.cx && c1.cy > c0.cy ? 'PASS' : 'FAIL'
  );
  await shot('05_mask_moved');
  const withMask = await grab(p);
  await tapText(p, 'off');
  const offPic = await grab(p),
    offHint = await p.locator('#hintLine').textContent();
  await tapText(p, 'on');
  const onAgain = await grab(p);
  log(
    'mask on / off',
    'off: the layer shows everywhere, the oval kept; on: back as it was',
    `off changed ${changedPx(withMask, offPic)} px ("${offHint}"), on again differs by ${changedPx(withMask, onAgain)} px`,
    changedPx(withMask, offPic) > 500 && changedPx(withMask, onAgain) === 0 ? 'PASS' : 'FAIL'
  );
  const cmp = await p.locator('#beam button', { hasText: 'hold to compare' }).boundingBox();
  await p.mouse.move(cmp.x + cmp.width / 2, cmp.y + cmp.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(400);
  const held = await grab(p);
  await p.mouse.up();
  await p.waitForTimeout(400);
  const released = await grab(p);
  log(
    'hold to compare',
    'held: the picture without the mask; let go: with it again',
    `held matches mask-off ${changedPx(offPic, held) === 0}, released matches mask-on ${changedPx(withMask, released) === 0}`,
    changedPx(offPic, held) === 0 && changedPx(withMask, released) === 0 ? 'PASS' : 'FAIL'
  );
  const hintOn = await p.locator('#hintLine').textContent();
  log(
    'the mask says what it is on',
    'the hint names the layer and inside / outside',
    `"${hintOn}"`,
    /layer 3 shows only (in|out)side the oval/.test(hintOn) ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'apply');
  const back = await p.evaluate(() => HXA.Plates.state.mode);
  log('apply (mask open)', 'back to the layer, the mask stays', `mode ${back}`, back === 'layers' ? 'PASS' : 'FAIL');
  const kept = await p.evaluate(() => JSON.stringify(HXA.Plates.state.plates[2].mask));
  const before = await grab(p);
  await tapText(p, 'mask');
  await tapText(p, 'invert');
  await tapText(p, 'cancel');
  const after = await p.evaluate(() => [JSON.stringify(HXA.Plates.state.plates[2].mask), HXA.Plates.state.mode]);
  log(
    'cancel (mask open)',
    'the mask goes back exactly as it was, and so does the picture',
    `mask same ${after[0] === kept}, picture differs by ${changedPx(before, await grab(p))} px, mode ${after[1]}`,
    after[0] === kept && changedPx(before, await grab(p)) === 0 && after[1] === 'layers' ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'mask');
  await tapText(p, 'remove mask');
  const asked = await p.locator('#beam button', { hasText: 'sure?' }).count();
  await tapText(p, 'sure?');
  const gone = await p.evaluate(() => HXA.Plates.state.plates[2].mask),
    r = await picture(p);
  log(
    'remove mask',
    'asks once more, then removes it; picture as before',
    `asked ${asked}, mask ${gone}, diff to before ${diff(a, r).toFixed(2)}`,
    asked === 1 && !gone && diff(a, r) < 0.5 ? 'PASS' : 'FAIL'
  );
}

// effects: the picks strip (every effect as a preview of the picture with it), each effect changing the picture,
// options, hide, order, a mask on an effect, the zoom centre
async function effects(p, shot) {
  await p.locator('#sec-effects').click();
  await settle(p);
  const empty = await p.locator('#valueLine').textContent(),
    ids = await p.evaluate(() => HXA.DB.effectOrder);
  log('effects (none yet)', 'says so: pick an effect', empty, empty === 'pick an effect' ? 'PASS' : 'FAIL');
  const tiles = await p.evaluate(() =>
    [...document.querySelectorAll('.pick canvas')].map(c => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s += d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7;
      return Math.round(s / (d.length / 4));
    })
  );
  log(
    'the picks',
    'every effect as its own preview of the picture with it',
    `${tiles.length} picks, ${new Set(tiles).size} different previews`,
    tiles.length === ids.length && new Set(tiles).size === ids.length && tiles.every(v => v > 0) ? 'PASS' : 'FAIL'
  );
  await shot('06a_picks');
  const none = await grab(p);
  const seen = [];
  let restored = 0;
  for (const id of ids) {
    await p.locator(`.pick[data-id=${id}]`).click();
    await settle(p);
    await p.waitForTimeout(300);
    const g = await grab(p),
      d = (100 * changedPx(none, g)) / g.length;
    seen.push(`${id} ${d.toFixed(1)}%`);
    await tapText(p, 'cancel');
    await p.waitForTimeout(300);
    restored += changedPx(none, await grab(p));
  }
  const left = await p.evaluate(() => HXA.Plates.state.effects.length);
  log(
    'tap each pick, then cancel',
    'the effect is tried on the picture (defaults, % of pixels); cancel puts the picture back exactly',
    `${seen.join(', ')}; after cancels ${restored} px differ, ${left} in the stack`,
    seen.every(x => parseFloat(x.split(' ')[1]) > 1) && restored === 0 && left === 0 ? 'PASS' : 'FAIL'
  );
  await p.locator('.pick[data-id=fade]').click();
  await settle(p);
  await p.click('#sec-layers');
  await settle(p);
  await p.click('#sec-effects');
  await settle(p);
  const dropped = await p.evaluate(() => [HXA.Plates.state.effects.length, HXA.Plates.state.trial]);
  log(
    'leave while trying',
    'the trial is thrown away (only apply keeps it)',
    `${dropped[0]} in the stack, trial ${dropped[1]}`,
    dropped[0] === 0 && !dropped[1] ? 'PASS' : 'FAIL'
  );
  await effectOptions(p, shot, await picture(p));
}

async function effectOptions(p, shot, none) {
  await p.locator('.pick[data-id=glow]').click();
  await settle(p);
  await tapText(p, 'apply glow');
  const applied = await p.evaluate(() => [
    HXA.Plates.state.effects.length,
    document.querySelector('.pick[data-id=glow] .order')?.textContent
  ]);
  log(
    'apply',
    'the tried effect joins the stack with its number',
    `${applied[0]} in the stack, number ${applied[1]}`,
    applied[0] === 1 && applied[1] === '1' ? 'PASS' : 'FAIL'
  );
  const a = await picture(p);
  await dialTo(p, 'range');
  const t = await p.locator('#beam .track').boundingBox();
  await p.mouse.click(t.x + t.width * 0.98, t.y + t.height / 2);
  await settle(p);
  const b = await picture(p),
    v = await p.locator('#valueLine').textContent();
  log(
    'an effect option (glow range) on the dial + slider',
    'the value and the picture follow',
    `${v}, moved ${diff(a, b).toFixed(1)}`,
    diff(a, b) > 0.3 ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'hide');
  const h = await picture(p);
  log(
    'hide an effect',
    'the picture as without it',
    `diff to no effects ${diff(none, h).toFixed(2)}`,
    diff(none, h) < 0.5 ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'show');
  await p.locator('.pick[data-id=zoom]').click();
  await settle(p);
  await tapText(p, 'apply zoom blur');
  await shot('06b_zoom');
  const z0 = await p.evaluate(() => ({ ...HXA.Plates.state.effects[1].centre })),
    ring = await p.locator('#over circle').count();
  await drag(p, '#touch', 40, -40);
  const z1 = await p.evaluate(() => ({ ...HXA.Plates.state.effects[1].centre }));
  log(
    'zoom blur: drag on the photo',
    'moves the centre (a ring shows it)',
    `ring ${ring}, ${z0.x.toFixed(2)},${z0.y.toFixed(2)} -> ${z1.x.toFixed(2)},${z1.y.toFixed(2)}`,
    ring >= 1 && z1.x > z0.x && z1.y < z0.y ? 'PASS' : 'FAIL'
  );
  await hold(p, p.locator('.pick[data-id=zoom]'));
  await tapText(p, 'earlier');
  const order = await p.evaluate(() => HXA.Plates.state.effects.map(e => e.id).join(','));
  log('hold an effect, earlier', 'it runs earlier', order, order === 'zoom,glow' ? 'PASS' : 'FAIL');
  await hold(p, p.locator('.pick[data-id=zoom]'));
  await tapText(p, 'earlier');
  await p.locator('.pick[data-id=zoom]').click();
  await settle(p);
  const left = await p.locator('#beam .track').count();
  log(
    'earlier at the start of the list, then tap it',
    'nothing moves, the tap leaves the menu (its slider is back)',
    `sliders ${left}`,
    left === 1 ? 'PASS' : 'FAIL'
  );
  const m0 = await picture(p);
  await tapText(p, 'mask');
  const m1 = await picture(p),
    mo = await p.evaluate(() => [HXA.Plates.state.mode, HXA.Plates.state.maskOf]);
  log(
    'mask on an effect',
    'the effect shows only inside the oval',
    `${mo.join('/')}, moved ${diff(m0, m1).toFixed(1)}`,
    mo.join() === 'mask,effect' && diff(m0, m1) > 0.3 ? 'PASS' : 'FAIL'
  );
  await shot('06c_effect_mask');
  await tapText(p, 'apply');
  const inSave = await p.evaluate(async () => {
    const C = HXA.Compositor,
      read = async () => {
        const t = await C.stackFull(270, 480),
          px = C.readOut(t, [0, 0, 1, 1], 270, 480);
        C.free(t);
        let s = 0;
        for (let i = 0; i < px.length; i += 4) s += px[i];
        return s / (px.length / 4);
      };
    const on = await read();
    HXA.Plates.state.effects.forEach(e => (e.hidden = true));
    const off = await read();
    HXA.Plates.state.effects.forEach(e => (e.hidden = false));
    return [on, off];
  });
  log(
    'effects in the saved file',
    'the full-size render carries the effects',
    `mean red ${inSave.map(x => x.toFixed(1)).join(' with / without ')}`,
    Math.abs(inSave[0] - inSave[1]) > 0.5 ? 'PASS' : 'FAIL'
  );
  const match = await p.evaluate(async () => {
    // the saved render at the screen's size against the screen itself, upright and turned over
    const C = HXA.Compositor,
      cv = document.getElementById('plate'),
      gl = cv.getContext('webgl2'),
      w = cv.width,
      h = cv.height;
    C.draw();
    const scr = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, scr);
    const t = await C.stackFull(w, h),
      sav = C.readOut(t, [0, 0, 1, 1], w, h);
    C.free(t);
    let up = 0,
      over = 0,
      n = 0;
    for (let y = 0; y < h; y += 7)
      for (let x = 0; x < w; x += 7) {
        const s = ((h - 1 - y) * w + x) * 4, // the screen reads bottom row first, the save top row first
          v = (y * w + x) * 4,
          o = ((h - 1 - y) * w + x) * 4;
        for (let c = 0; c < 3; c++) {
          up += Math.abs(scr[s + c] - sav[v + c]);
          over += Math.abs(scr[s + c] - sav[o + c]);
        }
        n += 3;
      }
    return [up / n, over / n];
  });
  log(
    'the saved file matches the screen',
    'same picture, same way up, effects and masks where they were',
    `mean difference ${match[0].toFixed(2)} (turned over it would be ${match[1].toFixed(1)})`,
    match[0] < 4 && match[1] > match[0] * 2 ? 'PASS' : 'FAIL'
  );
  const ms = await p.evaluate(() => HXA.Compositor.measure());
  log(
    'draw time with glow + zoom blur',
    'his phone: 28 fps or more, read in the guide',
    `test machine (software graphics) ${ms.toFixed(0)} ms`,
    'NEEDS HIS HANDS'
  );
}

// every word in the beam reads whole (nothing cut), and the hint stays inside the beam, in every section
async function readable(p, shot) {
  const res = [];
  const look = async name =>
    res.push(
      name +
        ' ' +
        (await p.evaluate(() => {
          const cut = [...document.querySelectorAll('#beam .word')].filter(
            w => !w.closest('.dial') && w.offsetParent && w.scrollWidth > w.clientWidth + 1
          );
          // a row of words that runs past its own width would have to be scrolled to be read: that counts as cut
          document.querySelectorAll('#beam .deckRow').forEach(r => {
            if (r.scrollWidth > r.clientWidth + 1) cut.push({ textContent: '[row ' + r.textContent + ']' });
          });
          const h = document.getElementById('hintLine');
          let out = 0;
          if (h) {
            const r = h.getBoundingClientRect(),
              k = HXA.Light.L.s,
              y = r.bottom / k;
            if (h.scrollHeight > h.clientHeight + 1) out++;
            if (r.left / k < HXA.Light.edgeX(-1, y) - 2 || r.right / k > HXA.Light.edgeX(1, y) + 2) out++;
          }
          return cut.map(w => w.textContent).join('|') + '#' + out;
        }))
    );
  await p.locator('#sec-layers').click();
  await settle(p);
  await look('layers');
  await p.locator('#sec-effects').click();
  await settle(p);
  await look('effects');
  await tapText(p, 'mask');
  await look('mask');
  await tapText(p, 'apply');
  await p.locator('#save').click();
  await settle(p);
  await look('save');
  await p.locator('#sec-layers').click();
  await settle(p);
  log(
    'every word whole, every hint inside the beam',
    'no word cut off, no hint past the beam edges',
    res.join(', '),
    res.every(r => r.endsWith(' #0')) ? 'PASS' : 'FAIL'
  );
}

async function chrome(p, shot) {
  const open = await picture(p);
  await p.locator('#x').click();
  await settle(p);
  const closed = await picture(p),
    rows = await p.locator('#beam button').count();
  log(
    'X tap (photo loaded)',
    'closes the beam; the photo does not change',
    `${rows} rows left, photo diff ${diff(open, closed).toFixed(2)}`,
    rows === 0 && diff(open, closed) < 0.01 ? 'PASS' : 'FAIL'
  );
  await shot('06_closed');
  const dim = await p.evaluate(() => {
    const r = document.getElementById('plate').getBoundingClientRect();
    return [r.x, r.y, r.width, r.height];
  });
  const secs = [];
  for (const id of ['adjust', 'looks', 'effects', 'layers']) {
    await p.locator('#sec-' + id).click();
    await settle(p);
    const st = await p.evaluate(() => [HXA.Plates.state.mode, document.querySelector('#sections .lit')?.textContent]);
    secs.push(`${id}: ${st.join('/')}`);
  }
  log(
    'the four sections around the X',
    'each opens its section, its word lit',
    secs.join(', '),
    secs.every(x => {
      const [id, rest] = x.split(': ');
      return rest === id + '/' + id;
    })
      ? 'PASS'
      : 'FAIL'
  );
  const pull = await p.evaluate(() => [HXA.Light.L.deckTop, HXA.Light.L.xY, HXA.Light.L.s]);
  const swipe = async (x, y0, y1) => {
    await p.mouse.move(x * pull[2], y0 * pull[2]);
    await p.mouse.down();
    for (let i = 1; i <= 6; i++) await p.mouse.move(x * pull[2], (y0 + ((y1 - y0) * i) / 6) * pull[2]);
    await p.mouse.up();
    await settle(p);
  };
  await swipe(40, pull[0] + 24, pull[0] + 100);
  const down = await p.evaluate(() => [
    HXA.Plates.state.mode,
    document.querySelectorAll('#beam button').length + document.querySelectorAll('#deckShade *, #deckLight *').length
  ]);
  await swipe(233, pull[1] - 6, pull[1] - 90);
  const up = await p.evaluate(() => HXA.Plates.state.mode);
  log(
    'swipe the deck down, then up from the X',
    'down: the deck, its glass and its light go back into the X, nothing over the photo; up: it comes back',
    `down ${down.join('/')} controls, up ${up}`,
    down[0] === 'closed' && down[1] === 0 && up === 'layers' ? 'PASS' : 'FAIL'
  );
  const re = await p.evaluate(() => HXA.Plates.state.mode);
  const outside = await p.evaluate(() => {
    // every control sits inside the deck (from its top edge down to the X), never higher on the photo
    const k = HXA.Light.L.s,
      top = HXA.Light.L.deckTop * k;
    return [...document.querySelectorAll('#beam button, #beam .track')].filter(e => e.getBoundingClientRect().top < top - 1).length;
  });
  log(
    'the deck holds every control',
    'nothing above the deck: the rest of the photo stays clear',
    `${outside} above the deck`,
    outside === 0 ? 'PASS' : 'FAIL'
  );
  const blend = await p.evaluate(() => getComputedStyle(document.getElementById('deckLight')).mixBlendMode);
  log('the deck is light only', 'drawn as screen over the photo: it can add light, never dim', blend, blend === 'screen' ? 'PASS' : 'FAIL');
  log(
    'photo never dimmed',
    'photo pixels identical with tools open and closed',
    `diff ${diff(open, closed).toFixed(3)} (canvas at ${dim.map(Math.round)})`,
    diff(open, closed) < 0.01 ? 'PASS' : 'FAIL'
  );
}

async function save(p, shot) {
  await p.locator('#save').click();
  await settle(p);
  const g = await p.locator('#over rect').count(),
    v = await p.locator('#valueLine').textContent();
  log('save', 'opens save in the beam, post guide on the photo', `${g} guide, readout "${v}"`, g === 1 && /×/.test(v) ? 'PASS' : 'FAIL');
  await p.waitForTimeout(1500); // the test machine draws in software: let the frame land before the picture is taken
  await shot('07_save_post');
  await dialTo(p, '9:16 story');
  const vs = await p.locator('#valueLine').textContent();
  await dialTo(p, 'original');
  const vo = await p.locator('#valueLine').textContent(),
    go = await p.locator('#over rect').count();
  const ratio = s => {
    const m = s.match(/(\d+) × (\d+)/);
    return m ? m[1] / m[2] : 0;
  };
  const photo = await p.evaluate(() => HXA.Plates.state.plates[0].W / HXA.Plates.state.plates[0].H);
  log(
    'story / original',
    "story 9:16, original the photo's own ratio, no guide on original",
    `story "${vs}", original "${vo}", guide ${go}`,
    Math.abs(ratio(vs) - 9 / 16) < 0.01 && Math.abs(ratio(vo) - photo) < 0.01 && go === 0 ? 'PASS' : 'FAIL'
  );
  await dialTo(p, '4:5 post');
  const c0 = await p.evaluate(() => HXA.Export.cropRect());
  await drag(p, '#touch', 0, 60);
  const c1 = await p.evaluate(() => HXA.Export.cropRect());
  log(
    'drag the frame guide',
    'moves where the post frame sits',
    `y ${c0.y.toFixed(3)} -> ${c1.y.toFixed(3)} (x ${c0.x.toFixed(3)} -> ${c1.x.toFixed(3)})`,
    c1.y !== c0.y || c1.x !== c0.x || (c0.y === 0 && c0.h === 1) ? 'PASS' : 'FAIL'
  );
  const race = await p.evaluate(async () => {
    const pr = HXA.App.saveTo('roll');
    HXA.App.setRatio('story');
    await pr;
    return HXA.Plates.state.ratio;
  });
  log(
    'change the ratio while a save is being made',
    'refused until the file is made',
    `ratio stayed ${race}`,
    race === 'post' ? 'PASS' : 'FAIL'
  );
  await p.evaluate(() => HXA.Export.clear());
  await saveOne(p, 'camera roll', shot, 'roll');
  await saveOne(p, 'instagram', shot, 'instagram');
  log(
    'share sheet',
    'opens the iPhone share sheet (Save Image, Instagram)',
    'the test browser has no share sheet; it downloads instead',
    'NEEDS HIS HANDS'
  );
}

async function saveOne(p, label, shot, tag) {
  await tapText(p, label);
  await p.waitForFunction(() => HXA.Export.isReady(), null, { timeout: 60000 });
  const expect = await p.evaluate(() => HXA.Export.outSize());
  await shot('08_ready_' + tag);
  const [dl] = await Promise.all([p.waitForEvent('download'), tapText(p, label)]);
  const file = path.join(OUT, 'saved_' + tag + '.jpg');
  await dl.saveAs(file);
  const dims = jpegSize(fs.readFileSync(file));
  log(
    'save: ' + label,
    `a JPEG ${expect.w} x ${expect.h} with the stack in it`,
    `file ${dims.w} x ${dims.h}, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`,
    dims.w === expect.w && dims.h === expect.h && fs.statSync(file).size > 20000 ? 'PASS' : 'FAIL'
  );
}

function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    const m = buf[i + 1],
      len = buf.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc2) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return { w: 0, h: 0 };
}

async function guide(p, shot) {
  await hold(p, p.locator('#x'));
  const open = await p.locator('#guide').isVisible(),
    pages = await p.locator('#guide nav button').count();
  log('hold X', 'opens the guide at its page list', `guide ${open}, ${pages} pages`, open && pages >= 15 ? 'PASS' : 'FAIL');
  await shot('09_guide_list');
  await p.locator('#guide nav button', { hasText: 'zoom blur' }).click();
  await settle(p);
  const h = await p.locator('#guide h2').allTextContents(),
    title = await p.locator('#guide h1').textContent();
  log(
    'a guide page',
    'what it is, how to use it, why it is here',
    `${title}: ${h.join(' / ')}`,
    h.length === 3 && title === 'zoom blur' ? 'PASS' : 'FAIL'
  );
  await shot('10_guide_page');
  await p.locator('#guide button[data-act=next]').click();
  await settle(p);
  const nx = await p.locator('#guide h1').textContent();
  log('next page', 'the next part', nx, nx === 'motion blur' ? 'PASS' : 'FAIL');
  await p.locator('#guide button[data-act=list]').click();
  await p.locator('#guide nav button', { hasText: 'your notes' }).click();
  await p.locator('#notes').fill('test note');
  const kept = await p.evaluate(() => localStorage.getItem('hxa.notes'));
  await p.locator('#copyNotes').click();
  await settle(p);
  const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => 'refused'));
  log('notes', 'kept on the phone', `stored "${kept}"`, kept === 'test note' ? 'PASS' : 'FAIL');
  log('copy notes', 'notes on the clipboard', `clipboard "${clip}"`, clip === 'test note' ? 'PASS' : 'FAIL');
  await p.locator('#guide button[data-act=list]').click();
  await p.locator('#guide button[data-act=close]').click();
  await settle(p);
  log('close guide', 'back to the bench', '', (await p.locator('#guide').isVisible()) ? 'FAIL' : 'PASS');
  await p.locator('#guideBtn').click();
  await settle(p);
  const viaTop = await p.locator('#guide').isVisible();
  await p.locator('#guide button[data-act=close]').click();
  log('guide (top of the screen)', 'opens the guide too', `guide ${viaTop}`, viaTop ? 'PASS' : 'FAIL');
}

async function backAndOver(p, shot) {
  await p.locator('#back').click();
  await settle(p);
  const m = await p.evaluate(() => HXA.Plates.state.mode);
  log('back (save open)', 'closes the beam', `mode ${m}`, m === 'closed' ? 'PASS' : 'FAIL');
  await p.locator('#back').click();
  await settle(p);
  const armed = await p.locator('#back').textContent();
  await p.locator('#back').click();
  await settle(p);
  const n = await p.evaluate(() => HXA.Plates.state.plates.length),
    empty = await p.locator('#empty').isVisible();
  log(
    'back twice (all closed)',
    'start over?, then an empty bench',
    `"${armed}", ${n} plates, empty ${empty}`,
    armed === 'start over?' && n === 0 && empty ? 'PASS' : 'FAIL'
  );
  await shot('10_start_over');
}

// every blend draws its own picture: two colour photos stacked, each blend differs from normal and no two are the same
async function allBlends(b) {
  const p = await (await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3 })).newPage();
  await p.goto('file://' + path.resolve(INDEX));
  await p.waitForTimeout(300);
  await p.setInputFiles('#pick', path.join(PLATES, 'colour_base.jpg'));
  await p.waitForTimeout(1000);
  await p.setInputFiles('#add', [path.join(PLATES, 'colour_top.jpg')]);
  await p.waitForTimeout(1000);
  const pics = {};
  for (const name of await p.evaluate(() => HXA.DB.blends)) {
    await p.evaluate(x => HXA.App.setBlend(x), name);
    await p.waitForTimeout(150);
    pics[name] = await picture(p);
  }
  const names = Object.keys(pics),
    same = [];
  for (let i = 0; i < names.length; i++)
    for (let j = i + 1; j < names.length; j++) if (diff(pics[names[i]], pics[names[j]]) < 0.05) same.push(names[i] + '=' + names[j]);
  log(
    'all ' + names.length + ' blends (two colour photos)',
    'each draws its own picture',
    same.length ? 'identical: ' + same.join(', ') : 'all distinct',
    same.length ? 'FAIL' : 'PASS'
  );
}

// a photo bigger than the iPhone canvas limit goes through the bundled encoder
async function bigSave(b) {
  const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, acceptDownloads: true });
  const p = await ctx.newPage();
  await p.goto('file://' + path.resolve(INDEX));
  await p.waitForTimeout(400);
  await p.setInputFiles('#pick', path.join(PLATES, 'big_6000x4000.jpg'));
  await p.waitForTimeout(2500);
  await p.locator('#save').click();
  await settle(p);
  await dialTo(p, 'original');
  const t0 = Date.now();
  await tapText(p, 'camera roll');
  await p.waitForFunction(() => HXA.Export.isReady(), null, { timeout: 180000 });
  const ms = Date.now() - t0;
  const [dl] = await Promise.all([p.waitForEvent('download'), tapText(p, 'camera roll')]);
  const f = path.join(OUT, 'saved_big.jpg');
  await dl.saveAs(f);
  const d = jpegSize(fs.readFileSync(f));
  log(
    'save past the canvas limit (24 MP)',
    'full size through the bundled encoder',
    `${d.w} x ${d.h} in ${(ms / 1000).toFixed(1)} s on the test machine`,
    d.w === 6000 && d.h === 4000 ? 'PASS' : 'FAIL'
  );
  await ctx.close();
}

async function sideways(b) {
  const p = await (await b.newContext({ viewport: { width: 874, height: 402 } })).newPage();
  await p.goto('file://' + path.resolve(INDEX));
  await p.waitForTimeout(300);
  const shown = await p.locator('#turn').isVisible();
  log('phone turned sideways', 'asks to turn it upright', `note shown ${shown}`, shown ? 'PASS' : 'FAIL');
}

function report() {
  const c = k => results.filter(r => r.res === k).length;
  let md = '| # | What he presses | What it should do | Proof | Result |\n|---|---|---|---|---|\n';
  results.forEach((r, i) => {
    md += `| ${i + 1} | ${r.fn} | ${r.should} | ${r.proof} | ${r.res} |\n`;
  });
  md += `\nTotals: ${c('PASS')} PASS · ${c('FAIL')} FAIL · ${c('NEEDS HIS HANDS')} NEEDS HIS HANDS\n`;
  fs.writeFileSync(path.join(OUT, 'functions_run.md'), md);
  console.log(md);
}

run().catch(e => {
  console.error('CHECK CRASHED', e);
  report();
  process.exit(1);
});
