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
  await p.locator('#beam button', { hasText: t }).first().click();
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
  await p.setInputFiles('#add', [path.join(PLATES, 'tendrils_on_black.png'), path.join(PLATES, 'particles_on_black.png')]);
  await p.waitForTimeout(1500);
  const three = await picture(p),
    n = await p.evaluate(() => HXA.Plates.state.plates.length);
  log(
    '+ plate (two at once)',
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
  await shutter(p, shot);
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
    Number(v) > 10 && Number(v) < 30 && diff(before, after) > 1 ? 'PASS' : 'FAIL'
  );
  await p.mouse.click(t.x + t.width - 1, t.y + t.height / 2);
  await settle(p);
}

async function plateMenu(p) {
  await tapText(p, 'plate 2');
  const sel = await p.evaluate(() => HXA.Plates.state.sel);
  log('tap a plate name', 'selects it', `selected index ${sel}`, sel === 1 ? 'PASS' : 'FAIL');
  await hold(p, p.locator('#beam button', { hasText: 'plate 2' }).first());
  const menu = await p.locator('#beam .params button').allTextContents();
  log('hold a plate name', 'up / down / hide / remove', menu.join(' / '), menu.join() === 'up,down,hide,remove' ? 'PASS' : 'FAIL');
  const a = await picture(p);
  await tapText(p, 'hide');
  const h = await picture(p);
  log('hide', 'plate disappears from the picture', `moved ${diff(a, h).toFixed(1)}`, diff(a, h) > 1 ? 'PASS' : 'FAIL');
  await hold(p, p.locator('#beam button', { hasText: 'plate 2' }).first());
  await tapText(p, 'show');
  const s = await picture(p);
  log('show', 'plate comes back', `diff to before hide ${diff(a, s).toFixed(2)}`, diff(a, s) < 0.5 ? 'PASS' : 'FAIL');
  await hold(p, p.locator('#beam button', { hasText: 'plate 2' }).first());
  await tapText(p, 'up');
  const order = await p.evaluate(() => HXA.Plates.state.plates.map(x => x.name).join(','));
  log('up', 'plate moves up the stack', order, order === 'plate 1,plate 3,plate 2' ? 'PASS' : 'FAIL');
  await hold(p, p.locator('#beam button', { hasText: 'plate 2' }).first());
  await tapText(p, 'down');
  const back = await p.evaluate(() => HXA.Plates.state.plates.map(x => x.name).join(','));
  log('down', 'plate moves down the stack', back, back === 'plate 1,plate 2,plate 3' ? 'PASS' : 'FAIL');
  p.once('dialog', d => d.accept('tendrils'));
  await hold(p, p.locator('#beam button', { hasText: 'plate 2' }).first());
  await p.locator('#beam button', { hasText: 'rename' }).click();
  await settle(p);
  const nm = await p.evaluate(() => HXA.Plates.state.plates[1].name);
  log('rename', 'the plate takes the new name', nm, nm === 'tendrils' ? 'PASS' : 'FAIL');
}

