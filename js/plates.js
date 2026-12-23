/* HXA · plates (the layers)
 * Contents:
 *   1. the state: the layers, the effects, what is selected, the mask on each
 *   2. loading a photo: decode, keep the original file for saving, a working copy for the screen
 *   3. the beam colour: the light read from the base photo, and the lamp colours made from it
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB;

  // ── 1. the state ────────────────────────────────────────────────

  const state = {
    plates: [], // the layers, bottom first: plates[0] is the photo, the frame everything sits on
    sel: 0, // the selected layer
    effects: [], // first to last, in the order the light passes through
    fxSel: 0, // the selected effect
    trial: null, // an effect or a mask being tried: kept only by apply
    mode: 'closed', // closed | layers | effects | mask | save | adjust | looks
    maskOf: 'layer', // whose mask is open: 'layer' or 'effect'
    shutterParam: 'feather',
    ratio: 'post',
    crop: { x: 0.5, y: 0.5 }, // where the post/story frame sits on the photo (its centre, frame units)
    dest: 'roll',
    colour: null,
    // adjust (α0.3): live values, the group and option on the dial, the grading tone, the brush, the frame
    adj: freshAdjust(),
    adjGroup: 'light',
    adjParam: { light: 'exposure', colour: 'warmth', detail: 'clarity', frame: 'crop', retouch: 'blemish' },
    tone: 'shadows',
    brush: { mode: 'dodge', param: 'size', size: DB.brush.size[2], strength: DB.brush.strength[2] },
    frame: freshFrame(),
    retouch: freshRetouch(), // α0.6: the strokes waiting for apply, and each tool's brush
    comparing: false, // hold to compare: the picture without adjust, for a moment
    // looks (α0.3): the ones he saved, and a look being tried (kept only by apply)
    yours: [],
    look: null,
    // the history (α0.5): every apply is a line, in his order; 'at' lines are done, the rest wait for redo
    lines: [],
    at: 0,
    hrev: 0,
    view: { z: 1, cx: 0.5, cy: 0.5 } // α0.5: the zoom, a view only (never in the save)
  };

  // every adjust option at its default; grading: each tone a hue and an amount (0 = none)
  function freshAdjust() {
    const a = {};
    ['light', 'colour', 'detail'].forEach(g =>
      DB.adjust[g].forEach(([id, , , d, unit]) => {
        if (unit === 'x' || unit === 'ev') a[id] = d;
      })
    );
    a.grade = {};
    DB.adjust.tones.forEach(t => (a.grade[t] = { h: t === 'shadows' ? 200 : t === 'midtones' ? 30 : 40, a: 0 }));
    return a;
  }

  // retouch as it opens: no strokes, every tool at its starting size and strength (α0.6)
  // ops: the strokes, in order; gone: what undo took back (each step a list of strokes); over: they were painted on top
  // of what was waiting in light, colour or detail; src: where stamp copies from; how: what reshape does
  function freshRetouch() {
    const set = {};
    for (const k in DB.retouch.tools) set[k] = { size: DB.retouch.tools[k].size[2], strength: DB.retouch.tools[k].strength[2] };
    return { ops: [], gone: [], over: false, src: null, picking: false, how: 'push', param: 'size', set };
  }

  // the frame as it came: no turn, no mirror, level, the whole picture
  function freshFrame() {
    return {
      rot: 0,
      flip: false,
      angle: 0,
      pv: 0,
      ph: 0,
      crop: { x: 0, y: 0, w: 1, h: 1 },
      base: { x: 0, y: 0, w: 1, h: 1 },
      ratio: 'original'
    };
  }

  function newMask() {
    const s = DB.shutter;
    return { on: true, cx: s.cx, cy: s.cy, size: s.size, feather: s.featherAt1080, invert: false };
  }

  let uids = 0; // every layer its own number, so the history's bake knows which layer is which (α0.5)
  function addPlate(p) {
    p.uid = ++uids;
    p.key = p.key || HXA.Keep.newKey(); // its name in the kept bench (keep.js)
    p.blend = state.plates.length ? 'screen' : 'normal'; // his layer method: what goes on top is light on black
    p.opacity = 1;
    p.scale = 1;
    p.move = { x: 0, y: 0 };
    p.mask = null;
    p.hidden = false;
    p.name = p.name || nextName();
    state.plates.push(p);
    state.sel = state.plates.length - 1;
    if (state.plates.length === 1) state.colour = beamColour(p.work);
  }

  // the first picture is 'photo'; the rest layer 2, layer 3 … the first number not in use; he can rename any of them
  function nextName() {
    if (!state.plates.length) return 'photo';
    for (let n = 2; ; n++) if (!state.plates.some(p => p.name === 'layer ' + n)) return 'layer ' + n;
  }

  function removePlate(i) {
    const p = state.plates[i];
    if (!p) return;
    if (p.tex && HXA.Compositor) HXA.Compositor.forget(p);
    state.plates.splice(i, 1);
    state.sel = Math.max(0, Math.min(state.sel, state.plates.length - 1));
    if (i === 0 && state.plates.length) asBase(state.plates[0]);
  }

  // the base is the frame: the stack draws it unmoved, unsized and unblended, but the plate keeps its own settings,
  // so a plate that passes through the base comes back up as it was
  function asBase(p) {
    state.colour = beamColour(p.work);
  }

  function movePlate(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= state.plates.length) return;
    const a = state.plates;
    [a[i], a[j]] = [a[j], a[i]];
    if (i === 0 || j === 0) asBase(a[0]);
    state.sel = j;
  }

  // ── 2. loading a photo ──────────────────────────────────────────

  // a photo file decoded upright; older WebKit refuses the orientation option, so it is asked for and dropped if refused
  async function decode(file) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      return createImageBitmap(file);
    }
  }

  // a File from the picker into a plate: the original stays for saving at full size
  async function load(file) {
    const bmp = await decode(file);
    const W = bmp.width,
      H = bmp.height;
    const k = Math.min(1, DB.limits.workLongEdge / Math.max(W, H));
    const work = document.createElement('canvas');
    work.width = Math.round(W * k);
    work.height = Math.round(H * k);
    work.getContext('2d').drawImage(bmp, 0, 0, work.width, work.height);
    bmp.close();
    return { file, W, H, work, seeThrough: hasHoles(work) };
  }

  // whether the picture has see-through places (a cut-out PNG): under everything they come out black
  function hasHoles(cv) {
    const s = document.createElement('canvas');
    s.width = s.height = 48;
    const g = s.getContext('2d');
    g.drawImage(cv, 0, 0, 48, 48);
    const d = g.getImageData(0, 0, 48, 48).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 200) return true;
    return false;
  }

  // ── 3. the beam colour ──────────────────────────────────────────

  // the brightest tenth of the photo, averaged; a colourless photo gives the cool baby-blue beam
  function beamColour(cv) {
    const s = document.createElement('canvas');
    s.width = 64;
    s.height = Math.max(1, Math.round((64 * cv.height) / cv.width));
    const g = s.getContext('2d');
    g.drawImage(cv, 0, 0, s.width, s.height);
    const d = g.getImageData(0, 0, s.width, s.height).data;
    const px = [];
    for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2], d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722]);
    px.sort((a, b) => b[3] - a[3]);
    const top = px.slice(0, Math.max(1, Math.floor(px.length / 10)));
    const m = [0, 1, 2].map(c => top.reduce((t, p) => t + p[c], 0) / top.length);
    return lamps(m);
  }

  // from the read light: the beam, the lit lamp core and the lamp switched off
  function lamps(rgb) {
    const [h, s] = hsl(rgb);
    const beam = s < 0.12 ? DB.beamCool : fromHsl(h, Math.min(1, Math.max(0.65, s * 1.6)), 0.66);
    const core = beam.map(c => Math.round(c + (255 - c) * 0.72));
    const off = liftToContrast(
      beam.map(c => c * 0.55),
      4.6
    );
    return { beam, core, off };
  }

  function hsl([r, g, b]) {
    r /= 255;
    g /= 255;
    b /= 255;
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b),
      l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn,
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h / 6, s, l];
  }

  function fromHsl(h, s, l) {
    const f = n => {
      const k = (n + h * 12) % 12,
        a = s * Math.min(l, 1 - l);
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    };
    return [f(0), f(8), f(4)];
  }

  // a lamp switched off keeps its colour, but always reads against the dark field
  function liftToContrast(rgb, ratio, over) {
    const lum = c => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    const L = p => 0.2126 * lum(p[0]) + 0.7152 * lum(p[1]) + 0.0722 * lum(p[2]);
    const field = over || 0.0025; // the light behind it (the bench's black when nothing is said)
    let p = rgb.slice();
    for (let i = 0; i < 40 && (L(p) + 0.05) / (field + 0.05) < ratio; i++) p = p.map(c => Math.min(255, c * 1.06 + 2));
    return p.map(Math.round);
  }

  HXA.Plates = {
    state,
    freshAdjust,
    freshFrame,
    freshRetouch,
    decode,
    addPlate,
    removePlate,
    movePlate,
    load,
    newMask,
    beamColour,
    lamps,
    liftToContrast
  };
})();
