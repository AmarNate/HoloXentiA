/* HXA · the function check (statute Article 19)
 * Runs the build on an iPhone 16 Pro sized screen (402 x 874, 3x, touch) and uses every control,
 * proving each real result: a picture that must change is read back and compared; a saved file is opened.
 * Usage: node tools/check.js <path to index.html> <folder with test plates> <out folder>
 *   plates: python3 tools/scripts/make_photos.py puts stand-ins in tools/out/plates. DPR=3 draws at the phone's own
 *   density (slow without a graphics card); 1 is the default. PART=save,looks runs those sections alone.
 *   Browser: Playwright's own Chromium, or CHROME=1 for the installed Chrome.
 * α0.5.1: brought up to the one history of α0.5 (earlier / later / hide on an applied effect are gone; undo, redo and
 * the trial's own mask took their place). A section that breaks fails by name and the rest still run.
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
  const b = await chromium.launch({
    ...(process.env.CHROME ? { channel: 'chrome' } : {}),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: Number(process.env.DPR) || 1,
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
  // α0.4.1: the home moves (arrives, then waits in a quiet loop); held moments read back
  const moves = await p.evaluate(() => {
    const lit = () => {
      const c = document.getElementById('home'),
        d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 60) n++;
      return n;
    };
    const running = HXA.Home.running();
    HXA.Home.hold(0.25);
    const lampOnly = lit();
    HXA.Home.hold(0.7);
    const cone = lit();
    HXA.Home.hold('rest');
    const rest = lit();
    HXA.Home.show(true); // back to the loop where it was
    return { running, lampOnly, cone, rest };
  });
  log('the home arrives, then waits in a quiet loop', 'running after load', `running ${moves.running}`, moves.running ? 'PASS' : 'FAIL');
  log(
    'the home: lamp first, then the cone, then the hologram',
    'lit grows: 0.25 s < 0.7 s < rest',
    `${moves.lampOnly} < ${moves.cone} < ${moves.rest} lit samples`,
    moves.lampOnly > 0 && moves.lampOnly < moves.cone && moves.cone < moves.rest ? 'PASS' : 'FAIL'
  );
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
  const stillRunning = await p.evaluate(() => HXA.Home.running());
  log('a photo lands: the home stops moving', 'no loop behind the photo', `running ${stillRunning}`, stillRunning ? 'FAIL' : 'PASS');
  const corner = () =>
    p.evaluate(() => {
      const px = new Uint8Array(4),
        gl = document.getElementById('plate').getContext('webgl2');
      gl.readPixels(2, 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return Array.from(px).slice(0, 3);
    });
  const baseCorner = await corner();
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
  // screen: where the top plates are black, the photo shows unchanged; read at one dark corner pixel
  const blackKept = await corner();
  log(
    'screen drops black',
    'black around particles vanishes: the photo shows there unchanged',
    `corner pixel ${blackKept}, on the photo alone ${baseCorner}`,
    blackKept.every((c, i) => Math.abs(c - baseCorner[i]) <= 4) ? 'PASS' : 'FAIL'
  );

  const parts = {
    frames: () => frames(p),
    blends: () => blends(p, three),
    opacity: () => opacity(p),
    plateMenu: () => plateMenu(p),
    moveAndPinch: () => moveAndPinch(p, ctx),
    reviewFixes: () => reviewFixes(p),
    mask: () => mask(p, shot),
    effects: () => effects(p, shot),
    readable: () => readable(p, shot),
    chrome: () => chrome(p, shot),
    marks: () => marks(p),
    iconCentre: () => iconCentre(p),
    save: () => save(p, shot),
    adjust: () => adjust(p, shot),
    looks: () => looks(p, shot),
    wide: () => wide(p, shot),
    effects04: () => effects04(p, shot),
    guide: () => guide(p, shot),
    backAndOver: () => backAndOver(p, shot),
    allBlends: () => allBlends(b),
    bigSave: () => bigSave(b),
    sideways: () => sideways(b)
  };
  const only = process.env.PART ? process.env.PART.split(',') : Object.keys(parts);
  for (const name of only) {
    try {
      await parts[name]();
    } catch (e) {
      log(name + ' (the section)', 'runs to its end', String(e.message).split('\n')[0].slice(0, 160), 'FAIL');
      await p.evaluate(() => HXA.Plates.state.plates.length && HXA.App.setMode('layers'));
    }
    if (process.env.PART || process.env.LOUD) console.log(name, 'done');
  }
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
      // a weighted sum over every pixel, unrounded: two effects that change a little (grain, sharpen) stay apart
      for (let i = 0; i < d.length; i += 4) s += (d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7) * (1 + ((i / 4) % 7));
      return s;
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
    const g = await freshPx(p),
      d = (100 * changedPx(none, g)) / g.length;
    seen.push(`${id} ${d.toFixed(1)}%`);
    await tapText(p, 'cancel');
    await p.waitForTimeout(300);
    restored += changedPx(none, await freshPx(p));
  }
  const left = await p.evaluate(() => HXA.Plates.state.effects.length);
  log(
    'tap each pick, then cancel',
    'the effect is tried on the picture (defaults, % of pixels); cancel puts the picture back exactly',
    `${seen.join(', ')}; after cancels ${restored} px differ, ${left} in the stack`,
    // halation and light rays only touch what is bright: on this dark stack that is a few tenths of a percent
    seen.every(x => parseFloat(x.split(' ')[1]) > (/^(halation|rays|sharpen)/.test(x) ? 0.1 : 1)) && restored === 0 && left === 0
      ? 'PASS'
      : 'FAIL'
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
  const lines = () => p.evaluate(() => [HXA.Plates.state.lines.length, HXA.Plates.state.at, HXA.Plates.state.effects.length]);
  await p.locator('.pick[data-id=glow]').click();
  await settle(p);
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
  await tapText(p, 'apply glow');
  const applied = await lines(),
    kept = await picture(p),
    num = await p.locator('.pick[data-id=glow] .order').textContent();
  log(
    'apply',
    'the tried effect becomes a line in the history, its pick wears the number, the picture does not move',
    `${applied[0]} line, number ${num}, moved ${diff(b, kept).toFixed(2)}`,
    applied.join() === '1,1,0' && num === '1' && diff(b, kept) < 0.1 ? 'PASS' : 'FAIL'
  );
  await p.locator('#undo').click();
  await settle(p);
  const u = await picture(p),
    un = await lines();
  await p.locator('#redo').click();
  await settle(p);
  const re = await picture(p);
  log(
    'undo, then redo',
    'undo: the picture without it; redo: the same picture again',
    `undo differs from no effects by ${diff(none, u).toFixed(2)} (at ${un[1]}), redo by ${diff(kept, re).toFixed(2)}`,
    diff(none, u) < 0.1 && un[1] === 0 && diff(kept, re) < 0.1 ? 'PASS' : 'FAIL'
  );
  await p.locator('.pick[data-id=zoom]').click();
  await settle(p);
  await shot('06b_zoom');
  const centre = () => p.evaluate(() => ({ ...HXA.Plates.state.effects[0].centre })),
    z0 = await centre(),
    ring = await p.locator('#over circle').count();
  await drag(p, '#touch', 40, -40);
  const z1 = await centre();
  log(
    'zoom blur: drag on the photo',
    'moves the centre (a ring shows it)',
    `ring ${ring}, ${z0.x.toFixed(2)},${z0.y.toFixed(2)} -> ${z1.x.toFixed(2)},${z1.y.toFixed(2)}`,
    ring >= 1 && z1.x > z0.x && z1.y < z0.y ? 'PASS' : 'FAIL'
  );
  const m0 = await picture(p);
  await tapText(p, 'mask');
  const m1 = await picture(p),
    mo = await p.evaluate(() => [HXA.Plates.state.mode, HXA.Plates.state.maskOf]);
  log(
    'mask on an effect being tried',
    'the effect shows only inside the oval',
    `${mo.join('/')}, moved ${diff(m0, m1).toFixed(1)}`,
    mo.join() === 'mask,effect' && diff(m0, m1) > 0.3 ? 'PASS' : 'FAIL'
  );
  await shot('06c_effect_mask');
  await tapText(p, 'apply');
  await tapText(p, 'apply zoom blur');
  const both = await p.evaluate(() => HXA.Plates.state.lines.map(l => l.e.id + (l.e.mask ? '+mask' : '')).join());
  log('apply the mask, then the effect', 'the line keeps its mask', both, both === 'glow,zoom+mask' ? 'PASS' : 'FAIL');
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
    const at = HXA.Plates.state.at;
    HXA.Plates.state.at = 0;
    const off = await read();
    HXA.Plates.state.at = at;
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
  await p.locator('.pick[data-id=bokeh]').click();
  await settle(p);
  await look('trying');
  await tapText(p, 'mask');
  await look('mask');
  await tapText(p, 'apply');
  await tapText(p, 'cancel');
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
  await swipe(30, pull[0] + 90, pull[0] + 190); // on the deck's bare edge, never on a control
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

// H · X · A: the marks sit in the gaps, touch nothing, and are not controls
async function marks(p) {
  const r = await p.evaluate(() => {
    const box = id => document.getElementById(id).getBoundingClientRect(),
      h = box('markH'),
      a = box('markA'),
      x = box('x'),
      lay = box('sec-layers'),
      eff = box('sec-effects'),
      ink = el => {
        // the letter's own width, measured on the text, not its box
        const rg = document.createRange();
        rg.selectNodeContents(el);
        return rg.getBoundingClientRect();
      },
      ih = ink(document.getElementById('markH')),
      ia = ink(document.getElementById('markA')),
      laysText = ink(document.getElementById('sec-layers')),
      effText = ink(document.getElementById('sec-effects'));
    return {
      text: document.getElementById('markH').textContent + document.getElementById('markA').textContent,
      clearH: [ih.left - laysText.right, x.left + 10 - ih.right],
      clearA: [ia.left - (x.right - 10), effText.left - ia.right],
      touch:
        getComputedStyle(document.getElementById('markH')).pointerEvents +
        '/' +
        getComputedStyle(document.getElementById('markA')).pointerEvents,
      lit: document.getElementById('markH').classList.contains('lit') || document.getElementById('markA').classList.contains('lit'),
      sizes: [h.width, a.width, lay.width, eff.width]
    };
  });
  const ok = r.text === 'HA' && r.clearH.every(v => v >= 4) && r.clearA.every(v => v >= 4) && r.touch === 'none/none' && !r.lit;
  log(
    'H · X · A',
    'a faint H and A either side of the X, in the gaps with room, never lit, not a control',
    `${r.text}, room H ${r.clearH.map(v => v.toFixed(0)).join('/')} px, A ${r.clearA.map(v => v.toFixed(0)).join('/')} px, touch ${r.touch}`,
    ok ? 'PASS' : 'FAIL'
  );
}

// the icon: its hologram sits in the middle of the square (his ask, 5 Dec 2026)
async function iconCentre(p) {
  const r = await p.evaluate(
    src =>
      new Promise(res => {
        const im = new Image();
        im.onload = () => {
          const c = document.createElement('canvas');
          c.width = im.width;
          c.height = im.height;
          const g = c.getContext('2d');
          g.drawImage(im, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height).data;
          let sx = 0,
            sy = 0,
            n = 0;
          for (let i = 0; i < d.length; i += 4) {
            if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 80) {
              const k = i / 4;
              sx += k % c.width;
              sy += Math.floor(k / c.width);
              n++;
            }
          }
          res([sx / n / c.width, sy / n / c.height, n]);
        };
        im.src = src;
      }),
    // read here and handed over as data, so the page's canvas is not tainted by a file:// picture
    'data:image/png;base64,' + fs.readFileSync(path.resolve(path.dirname(INDEX), 'icon-512.png')).toString('base64')
  );
  log(
    'the icon',
    'its hologram (H · X · A) in the middle of the square',
    `centre ${(r[0] * 100).toFixed(1)} %, ${(r[1] * 100).toFixed(1)} % (${r[2]} lit pixels)`,
    Math.abs(r[0] - 0.5) < 0.02 && Math.abs(r[1] - 0.5) < 0.02 ? 'PASS' : 'FAIL'
  );
}

async function save(p, shot) {
  await p.locator('#save').click();
  await settle(p);
  const g = await p.locator('#over g rect').count(),
    v = await p.locator('#valueLine').textContent();
  log('save', 'opens save in the beam, post guide on the photo', `${g} guide, readout "${v}"`, g === 1 && /×/.test(v) ? 'PASS' : 'FAIL');
  await p.waitForTimeout(1500); // the test machine draws in software: let the frame land before the picture is taken
  await shot('07_save_post');
  await dialTo(p, '9:16 story');
  const vs = await p.locator('#valueLine').textContent();
  await dialTo(p, 'original');
  const vo = await p.locator('#valueLine').textContent(),
    go = await p.locator('#over g rect').count();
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

// ── α0.3: adjust and looks ─────────────────────────────────────────

// the picture drawn now (the test machine draws in software, so a frame asked for may not have landed yet)
async function fresh(p) {
  await p.evaluate(() => HXA.Compositor.draw());
  return picture(p);
}
async function freshPx(p) {
  await p.evaluate(() => HXA.Compositor.draw());
  return grab(p);
}
// every channel of every pixel, drawn now (for colour changes that leave the red channel alone)
async function freshAll(p) {
  return p.evaluate(() => {
    HXA.Compositor.draw();
    const c = document.getElementById('plate'),
      gl = c.getContext('webgl2'),
      px = new Uint8Array(c.width * c.height * 4);
    gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const out = new Array(c.width * c.height);
    for (let i = 0, j = 0; i < px.length; i += 4, j++) out[j] = px[i] * 65536 + px[i + 1] * 256 + px[i + 2];
    return out;
  });
}
// share of the plate's pixels that changed between two reads
const share = (a, b) => changedPx(a, b) / a.length;

// a dial option by name: the neighbour toward it is tapped until it is the lit one (far names sit past the dial's box)
async function dialPick(p, name) {
  for (let i = 0; i < 12; i++) {
    const at = await p.evaluate(n => {
      const ws = [...document.querySelectorAll('.dial .word')],
        lit = ws.findIndex(w => w.classList.contains('lit')),
        want = ws.findIndex(w => w.textContent.replace(' •', '') === n);
      return [lit, want];
    }, name);
    if (at[0] === at[1] || at[1] < 0) return;
    const next = p.locator('.dial .word').nth(at[0] + (at[1] > at[0] ? 1 : -1)),
      b = await next.boundingBox();
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await settle(p);
  }
}

// a slider by its order in the deck, pressed at a fraction of its length
async function slide(p, i, frac) {
  const b = await p.locator('#beam .track').nth(i).boundingBox();
  await p.mouse.click(b.x + b.width * frac, b.y + b.height / 2);
  await p.waitForTimeout(400);
}

// the words cut, and the hint past the beam, in the deck as it is now
async function cutNow(p) {
  return p.evaluate(() => {
    // a waiting group's dot stands in the gap after its word (α0.6): there the word itself is measured, without the dot
    const inkOf = w => {
      if (!w.classList.contains('waits')) return w.scrollWidth;
      const r = document.createRange();
      r.selectNodeContents(w);
      return r.getBoundingClientRect().width / HXA.Light.L.s;
    };
    const cut = [...document.querySelectorAll('#beam .word')].filter(
      w => !w.closest('.dial') && w.offsetParent && inkOf(w) > w.clientWidth + 1
    );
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
    const v = document.getElementById('valueLine');
    if (v && (v.scrollWidth > v.clientWidth + 1 || v.getBoundingClientRect().height > 26 * HXA.Light.L.s))
      cut.push({ textContent: '[value ' + v.textContent + ']' });
    const top = HXA.Light.L.deckTop * k0();
    function k0() {
      return HXA.Light.L.s;
    }
    const above = [...document.querySelectorAll('#beam button, #beam .track')].filter(e => e.getBoundingClientRect().top < top - 1).length;
    return { cut: cut.map(w => w.textContent), out, above };
  });
}

// the saved render at the screen's size against the screen (the frame and adjust included)
async function saveMatch(p) {
  return p.evaluate(async () => {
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
        const s = ((h - 1 - y) * w + x) * 4,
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
}

async function adjust(p, shot) {
  // a clean start on a colour photo (the earlier lines leave particles at the bottom of the stack): adjust is read
  // on a real picture, with no effects in the way
  await p.evaluate(() => HXA.App.startOver());
  await p.setInputFiles('#pick', path.join(PLATES, 'colour_top.jpg'));
  await p.waitForTimeout(2500);
  await p.locator('#sec-adjust').click();
  await p.waitForTimeout(800);
  const groups = await p.locator('#beam .deckRow.groups .word').allTextContents(),
    litG = await p.locator('#beam .deckRow.groups .word.lit').allTextContents();
  log(
    'adjust',
    'opens on a row of light · colour · detail · frame · retouch, light lit, its dial under it',
    `${groups.join(' · ')} (lit ${litG.join()})`,
    groups.join() === 'light,colour,detail,frame,retouch,apply' && litG.join() === 'light' ? 'PASS' : 'FAIL'
  );
  await shot('20_adjust_light');
  const bh = await p.evaluate(() => [HXA.Terms.hint('colour'), HXA.Terms.hint('saturation'), HXA.Terms.adjHint('saturation')]);
  log(
    'blend hints and adjust hints apart',
    'colour and saturation keep their blend hints in layers; adjust has its own',
    bh.join(' | '),
    bh[0] !== bh[2] && bh[1] !== bh[2] && /colour/.test(bh[2]) ? 'PASS' : 'FAIL'
  );
  const c0 = await cutNow(p);
  const base = await fresh(p);
  // every option that is a slider changes the picture, live
  const opts = {
    light: ['exposure', 'contrast', 'highlights', 'shadows', 'whites', 'blacks'],
    colour: ['warmth', 'tint', 'saturation'],
    detail: ['clarity', 'texture', 'dehaze', 'noise']
  };
  const moved = [],
    cuts = [c0];
  for (const g of Object.keys(opts)) {
    await tapText(p, g);
    for (const o of opts[g]) {
      await dialPick(p, o);
      const before = await freshPx(p);
      await slide(p, 0, 0.95);
      const after = await freshPx(p);
      // noise smooths grain the test photo hardly has: any pixel it touches counts for it
      const sh = o === 'noise' ? before.reduce((t, v, i) => t + (v !== after[i] ? 1 : 0), 0) / before.length : share(before, after);
      moved.push(`${o} ${(sh * 100).toFixed(1)}%`);
      cuts.push(await cutNow(p));
    }
  }
  // whites and highlights reach only the brightest pixels: a few tenths of a percent of this photo is them
  const allMoved = moved.every(m => parseFloat(m.split(' ').pop()) > 0.2);
  log(
    'every adjust slider (light, colour, detail)',
    'each changes the picture, live, nothing to apply',
    moved.join(', '),
    allMoved ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'light');
  const dots = await p.locator('.dial .word', { hasText: '•' }).count();
  log(
    'a dot on what was changed',
    'every option moved wears a dot on the dial',
    `${dots} dotted on light (6 moved)`,
    dots >= 6 ? 'PASS' : 'FAIL'
  );
  // reset one
  await dialPick(p, 'exposure');
  const ev0 = await p.evaluate(() => HXA.Plates.state.adj.exposure);
  await tapText(p, 'reset');
  const ev1 = await p.evaluate(() => HXA.Plates.state.adj.exposure);
  log('reset', 'puts the option in use back', `exposure ${ev0} -> ${ev1}`, ev0 !== 0 && ev1 === 0 ? 'PASS' : 'FAIL');
  // hold to compare
  const withAdj = await freshPx(p);
  const cmp = p.locator('#beam button', { hasText: 'hold to compare' }).first(),
    cb = await cmp.boundingBox();
  await p.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(600);
  const held = await fresh(p);
  await p.mouse.up();
  await p.waitForTimeout(600);
  const after = await freshPx(p);
  log(
    'hold to compare',
    'the picture without adjust while held, back when let go',
    `held vs no adjust ${diff(held, base).toFixed(2)}, released matches ${changedPx(withAdj, after) === 0}`,
    diff(held, base) < 0.05 && changedPx(withAdj, after) === 0 ? 'PASS' : 'FAIL'
  );
  // grading
  await tapText(p, 'colour');
  await dialPick(p, 'grading');
  const gpics = [];
  for (const t of ['shadows', 'midtones', 'highlights']) {
    await tapText(p, t);
    const b0 = await freshPx(p);
    await slide(p, 1, 0.9); // how much
    const b1 = await freshPx(p);
    await slide(p, 0, 0.1); // a colour
    const b2 = await freshPx(p);
    gpics.push(`${t}: amount ${(share(b0, b1) * 100).toFixed(1)}%, colour ${(share(b1, b2) * 100).toFixed(1)}%`);
  }
  cuts.push(await cutNow(p));
  await shot('21_adjust_grading');
  log(
    'grading: shadows / midtones / highlights, colour, how much',
    'each tone takes its own colour; both sliders change the picture',
    gpics.join('; '),
    gpics.every(g => g.match(/[\d.]+/g).every(n => parseFloat(n) > 0.1)) ? 'PASS' : 'FAIL'
  );
  // reset all asks once more, then puts light, colour and detail back
  await tapText(p, 'light');
  await tapText(p, 'reset all');
  const asked = await p.locator('#beam button', { hasText: 'sure?' }).count();
  await tapText(p, 'sure?');
  await p.waitForTimeout(600);
  const clean = await p.evaluate(() => HXA.Adjust.idle(HXA.Plates.state.adj));
  const back0 = await fresh(p);
  log(
    'reset all',
    'asks once more, then puts light, colour and detail back',
    `asked ${asked}, idle ${clean}, picture vs start ${diff(back0, base).toFixed(2)}`,
    asked === 1 && clean && diff(back0, base) < 0.05 ? 'PASS' : 'FAIL'
  );

  // dodge & burn
  await dialPick(p, 'dodge & burn');
  await p.waitForTimeout(800);
  const L = await p.evaluate(() => [HXA.Light.L.plate, HXA.Light.L.deckTop, HXA.Light.L.s]);
  const [pl, deckTop, k] = L;
  log(
    'dodge & burn: the photo above the deck',
    'the whole photo stands above the deck, every corner reachable',
    `photo bottom ${(pl.y + pl.h).toFixed(0)}, deck top ${deckTop.toFixed(0)}`,
    pl.y + pl.h <= deckTop ? 'PASS' : 'FAIL'
  );
  const paintAt = async (fx, fy, n) => {
    const x0 = (pl.x + pl.w * fx) * k,
      y0 = (pl.y + pl.h * fy) * k;
    await p.mouse.move(x0, y0);
    await p.mouse.down();
    for (let i = 1; i <= n; i++) await p.mouse.move(x0 + i * 6, y0 + (i % 2) * 4);
    const ring = await p.locator('#over .brushRing').count();
    await p.mouse.up();
    await p.waitForTimeout(500);
    return ring;
  };
  const d0 = await fresh(p);
  for (let i = 0; i < 3; i++) await paintAt(0.44, 0.4, 10);
  const ringShown = await paintAt(0.44, 0.4, 10);
  const d1 = await fresh(p);
  await shot('22_adjust_dodge');
  await tapText(p, 'burn');
  for (let i = 0; i < 4; i++) await paintAt(0.44, 0.55, 10);
  const d2 = await fresh(p);
  const meanAt = (pc, fy) => {
    const row = 15 - Math.min(15, Math.floor(fy * 16)); // the plate is read bottom row first
    return pc.fp.slice(row * 16 + 7, row * 16 + 9).reduce((a, b) => a + b, 0) / 2;
  };
  log(
    'dodge: paint on the photo',
    'paints light on where the finger goes; the dashed ring is the brush',
    `there ${meanAt(d0, 0.4).toFixed(1)} -> ${meanAt(d1, 0.4).toFixed(1)}, ring shown ${ringShown}`,
    meanAt(d1, 0.4) > meanAt(d0, 0.4) + 0.5 && ringShown === 1 ? 'PASS' : 'FAIL'
  );
  log(
    'burn',
    'paints light off where the finger goes',
    `there ${meanAt(d1, 0.55).toFixed(1)} -> ${meanAt(d2, 0.55).toFixed(1)}`,
    meanAt(d2, 0.55) < meanAt(d1, 0.55) - 0.3 ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'erase');
  for (let i = 0; i < 6; i++) await paintAt(0.44, 0.4, 10);
  const d3 = await fresh(p);
  log(
    'erase',
    'rubs out what was painted',
    `there ${meanAt(d2, 0.4).toFixed(1)} -> ${meanAt(d3, 0.4).toFixed(1)} (unpainted ${meanAt(d0, 0.4).toFixed(1)})`,
    meanAt(d3, 0.4) < meanAt(d2, 0.4) - 0.3 ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'strength');
  const vs = await p.locator('#valueLine').textContent();
  await slide(p, 0, 0.9);
  const vs2 = await p.locator('#valueLine').textContent();
  await tapText(p, 'size');
  const vz = await p.locator('#valueLine').textContent();
  await slide(p, 0, 0.2);
  const vz2 = await p.locator('#valueLine').textContent();
  log(
    'size / strength',
    'switch what the slider moves',
    `${vs} -> ${vs2}; ${vz} -> ${vz2}`,
    /strength/.test(vs) && vs !== vs2 && /size/.test(vz) && vz !== vz2 ? 'PASS' : 'FAIL'
  );
  cuts.push(await cutNow(p));
  await tapText(p, 'clear');
  await tapText(p, 'sure?');
  await p.waitForTimeout(600);
  const d4 = await fresh(p),
    gone = await p.evaluate(() => !HXA.Adjust.painted());
  log(
    'clear',
    'asks once more, then every stroke is gone',
    `no strokes ${gone}, picture vs unpainted ${diff(d4, d0).toFixed(2)}`,
    gone && diff(d4, d0) < 0.05 ? 'PASS' : 'FAIL'
  );

  // the frame
  await tapText(p, 'frame');
  await p.waitForTimeout(900);
  const fr = await p.evaluate(() => [
    HXA.Light.L.plate,
    HXA.Light.L.deckTop,
    document.querySelectorAll('#over .cropLines').length,
    HXA.Frame.aspect(true)
  ]);
  const cv = await p.evaluate(() => [document.getElementById('plate').width, document.getElementById('plate').height]);
  log(
    'frame',
    'the whole photo above the deck, the crop dashed on it with a thirds grid',
    `photo bottom ${(fr[0].y + fr[0].h).toFixed(0)} / deck ${fr[1].toFixed(0)}, crop lines ${fr[2]}, shape ${(cv[0] / cv[1]).toFixed(3)} vs ${fr[3].toFixed(3)}`,
    fr[0].y + fr[0].h <= fr[1] && fr[2] === 1 && Math.abs(cv[0] / cv[1] - fr[3]) < 0.01 ? 'PASS' : 'FAIL'
  );
  await tapText(p, '1:1');
  const sq = await p.evaluate(() => HXA.Frame.size(false));
  log(
    'crop shape: 1:1',
    'the crop becomes square',
    `${Math.round(sq.w)} × ${Math.round(sq.h)}`,
    Math.abs(sq.w / sq.h - 1) < 0.01 ? 'PASS' : 'FAIL'
  );
  const rects = [];
  for (const r of ['free', 'original', '4:5', '9:16']) {
    await tapText(p, r);
    const z = await p.evaluate(() => HXA.Frame.size(false));
    rects.push(`${r} ${(z.w / z.h).toFixed(3)}`);
  }
  const photoAr = await p.evaluate(() => HXA.Plates.state.plates[0].W / HXA.Plates.state.plates[0].H);
  const rOk = rects.every(r => {
    const [n, v] = r.split(' '),
      want = n === '4:5' ? 0.8 : n === '9:16' ? 0.5625 : photoAr;
    return Math.abs(parseFloat(v) - want) < 0.01;
  });
  log(
    'crop shape: free / original / 4:5 / 9:16',
    'each sets its shape (free and original start as the photo)',
    rects.join(', '),
    rOk ? 'PASS' : 'FAIL'
  );
  // a corner dragged in, then the middle dragged
  const cornerDrag = async (fx, fy, dx, dy) => {
    const P0 = await p.evaluate(() => HXA.Light.L.plate);
    const x0 = (P0.x + P0.w * fx) * k,
      y0 = (P0.y + P0.h * fy) * k;
    await p.mouse.move(x0, y0);
    await p.mouse.down();
    for (let i = 1; i <= 6; i++) await p.mouse.move(x0 + (dx * k * i) / 6, y0 + (dy * k * i) / 6);
    await p.mouse.up();
    await settle(p);
  };
  await tapText(p, 'free');
  const cA = await p.evaluate(() => ({ ...HXA.Plates.state.frame.crop }));
  await cornerDrag(0.002, 0.002, 40, 50);
  const cB = await p.evaluate(() => ({ ...HXA.Plates.state.frame.crop }));
  await cornerDrag(0.5, 0.5, -20, -20);
  const cC = await p.evaluate(() => ({ ...HXA.Plates.state.frame.crop }));
  log(
    'drag a crop corner, then its middle',
    'the corner sizes the crop from the opposite corner; the middle moves it',
    `w ${cA.w.toFixed(2)} -> ${cB.w.toFixed(2)}, x ${cB.x.toFixed(3)} -> ${cC.x.toFixed(3)}`,
    cB.w < cA.w - 0.05 && cB.x > 0.05 && cC.x < cB.x && Math.abs(cC.w - cB.w) < 1e-6 ? 'PASS' : 'FAIL'
  );
  await shot('23_adjust_frame');
  cuts.push(await cutNow(p));
  // straighten: the photo levels and the crop never shows black
  await tapText(p, 'original');
  await dialPick(p, 'straighten');
  const s0 = await freshPx(p);
  await slide(p, 0, 0.62);
  const s1 = await freshPx(p),
    st1 = await p.evaluate(() => [
      HXA.Plates.state.frame.angle,
      HXA.Frame.fits(HXA.Plates.state.frame.crop),
      HXA.Plates.state.frame.crop.w
    ]);
  log(
    'straighten',
    'levels the photo; the crop zooms in so no black corner shows',
    `angle ${st1[0]}°, crop holds only picture ${st1[1]}, crop width ${st1[2].toFixed(3)}, ${(share(s0, s1) * 100).toFixed(0)}% of pixels moved`,
    Math.abs(st1[0]) > 5 && st1[1] && st1[2] < 0.99 && share(s0, s1) > 0.05 ? 'PASS' : 'FAIL'
  );
  await slide(p, 0, 0.5);
  const lv = await p.evaluate(() => [HXA.Plates.state.frame.angle, HXA.Plates.state.frame.crop.w, HXA.Plates.state.frame.crop.h]);
  log(
    'straighten back to level',
    'the crop grows back to the whole photo',
    `angle ${lv[0]}°, crop ${lv[1].toFixed(3)} × ${lv[2].toFixed(3)}`,
    lv[0] === 0 && lv[1] > 0.999 && lv[2] > 0.999 ? 'PASS' : 'FAIL'
  );
  await slide(p, 0, 0.62);
  // rotate and flip
  const r0 = await p.evaluate(() => HXA.Frame.aspect(true));
  await tapText(p, 'rotate ↻');
  await p.waitForTimeout(700);
  const r1 = await p.evaluate(() => [HXA.Frame.aspect(true), HXA.Plates.state.frame.rot]);
  log(
    'rotate ↻',
    'a quarter turn: the photo stands on its side',
    `shape ${r0.toFixed(3)} -> ${r1[0].toFixed(3)}, turn ${r1[1]}`,
    Math.abs(r1[0] - 1 / r0) < 0.01 && r1[1] === 1 ? 'PASS' : 'FAIL'
  );
  const a0 = await p.evaluate(() => HXA.Plates.state.frame.angle);
  const f0 = await freshPx(p);
  await tapText(p, 'flip ⇋');
  await p.waitForTimeout(700);
  const f1 = await freshPx(p),
    fl = await p.evaluate(() => HXA.Plates.state.frame.flip),
    a1 = await p.evaluate(() => HXA.Plates.state.frame.angle);
  log(
    'flip a levelled photo',
    'the mirror keeps it level: the level turns the other way',
    `${a0}° -> ${a1}°`,
    a1 === -a0 && a0 !== 0 ? 'PASS' : 'FAIL'
  );
  log(
    'flip ⇋',
    'mirrors it left to right',
    `mirrored ${fl}, ${(share(f0, f1) * 100).toFixed(0)}% of pixels moved`,
    fl && share(f0, f1) > 0.05 ? 'PASS' : 'FAIL'
  );
  await dialPick(p, 'rotate');
  cuts.push(await cutNow(p));
  await dialPick(p, 'flip');
  cuts.push(await cutNow(p));
  await dialPick(p, 'crop');
  cuts.push(await cutNow(p));
  // leaving the frame shows the crop; the save matches the screen with the frame and adjust on
  await tapText(p, 'light');
  await dialPick(p, 'exposure');
  await slide(p, 0, 0.7);
  await p.waitForTimeout(800);
  const out = await p.evaluate(() => [
    document.getElementById('plate').width / document.getElementById('plate').height,
    HXA.Frame.aspect(false)
  ]);
  log(
    'leave the frame',
    'the crop is what shows',
    `shown ${out[0].toFixed(3)}, crop ${out[1].toFixed(3)}`,
    Math.abs(out[0] - out[1]) < 0.01 ? 'PASS' : 'FAIL'
  );
  await shot('24_framed');
  const m = await saveMatch(p);
  log(
    'the saved file matches the screen (frame + adjust)',
    'cropped, levelled, turned, mirrored and adjusted the same, same way up',
    `mean difference ${m[0].toFixed(2)} (turned over ${m[1].toFixed(1)})`,
    m[0] < 4 && m[1] > m[0] * 2 ? 'PASS' : 'FAIL'
  );
  await p.locator('#save').click();
  await settle(p);
  const asks = await p.locator('#beam .deckRow.actions .word').allTextContents();
  await tapText(p, 'apply and save');
  log(
    'save with changes waiting',
    'asks: apply and save, save without, stay; apply and save opens the save',
    `${asks.join(' · ')}; ${await p.evaluate(() => HXA.Plates.state.mode)}`,
    asks.join() === 'apply and save,save without,stay' && (await p.evaluate(() => HXA.Plates.state.mode)) === 'save' ? 'PASS' : 'FAIL'
  );
  const so = await p.evaluate(() => {
    HXA.Plates.state.dest = 'roll'; // the full-size save (the instagram one is a fixed 1080 wide)
    return [HXA.Export.outSize(), HXA.Frame.size(false)];
  });
  log(
    'save after framing',
    'the save starts from the framed picture (its post / story guide sits on the crop)',
    `post ${so[0].w} × ${so[0].h} from a ${Math.round(so[1].w)} × ${Math.round(so[1].h)} crop`,
    so[0].w <= so[1].w + 1 && so[0].h <= so[1].h + 1 && Math.abs(so[0].w / so[0].h - 0.8) < 0.01 ? 'PASS' : 'FAIL'
  );
  // a mask on a layer stays on the photo through the turn
  await p.locator('#sec-adjust').click();
  await settle(p);
  await tapText(p, 'frame');
  await tapText(p, 'reset frame');
  await tapText(p, 'sure?');
  await p.waitForTimeout(600);
  const ident = await p.evaluate(() => HXA.Frame.isIdentity());
  log('reset frame', 'asks once more, then the photo as it came', `as it came ${ident}`, ident ? 'PASS' : 'FAIL');
  await tapText(p, 'light');
  await tapText(p, 'reset all');
  await tapText(p, 'sure?');
  const bad = cuts.filter(c => c.cut.length || c.out || c.above);
  log(
    'adjust reads whole',
    'every word whole, every hint inside the beam, every control inside the deck, in every adjust state',
    bad.length ? bad.map(c => JSON.stringify(c)).join(' ') : `${cuts.length} states clean`,
    bad.length ? 'FAIL' : 'PASS'
  );
}

async function looks(p, shot) {
  p.on('dialog', d => d.accept('mine'));
  await p.evaluate(() => {
    try {
      localStorage.removeItem('hxa.yours');
    } catch {
      /* none */
    }
    HXA.Plates.state.yours = [];
  });
  await p.locator('#sec-looks').click();
  await p.waitForTimeout(1500);
  const names = await p.locator('#beam .pick .name').allTextContents();
  const distinct = await p.evaluate(() => {
    const cs = [...document.querySelectorAll('#beam .pick canvas')].slice(0, 7).map(c => c.toDataURL());
    return new Set(cs).size;
  });
  log(
    'looks',
    'a pick for every look (your photo with it), + save yours at the end',
    `${names.join(', ')}; ${distinct} distinct previews`,
    names.join() === 'none,neon,film,silver,dusk,mono,THEE,+ save yours' && distinct === 7 ? 'PASS' : 'FAIL'
  );
  const c0 = await cutNow(p);
  const before = await freshPx(p),
    bPic = await fresh(p),
    stBefore = await p.evaluate(() => JSON.stringify([HXA.Plates.state.adj, HXA.Plates.state.effects]));
  const tryOne = async n => {
    await p.locator('#beam .pick', { hasText: n }).first().click();
    await p.waitForTimeout(900);
  };
  await tryOne('neon');
  const t1 = await fresh(p),
    acts = await p.locator('#beam .deckRow.actions .word').allTextContents();
  await shot('25_looks_trying');
  const c1 = await cutNow(p);
  log(
    'tap a look',
    'tried on the picture; apply and cancel right there',
    `picture moved ${diff(bPic, t1).toFixed(1)}; ${acts.join(' · ')}`,
    diff(bPic, t1) > 0.5 && acts[0] === 'apply neon' && acts[1] === 'cancel' ? 'PASS' : 'FAIL'
  );
  await slide(p, 0, 0.005);
  const t0 = await fresh(p);
  await slide(p, 0, 0.99);
  const t2 = await fresh(p);
  log(
    'strength',
    'turns the look down to nothing and back up',
    `0 % vs before ${diff(t0, bPic).toFixed(2)}, 100 % vs before ${diff(t2, bPic).toFixed(1)}`,
    diff(t0, bPic) < 0.3 && diff(t2, bPic) > 0.5 ? 'PASS' : 'FAIL'
  );
  await tryOne('mono');
  const t3 = await fresh(p),
    act2 = await p.locator('#beam .deckRow.actions .word').first().textContent();
  log(
    'tap another look',
    'the trial swaps to it',
    `${act2}, picture moved ${diff(t2, t3).toFixed(1)}`,
    act2 === 'apply mono' && diff(t2, t3) > 0.5 ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'cancel');
  await p.waitForTimeout(700);
  const after = await freshPx(p),
    stAfter = await p.evaluate(() => JSON.stringify([HXA.Plates.state.adj, HXA.Plates.state.effects]));
  log(
    'cancel',
    'everything back exactly as it was',
    `picture same ${changedPx(before, after) === 0}, settings same ${stAfter === stBefore}`,
    changedPx(before, after) === 0 && stAfter === stBefore ? 'PASS' : 'FAIL'
  );
  await tryOne('film');
  await p.locator('#sec-layers').click(); // leave for another section: the picture must redraw itself, no draw is forced
  await p.waitForTimeout(1500);
  const left = await grab(p),
    leftSt = await p.evaluate(() => [HXA.Plates.state.look, JSON.stringify([HXA.Plates.state.adj, HXA.Plates.state.effects])]);
  log(
    'leave while trying',
    'the look is thrown away',
    `trial ${leftSt[0]}, picture same ${changedPx(before, left) === 0}`,
    leftSt[0] === null && leftSt[1] === stBefore && changedPx(before, left) === 0 ? 'PASS' : 'FAIL'
  );
  await p.locator('#sec-looks').click();
  await p.waitForTimeout(1200);
  await tryOne('THEE');
  await tapText(p, 'apply THEE');
  await p.waitForTimeout(700);
  const kept = await p.evaluate(() => {
    const L = HXA.History.newest('look');
    return [HXA.Plates.state.look, L.recipe.effects.map(e => e.id).join(), L.recipe.adj.contrast];
  });
  log(
    'apply',
    'the look is a line in the history: its adjust and its effects',
    `effects ${kept[1]}, contrast ${kept[2]}, trial ${kept[0]}`,
    kept[0] === null && kept[1] === 'rgbsplit' && kept[2] === 12 ? 'PASS' : 'FAIL'
  );
  await p.locator('#beam .pick', { hasText: '+ save yours' }).click();
  await p.waitForTimeout(1200);
  const sv = await p.evaluate(() => [
      HXA.Plates.state.yours.map(y => y.name).join(),
      localStorage.getItem('hxa.yours') ? 'kept' : 'not kept'
    ]),
    first = await p.locator('#beam .pick .name').nth(1).textContent(), // none leads the strip
    vline = await p.locator('#valueLine').textContent();
  await shot('26_looks_saved');
  const c2 = await cutNow(p);
  log(
    '+ save yours',
    'what you have now becomes a look of your own, first on the strip, kept on this phone',
    `${sv[0]} (${sv[1]}), first pick ${first}, "${vline}"`,
    sv[0] === 'yours 1' && sv[1] === 'kept' && first === 'yours 1' && /saved as yours 1/.test(vline) ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'rename');
  await p.waitForTimeout(500);
  const rn = await p.evaluate(() => HXA.Plates.state.yours[0].name);
  log('rename one of yours', 'names it', rn, rn === 'mine' ? 'PASS' : 'FAIL');
  // yours come back after a reload
  await p.evaluate(() => {
    HXA.Plates.state.yours = [];
  });
  const back = await p.evaluate(() => {
    const v = JSON.parse(localStorage.getItem('hxa.yours'));
    return v.map(y => y.name).join();
  });
  log('yours stay on this phone', 'saved in this browser, read back when HXA opens', `stored: ${back}`, back === 'mine' ? 'PASS' : 'FAIL');
  await p.evaluate(() => {
    HXA.Plates.state.yours = JSON.parse(localStorage.getItem('hxa.yours'));
    HXA.App.changed('rows');
  });
  await hold(p, p.locator('#beam .pick', { hasText: 'mine' }).first());
  const menu = await p.locator('#beam .deckRow.actions .word').allTextContents();
  await tapText(p, 'remove');
  await tapText(p, 'sure?');
  const rm = await p.evaluate(() => HXA.Plates.state.yours.length);
  log(
    'hold one of yours: remove',
    'hold shows rename and remove; remove asks once more',
    `${menu.join(' · ')}; ${rm} left`,
    menu.join() === 'rename,remove' && rm === 0 ? 'PASS' : 'FAIL'
  );
  const bad = [c0, c1, c2].filter(c => c.cut.length || c.out || c.above);
  log(
    'looks reads whole',
    'every word whole, every hint inside, every control inside the deck',
    bad.length ? JSON.stringify(bad) : '3 states clean',
    bad.length ? 'FAIL' : 'PASS'
  );
  // leave HXA as the next checks expect it: no effects added by the look, adjust back
  await p.evaluate(() => {
    while (HXA.History.canUndo()) HXA.App.undoRedo('undo');
    HXA.App.setMode('layers');
  });
}