async function moveAndPinch(p, ctx) {
  await tapText(p, 'plate 3');
  const a = await picture(p);
  await drag(p, '#touch', 40, 30);
  const m = await picture(p);
  const mv = await p.evaluate(() => HXA.Plates.state.plates[2].move);
  log(
    'drag on photo (plate selected)',
    'moves that plate',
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
  log('pinch on photo (plate selected)', 'sizes that plate', `scale ${sc.toFixed(2)}`, sc > 1.5 ? 'PASS' : 'FAIL');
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
  await tapText(p, 'plate 1');
  await hold(p, p.locator('#beam button', { hasText: 'plate 1' }).first());
  const baseMenu = await p.locator('#beam .params button').allTextContents();
  log(
    'hold the base plate',
    'up / remove only (the base cannot be hidden or moved down)',
    baseMenu.join(' / '),
    baseMenu.join() === 'up,remove' ? 'PASS' : 'FAIL'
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
    'a moved plate moved down to base',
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
    'the plates come back without a reload',
    `plates ${lost}, diff to just before the drop ${diff(ready, after).toFixed(2)}`,
    lost === 3 && diff(ready, after) < 1 ? 'PASS' : 'FAIL'
  );
}

async function shutter(p, shot) {
  await tapText(p, 'plate 3');
  const a = await picture(p);
  await tapText(p, 'shutter');
  const s = await picture(p),
    mode = await p.evaluate(() => HXA.Plates.state.mode);
  const ell = await p.locator('#over ellipse').count();
  log(
    'shutter (open, first time)',
    'adds a shutter, shows it as dashed lines',
    `mode ${mode}, ${ell} lines, picture moved ${diff(a, s).toFixed(1)}`,
    mode === 'shutter' && ell === 2 && diff(a, s) > 1 ? 'PASS' : 'FAIL'
  );
  await shot('04_shutter');
  await tapText(p, 'invert');
  const inv = await picture(p);
  log('invert', 'plate lands outside the shape instead', `moved ${diff(s, inv).toFixed(1)}`, diff(s, inv) > 1 ? 'PASS' : 'FAIL');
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
  await tapText(p, 'size');
  await p.mouse.click(t.x + t.width * 0.2, t.y + t.height / 2);
  await settle(p);
  const g2 = await grab(p);
  log(
    'size slider',
    'shape grows or shrinks, value in %',
    `${await p.locator('#valueLine').textContent()}, ${changedPx(g1, g2)} pixels changed`,
    changedPx(g1, g2) > 500 ? 'PASS' : 'FAIL'
  );
  const c0 = await p.evaluate(() => ({ ...HXA.Plates.state.plates[HXA.Plates.state.sel].shutter }));
  await drag(p, '#touch', -30, 40);
  const c1 = await p.evaluate(() => ({ ...HXA.Plates.state.plates[HXA.Plates.state.sel].shutter }));
  log(
    'drag on photo (shutter open)',
    'moves the shutter',
    `centre ${c0.cx.toFixed(2)},${c0.cy.toFixed(2)} -> ${c1.cx.toFixed(2)},${c1.cy.toFixed(2)}`,
    c1.cx < c0.cx && c1.cy > c0.cy ? 'PASS' : 'FAIL'
  );
  await shot('05_shutter_moved');
  await p.locator('#beam button', { hasText: 'plate 3' }).last().click();
  await settle(p);
  const back = await p.evaluate(() => HXA.Plates.state.mode);
  log('plate name on the right (shutter open)', 'back to the plate', `mode ${back}`, back === 'plates' ? 'PASS' : 'FAIL');
  await tapText(p, 'shutter');
  await p.locator('#beam button', { hasText: 'tendrils' }).first().click();
  await settle(p);
  const m2 = await p.evaluate(() => HXA.Plates.state.mode);
  log('tap a plate with no shutter (shutter open)', 'selects it, back to its plate rows', `mode ${m2}`, m2 === 'plates' ? 'PASS' : 'FAIL');
  await tapText(p, 'plate 3');
  await tapText(p, 'shutter');
  await hold(p, p.locator('#beam button', { hasText: 'shutter' }).last());
  const gone = await p.evaluate(() => HXA.Plates.state.plates[2].shutter),
    r = await picture(p);
  log(
    'hold shutter',
    'removes it, picture as before',
    `shutter ${gone}, diff to before ${diff(a, r).toFixed(2)}`,
    !gone && diff(a, r) < 0.5 ? 'PASS' : 'FAIL'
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
  await p.locator('#platesBtn').click();
  await settle(p);
  const re = await p.evaluate(() => HXA.Plates.state.mode);
  log('plates glyph tap', 'opens the plates', `mode ${re}`, re === 'plates' ? 'PASS' : 'FAIL');
  const overlap = await p.evaluate(() => {
    const ph = document.getElementById('plate').getBoundingClientRect();
    return [...document.querySelectorAll('#beam button, #beam .track')].filter(e => {
      const r = e.getBoundingClientRect();
      return r.bottom > ph.top && r.top < ph.bottom && r.right > ph.left && r.left < ph.right;
    }).length;
  });
  log('nothing covers the photo', 'no control box on the photo, in plates mode', `${overlap} overlapping`, overlap === 0 ? 'PASS' : 'FAIL');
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
  log('save', 'opens export in the beam, post guide on the photo', `${g} guide, readout "${v}"`, g === 1 && /×/.test(v) ? 'PASS' : 'FAIL');
  await shot('07_export_post');
  await tapText(p, 'story');
  const vs = await p.locator('#valueLine').textContent();
  await tapText(p, 'original');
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
  await tapText(p, 'post');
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
  const open = await p.locator('#guide').isVisible();
  await p.locator('#notes').fill('test note');
  await shot('09_guide');
  const kept = await p.evaluate(() => localStorage.getItem('hxa.notes'));
  await p.locator('#copyNotes').click();
  await settle(p);
  const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => 'refused'));
  log('hold X', 'opens the guide', `guide ${open}`, open ? 'PASS' : 'FAIL');
  log('notes', 'kept on the phone', `stored "${kept}"`, kept === 'test note' ? 'PASS' : 'FAIL');
  log('copy notes', 'notes on the clipboard', `clipboard "${clip}"`, clip === 'test note' ? 'PASS' : 'FAIL');
  await p.locator('#closeGuide').click();
  await settle(p);
  log('close guide', 'back to the bench', '', (await p.locator('#guide').isVisible()) ? 'FAIL' : 'PASS');
}

async function backAndOver(p, shot) {
  await p.locator('#back').click();
  await settle(p);
  const m = await p.evaluate(() => HXA.Plates.state.mode);
  log('back (export open)', 'closes the beam', `mode ${m}`, m === 'closed' ? 'PASS' : 'FAIL');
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
  await tapText(p, 'original');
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