// a wide photo sits in the middle of its room: the deck no longer covers most of it (his phone, 5 Dec 2026)
async function wide(p, shot) {
  await p.evaluate(() => HXA.App.startOver());
  await p.setInputFiles('#pick', path.join(PLATES, 'colour_base.jpg'));
  await p.waitForTimeout(2500);
  const res = [];
  for (const id of ['layers', 'effects', 'adjust', 'looks']) {
    if (id !== 'layers') await p.locator('#sec-' + id).click();
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => [HXA.Light.L.plate, HXA.Light.L.deckTop]);
    const under = Math.max(0, r[0].y + r[0].h - r[1]) / r[0].h;
    res.push(`${id} ${(under * 100).toFixed(0)}% under the deck`);
  }
  await p.locator('#sec-layers').click();
  await p.waitForTimeout(900);
  await shot('27_wide_photo');
  log(
    'a wide photo (16:9)',
    'sits in the middle of the room, whole, with the deck clear of it (or nearly)',
    res.join(', '),
    res.every(x => parseInt(x.split(' ')[1]) <= 10) ? 'PASS' : 'FAIL'
  );
}

// α0.4: the eight new effects, each option proven on a colour photo; reroll, the centres, bokeh's mask
async function effects04(p, shot) {
  await p.evaluate(() => HXA.App.startOver());
  await p.setInputFiles('#pick', path.join(PLATES, 'colour_top.jpg'));
  await p.waitForTimeout(2500);
  await p.locator('#sec-effects').click();
  await p.waitForTimeout(2500);
  const ids = ['halation', 'grain', 'leak', 'bokeh', 'vignette', 'mono', 'rays', 'glitch'];
  const res = [],
    cuts = [];
  for (const id of ids) {
    await p.locator(`.pick[data-id=${id}]`).click();
    await p.waitForTimeout(600);
    const opts = await p.evaluate(() => [...document.querySelectorAll('.dial .word')].map(w => w.textContent.replace(' •', '')));
    for (const o of opts) {
      await dialPick(p, o);
      // a colour option can keep the red channel the same (orange to pink), so it is read on all three channels
      const hue = o === 'colour' || o === 'tint';
      await slide(p, 0, 0.12);
      const b = hue ? await freshAll(p) : await freshPx(p);
      await slide(p, 0, 0.9);
      const c = hue ? await freshAll(p) : await freshPx(p);
      res.push(`${id}.${o} ${(share(b, c) * 100).toFixed(1)}%`);
      // back to its starting value, so the next option is read from the effect as it opens (a threshold left high
      // would leave nothing for the colour to tint)
      await p.evaluate(k => {
        const e = HXA.Plates.state.effects[HXA.Plates.state.fxSel],
          q = HXA.DB.effects[e.id].p.find(r => HXA.Terms.name(e.id + '.' + r[0]) === k);
        if (q) e.v[q[0]] = q[3];
      }, o);
      if (process.env.ONLY) console.log('  ', id, o, new Date().toISOString().slice(11, 19));
    }
    cuts.push(await cutNow(p));
    if (id === 'glitch') await shot('28_glitch');
    await tapText(p, 'cancel');
    await p.waitForTimeout(400);
  }
  log(
    'every option of the eight new effects',
    'each slider changes the picture (share of pixels changed between its low and high end)',
    res.join(', '),
    res.every(r => parseFloat(r.split(' ')[1]) > 0.1) ? 'PASS' : 'FAIL'
  );
  // glitch: reroll gives another glitch with the same settings
  await p.locator('.pick[data-id=glitch]').click();
  await p.waitForTimeout(600);
  const g0 = await freshPx(p),
    s0 = await p.evaluate(() => HXA.Plates.state.effects[HXA.Plates.state.fxSel].v.seed);
  await tapText(p, 'reroll');
  const g1 = await freshPx(p),
    s1 = await p.evaluate(() => HXA.Plates.state.effects[HXA.Plates.state.fxSel].v.seed);
  log(
    'glitch: reroll',
    'a new random glitch, the same settings',
    `seed ${s0} -> ${s1}, ${(share(g0, g1) * 100).toFixed(0)}% of pixels moved`,
    s0 !== s1 && share(g0, g1) > 0.01 ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'apply glitch');
  // bokeh opens with its mask on and inverted (the oval stays sharp)
  await p.locator('.pick[data-id=bokeh]').click();
  await p.waitForTimeout(600);
  const bm = await p.evaluate(() => {
    const e = HXA.Plates.state.effects[HXA.Plates.state.fxSel];
    return e.mask ? [e.mask.on, e.mask.invert] : null;
  });
  const mw = await p.locator('#beam .deckRow.actions .word').allTextContents();
  log(
    'bokeh: the oval stays sharp',
    'opens with its mask on and inverted',
    `mask ${JSON.stringify(bm)}; row ${mw.join(' · ')}`,
    bm && bm[0] && bm[1] ? 'PASS' : 'FAIL'
  );
  await tapText(p, 'cancel');
  // vignette and light rays: a centre you drag, its ring on the photo
  const centres = [];
  for (const id of ['vignette', 'rays']) {
    await p.locator(`.pick[data-id=${id}]`).click();
    await p.waitForTimeout(600);
    const ring = await p.locator('#over circle').count(),
      c0 = await p.evaluate(() => ({ ...HXA.Plates.state.effects[HXA.Plates.state.fxSel].centre })),
      a = await freshPx(p);
    await drag(p, '#touch', 50, -40);
    const c1 = await p.evaluate(() => ({ ...HXA.Plates.state.effects[HXA.Plates.state.fxSel].centre })),
      b = await freshPx(p);
    centres.push(
      `${id}: ring ${ring}, centre ${c0.x.toFixed(2)},${c0.y.toFixed(2)} -> ${c1.x.toFixed(2)},${c1.y.toFixed(2)}, ${(share(a, b) * 100).toFixed(0)}% moved`
    );
    await tapText(p, 'cancel');
  }
  log(
    'vignette / light rays: drag the centre',
    'a ring on the photo; dragging it moves the effect',
    centres.join('; '),
    centres.every(c => /ring [1-9]/.test(c) && !/-> 0\.50,0\.45/.test(c) && parseInt(c.split(', ').pop()) > 0) ? 'PASS' : 'FAIL'
  );
  // the save is the screen with the new effects on
  for (const id of ['grain', 'halation', 'vignette']) {
    await p.locator(`.pick[data-id=${id}]`).click();
    await p.waitForTimeout(500);
    await tapText(p, 'apply');
  }
  await shot('29_effects04');
  const m = await saveMatch(p);
  log(
    'the saved file matches the screen (glitch, grain, halation, vignette)',
    'the same picture, the same way up, the same glitch roll',
    `mean difference ${m[0].toFixed(2)} (turned over ${m[1].toFixed(1)})`,
    m[0] < 4 && m[1] > m[0] * 2 ? 'PASS' : 'FAIL'
  );
  const bad = cuts.filter(c => c.cut.length || c.out || c.above);
  log(
    'the new effects read whole',
    'every word whole, every hint inside, every control inside the deck',
    bad.length ? JSON.stringify(bad) : `${cuts.length} states clean`,
    bad.length ? 'FAIL' : 'PASS'
  );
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
