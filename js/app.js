/* HXA · app
 * Contents:
 *   1. start: the graphics chip, the layout, the buttons (the X, the four sections, guide, back, save)
 *   2. redraw: what changes when something changes (picture, light, rows, overlay)
 *   3. layers: load, add, select, blend, opacity, up / down / hide / remove
 *   3b. effects: the picks (previews), add, select, options, earlier / later / hide / remove
 *   4. the mask, on a layer or on an effect
 *   5. save: the ratio, the destination, make and share
 *   6. back and start over
 *   7. adjust (α0.3): groups, options, live values, compare, dodge & burn, grading, the frame
 *   8. looks (α0.3): the recipes, tried first; strength; apply / cancel; yours saved on this phone
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates,
    Li = HXA.Light,
    $ = id => document.getElementById(id);
  let backArmed = 0,
    busy = false,
    lastSection = 'layers',
    hiddenFrom = null, // (α0.4.1a) the mode the deck was hidden from, so it comes back exactly there, trial and all
    shots = null, // the picks' previews, made when the effects open
    lookShotsCache = null, // the looks' previews, made when the looks open
    shape = '', // the photo's place on screen last laid out (framing, above the deck, its shape)
    homeShown = null;
  const YOURS = 'hxa.yours'; // whether the bench is showing a photo (the home scene draws when it is not)
  // which section's word is lit for each mode
  const SECTION = { layers: 'layers', effects: 'effects', save: null, adjust: 'adjust', looks: 'looks' };

  // ── 1. start ────────────────────────────────────────────────────

  function start() {
    if (!HXA.Compositor.init($('plate'))) {
      $('empty').innerHTML = '<p class="lit">this browser has no WebGL2</p><p class="off">HXA needs it to draw your plates</p>';
      return;
    }
    HXA.Beam.onPress($('x'), tapX, () => HXA.Guide.open());
    sectionButtons();
    $('guideBtn').addEventListener('click', () => HXA.Guide.open());
    $('save').addEventListener('click', () => {
      if (!P.state.plates.length) return;
      // something still being tried: save asks first (his pick, 20 Dec 2026)
      if (pendingName()) return askSave();
      setMode('save');
    });
    $('zoomBtn').addEventListener('click', () => HXA.Touch.fitWhole());
    $('undo').addEventListener('click', () => undoRedo('undo'));
    $('redo').addEventListener('click', () => undoRedo('redo'));
    $('back').addEventListener('click', back);
    $('pick').addEventListener('change', e => loadFiles(e.target.files, true));
    $('add').addEventListener('change', e => loadFiles(e.target.files, false));
    HXA.Touch.init();
    loadYours();
    raiseBySwipe();
    window.addEventListener('resize', () => changed('layout'));
    $('plate').addEventListener('webglcontextlost', e => e.preventDefault());
    $('plate').addEventListener('webglcontextrestored', () => HXA.Compositor.restore());
    changed('layout');
  }

  function tapX() {
    if (!P.state.plates.length) {
      $('pick').value = '';
      $('pick').click();
      return;
    }
    setMode(P.state.mode === 'closed' ? reopenTo() : 'closed');
  }

  // where the deck comes back to: the mode it was hidden from (a trial kept on), else the last section
  function reopenTo() {
    return hiddenFrom || lastSection;
  }

  // the deck by hand: a mostly-downward swipe that starts on the deck's bare surface (never on a control) pulls it
  // back into the X; with the deck down, a swipe up from the X's row brings it back (the X and the words do the same)
  function raiseBySwipe() {
    let start = null;
    document.addEventListener('pointerdown', e => {
      const L = Li.L,
        y = e.clientY / L.s,
        open = P.state.mode !== 'closed';
      start = null;
      if (!P.state.plates.length || !$('guide').hidden) return;
      // a press on a control (or on a centre under the deck) belongs to it, never to the pull-down (α0.4.1a: a finger
      // sliding off a slider pulled the deck down and threw the effect away, his report 18 Dec 2026)
      if (open && (e.target.closest(HXA.Touch.CONTROLS) || HXA.Touch.grabbing())) return;
      if (open ? y > L.deckTop && y < L.deckBottom : y > L.xY - 50) start = { x: e.clientX, y: e.clientY, open };
    });
    document.addEventListener('pointerup', e => {
      if (!start) return;
      const dx = Math.abs(e.clientX - start.x) / Li.L.s,
        dy = (e.clientY - start.y) / Li.L.s;
      if (start.open && dy > 50 && dy > dx * 1.5) setMode('closed');
      else if (!start.open && -dy > 36) setMode(reopenTo());
      start = null;
    });
  }

  // the four sections around the X, always there: the one open is lit
  function sectionButtons() {
    const box = $('sections');
    DB.sections.forEach(([id]) => {
      const b = document.createElement('button');
      b.className = 'word off';
      b.id = 'sec-' + id;
      b.textContent = HXA.Terms.name(id);
      b.setAttribute('aria-label', HXA.Terms.name(id) + ': ' + HXA.Terms.hint(id));
      b.addEventListener('click', () => {
        if (!P.state.plates.length) return tapX();
        const st = P.state;
        // the deck hidden from this same section comes back where it was; another section is a new start
        if (st.mode === 'closed' && hiddenFrom && sectionOf(hiddenFrom) === id) return setMode(hiddenFrom);
        setMode(sectionOf(st.mode) === id ? 'closed' : id); // the lit word hides the deck, from a mask too
      });
      box.appendChild(b);
    });
  }

  function sectionOf(mode) {
    if (mode === 'mask') return P.state.maskOf === 'layer' ? 'layers' : 'effects';
    return SECTION[mode] || null;
  }

  // ── 2. redraw ───────────────────────────────────────────────────

  // what: 'layout' | 'picture' | 'rows' | 'crop'
  function changed(what) {
    const st = P.state;
    $('turn').hidden = window.innerWidth <= window.innerHeight;
    if (what === 'layout') {
      Li.layout();
      sizeCanvas();
      homeShown = null;
    }
    // the photo moves when framing starts or ends, when a tool stands it above the deck, or when the crop's shape
    // changes: then it is laid out again (and its canvas sized to it)
    const F = HXA.Frame,
      now = st.plates.length ? [F.framing(), F.above(), st.mode === 'adjust' ? 'a' : st.mode, F.aspect(F.framing()).toFixed(4)].join() : '';
    if (now !== shape && what !== 'layout' && st.plates.length) {
      Li.layout();
      sizeCanvas();
      HXA.Compositor.request(); // a resized canvas is blank until drawn
    }
    shape = now;
    Li.applyColour();
    Li.setDeck(st.mode);
    HXA.Beam.build(st.mode);
    Li.drawLight(st.mode !== 'closed');
    HXA.Touch.drawOver(st.mode);
    HXA.Touch.placeTouch();
    chrome();
    if (what !== 'rows' && what !== 'crop') HXA.Compositor.request();
  }

  // the photo canvas at the phone's real pixel density, so the plate is sharp
  function sizeCanvas() {
    const p = Li.L.plate,
      c = $('plate'),
      dpr = Math.min(window.devicePixelRatio || 1, 3);
    Object.assign(c.style, { left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px' });
    c.width = Math.max(1, Math.round(p.w * Li.L.s * dpr));
    c.height = Math.max(1, Math.round(p.h * Li.L.s * dpr));
  }

  // the X, the sections, guide / back / save and the empty bench: lit when in use, off when not
  function chrome() {
    const st = P.state,
      L = Li.L,
      B = 'rgb(' + (st.colour || P.lamps(DB.beamCool)).beam.join(',') + ')';
    const has = st.plates.length > 0;
    const x = $('x');
    x.style.left = L.xC - 22 + 'px';
    x.style.top = L.xY - 22 + 'px';
    x.innerHTML = Li.xGlyph(B);
    x.classList.toggle('idle', st.mode === 'closed');
    // H · X · A: the two marks sit in the gaps between the X and the section words beside it
    [
      ['markH', -35],
      ['markA', 35]
    ].forEach(([id, dx]) => {
      const m = $(id);
      m.style.left = L.xC + dx + 'px';
      m.style.top = L.xY - 22 + 'px';
    });
    const sec = sectionOf(st.mode);
    DB.sections.forEach(([id, sx]) => {
      const b = $('sec-' + id);
      b.hidden = !has;
      b.className = 'word section ' + (sec === id ? 'lit' : 'off');
      b.style.left = sx - 40 + 'px';
      b.style.top = L.xY - 22 + 'px';
    });
    $('guideBtn').style.top = L.topY + 'px';
    $('guideBtn').className = 'word top ' + (has ? 'off' : 'lit');
    $('back').style.top = L.topY + 'px';
    $('back').style.left = '12px';
    $('save').style.top = L.topY + 'px';
    $('save').style.right = '12px';
    $('back').hidden = $('save').hidden = !has;
    // undo · redo either side of guide, each with how many lines it can walk (α0.5); back's 'start over?' takes the room
    [
      ['undo', HXA.History.canUndo(), 'right', 402 - 152],
      ['redo', HXA.History.canRedo(), 'left', 250]
    ].forEach(([id, n, side, at]) => {
      const b = $(id);
      b.hidden = !has || (id === 'undo' && !!backArmed);
      b.style.top = L.topY + 'px';
      b.style[side] = at + 'px';
      b.textContent = id + ' ' + n;
      b.disabled = !n;
      b.className = 'word top off' + (n ? '' : ' dim');
      b.setAttribute('aria-label', (id === 'undo' ? 'Undo: take back the last line, ' : 'Redo: bring back a line, ') + n + ' to go');
    });
    $('back').className = 'word top ' + (backArmed ? 'lit' : 'off');
    $('back').textContent = backArmed ? 'start over?' : 'back';
    $('save').className = 'word top ' + (st.mode === 'save' ? 'lit' : 'off');
    $('empty').hidden = has;
    $('empty').style.top = L.xY - 110 + 'px';
    if (has !== homeShown) {
      homeShown = has;
      HXA.Home.show(!has);
    }
    $('plate').style.visibility = has ? 'visible' : 'hidden';
    $('busy').style.top = L.xY - 60 + 'px';
  }

  function setMode(m) {
    const st = P.state,
      was = st.mode;
    if (!st.plates.length) return;
    // hiding the deck (pulled down or the X) throws nothing away: the trial or the look stays on the picture and
    // the deck comes back to it (his ruling, 18 Dec 2026, α0.4.1a); only cancel, back or another section drops it
    const hiding = m === 'closed',
      from = was === 'closed' ? hiddenFrom : was;
    if (!hiding) hiddenFrom = null;
    else if (was !== 'closed') hiddenFrom = pendingName() ? was : null;
    // a trial is kept only by apply: leaving its section throws it away (his ruling, 5 Dec 2026)
    const keeps = hiding || (st.trial && st.trial.kind === 'effect' ? m === 'effects' : m === 'mask');
    if (st.trial && !keeps) dropTrial();
    // adjust's waiting changes stay while he moves between its groups; leaving adjust throws them away (his pick,
    // 20 Dec 2026), like a trial
    if (!hiding && from === 'adjust' && m !== 'adjust') dropAdjust();
    st.asking = false;
    const lookDropped = !!st.look && m !== 'looks' && !hiding;
    if (lookDropped) dropLook();
    if (m === 'looks' && was !== 'looks') lookShotsCache = null;
    if (st.comparing) st.comparing = false;
    if (m !== 'save') HXA.Export.clear();
    if (SECTION[m]) lastSection = SECTION[m];
    if (m === 'effects' && was !== 'effects') shots = null;
    st.mode = m;
    backArmed = 0;
    const redraw = lookDropped || [m, was].some(x => x === 'mask' || x === 'effects' || x === 'adjust');
    changed(redraw ? 'picture' : 'rows');
    if (was === 'closed' && m !== 'closed') bloom();
  }

  // the deck fades up out of the X when the tools open
  function bloom() {
    ['beam', 'deckShade', 'deckLight'].forEach(id => {
      const e = $(id);
      e.classList.remove('rise');
      void e.getBoundingClientRect();
      e.classList.add('rise');
    });
  }

  function note(text) {
    const b = $('busy');
    b.textContent = text;
    b.className = 'busy ' + (text ? 'lit' : 'off');
  }

  // ── 3. layers ───────────────────────────────────────────────────

  // the first picture picked is the photo; any more picked with it go on top as layers (screen)
  async function loadFiles(list, asBase) {
    const files = [...(list || [])];
    if (!files.length) return;
    note('loading');
    if (!P.state.plates.length) freshPicture();
    try {
      // no cap on layers (his ruling, 19 Dec 2026): the four-layer limit went with the four-effect one
      for (const f of files) P.addPlate(await P.load(f));
      note('');
    } catch {
      note('could not open that picture');
    }
    if (asBase || P.state.mode === 'closed') P.state.mode = 'layers';
    changed('layout');
    if (asBase) bloom();
  }

  function addPlates() {
    $('add').value = '';
    $('add').click();
  }

  // a layer without a mask has nothing to show in the mask rows, so selecting it returns to the layers
  function select(i) {
    const st = P.state;
    if (st.trial) dropTrial();
    st.sel = i;
    if (st.mode === 'mask' && st.maskOf === 'layer' && !st.plates[i].mask) st.mode = 'layers';
    changed(st.mode === 'mask' ? 'picture' : 'rows');
  }

  function setBlend(b) {
    P.state.plates[P.state.sel].blend = b;
    changed('picture');
  }

  function setOpacity(v) {
    P.state.plates[P.state.sel].opacity = v;
    const line = $('valueLine');
    if (line) line.textContent = 'opacity ' + Math.round(v * 100) + ' %';
    HXA.Compositor.request();
  }

  function plateAction(i, a) {
    const base = P.state.plates[0];
    if (a === 'up') P.movePlate(i, 1);
    else if (a === 'down') P.movePlate(i, -1);
    else if (a === 'hide' || a === 'show') P.state.plates[i].hidden = a === 'hide';
    else if (a === 'remove') {
      P.removePlate(i);
      if (!P.state.plates.length) {
        startOver();
        return;
      }
    }
    // a new photo at the bottom: the frame and the strokes belonged to the old one, so they start again
    if (P.state.plates.length && P.state.plates[0] !== base) {
      P.state.frame = P.freshFrame();
      HXA.Adjust.forgetStrokes();
      HXA.History.forgetPhoto(); // the frame lines and light's strokes were made on the old photo; the rest stays
      lookShotsCache = null;
    }
    HXA.Beam.clearActions();
    changed(a === 'hide' || a === 'show' ? 'picture' : 'layout');
  }

  function rename(i) {
    const p = P.state.plates[i],
      n = window.prompt('Name this layer', p.name);
    if (n && n.trim()) p.name = n.trim().slice(0, 12).toLowerCase();
    HXA.Beam.clearActions();
    changed('rows');
  }

  // ── 3b. effects ─────────────────────────────────────────────────

  // a pick tapped: the effect goes on as a trial (on the picture, every slider live); apply keeps it, cancel or
  // leaving throws it away; another pick tapped while trying swaps the trial
  // α0.5: no cap (the history bakes every applied effect, so the count no longer costs a thing); an effect already
  // applied is tried again with the settings it was last applied with, so 'apply again' is one tap
  function tryEffect(id) {
    const st = P.state;
    if (st.trial) dropTrial();
    const e = startEffect(id);
    e.trial = true;
    st.trial = { kind: 'effect', e, sel: st.fxSel };
    st.effects.push(e);
    st.fxSel = st.effects.length - 1;
    setMode('effects');
    changed('picture');
  }

  // a new effect as a tap tries it: with the settings it was last applied with, if it was
  function startEffect(id) {
    const e = makeEffect(id),
      last = lastApplied(id);
    if (last) Object.assign(e, { v: HXA.History.copy(last.v), param: last.param, centre: { ...last.centre } });
    return e;
  }

  // the settings an effect was last applied with (the newest done line for it), or null
  function lastApplied(id) {
    const d = HXA.History.done();
    for (let i = d.length - 1; i >= 0; i--) if (d[i].kind === 'effect' && d[i].e.id === id) return d[i].e;
    return null;
  }

  // apply: the effect being tried becomes a line in the history with its settings and its mask (α0.5);
  // a mask's apply keeps the mask as it is now and goes back to what it belongs to
  function applyTrial() {
    const st = P.state,
      t = st.trial;
    if (!t) return;
    st.trial = t.under || null;
    if (t.kind === 'effect') {
      const e = HXA.History.copy(t.e);
      delete e.trial;
      HXA.History.add({ kind: 'effect', e });
      st.effects = [];
      st.fxSel = 0;
      shots = null;
      changed('picture');
    } else closeMask();
  }

  // cancel, or leaving without apply: the picture goes back exactly as it was (leaving drops a mask being tried on an
  // effect being tried, and the effect with it)
  function dropTrial() {
    const st = P.state,
      t = st.trial;
    if (!t) return;
    st.trial = null;
    if (t.kind === 'effect') {
      st.effects.splice(st.effects.indexOf(t.e), 1);
      st.fxSel = Math.max(0, Math.min(t.sel, st.effects.length - 1));
    } else {
      t.owner.mask = t.before;
      if (t.under) {
        st.trial = t.under;
        if (st.mode === 'mask') st.mode = 'effects';
        return dropTrial();
      }
      // α0.4.1a: a brand-new mask thrown away has nothing left to show in the mask rows (on α0.4.1 the redraw read the
      // gone mask and stopped with a page error), so the deck steps back to the mask's owner first
      if (st.mode === 'mask') st.mode = sectionOf('mask');
    }
    changed('picture');
  }

  // cancel: a mask goes back to what it was and the deck to its owner (an effect being tried stays tried)
  function cancelTrial() {
    const st = P.state,
      t = st.trial;
    if (t && t.kind === 'mask' && t.under) {
      t.owner.mask = t.before;
      st.trial = t.under;
      return closeMask();
    }
    dropTrial();
    if (t && t.kind === 'mask') closeMask();
  }

  // a new effect; glow starts on your photo's own light, so it shines the moment it lands; then pick any colour
  function makeEffect(id) {
    const e = HXA.FX.make(id);
    if ((id === 'glow' || id === 'rays') && P.state.colour) e.v.colour = hueOf(P.state.colour.beam);
    // bokeh opens with its mask on, inverted: the oval stays sharp, the rest goes soft (his pick, 5 Dec 2026)
    if (DB.effects[id].maskInside) e.mask = Object.assign(P.newMask(), { invert: true });
    if (id === 'glitch') e.v.seed = 1 + Math.floor(Math.random() * 9998);
    if (id === 'vignette') e.centre = { x: 0.5, y: 0.5 }; // the vignette starts on the middle of the picture
    return e;
  }

  // the picks: your layers with each effect, small; an effect already in your stack shows with its own settings
  function previews() {
    if (shots) return shots;
    const st = P.state,
      base = st.plates[0];
    if (!base) return [];
    const w = 108,
      h = Math.max(1, Math.round((w * base.H) / base.W));
    // each with the settings a tap would try it with: being tried, else last applied, else its starting ones
    const list = DB.effectOrder.map(id => {
      const own = st.effects.find(e => e.id === id);
      return own ? { ...own, hidden: false } : startEffect(id);
    });
    shots = HXA.Compositor.previews(list, w, h);
    return shots;
  }

  function hueOf([r, g, b]) {
    const mx = Math.max(r, g, b),
      d = mx - Math.min(r, g, b);
    if (!d) return 0;
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return Math.round(h * 60);
  }

  function setEffectParam(k) {
    P.state.effects[P.state.fxSel].param = k;
    changed('rows');
  }

  // the slider moves one option; the value line follows without rebuilding the beam
  function setEffectValue(k, v) {
    const e = P.state.effects[P.state.fxSel],
      unit = DB.effects[e.id].p.find(q => q[0] === k)[4];
    e.v[k] = unit === 'x' && k === 'echoes' ? Math.round(v) : v;
    const line = $('valueLine');
    if (line) line.textContent = HXA.Beam.shown(e.v[k], unit);
    HXA.Compositor.request();
  }

  // a new random glitch: the same options, another roll
  function reroll() {
    const e = P.state.effects[P.state.fxSel];
    if (!e || e.id !== 'glitch') return;
    let n = e.v.seed;
    while (n === e.v.seed) n = 1 + Math.floor(Math.random() * 9998);
    e.v.seed = n;
    HXA.Compositor.request();
  }

  // ── 4. the mask ─────────────────────────────────────────────────

  // the layer or effect whose mask is open
  function maskOwner() {
    const st = P.state;
    return st.maskOf === 'layer' ? st.plates[st.sel] : st.effects[st.fxSel];
  }

  // α0.5: a mask on an effect is opened while the effect is being tried, so it goes into the history with it; the
  // mask is tried over the effect's trial (under) and its apply / cancel come back to that trial
  function openMask(kind) {
    const st = P.state;
    st.maskOf = kind;
    const o = maskOwner();
    if (!o) return;
    const under = st.trial && st.trial.kind === 'effect' ? st.trial : null;
    st.trial = { kind: 'mask', owner: o, before: o.mask ? { ...o.mask } : null, under };
    if (!o.mask) o.mask = P.newMask();
    setMode('mask');
  }

  // on or off without losing the oval: off, the layer or effect shows everywhere again
  function setMaskOn(on) {
    maskOwner().mask.on = on;
    changed('picture');
  }

  // held: the picture without the mask, for a moment; released: as it was
  let peekWas = null;
  function peekMask(held) {
    const m = maskOwner().mask;
    if (held) {
      peekWas = m.on;
      m.on = false;
    } else if (peekWas !== null) {
      m.on = peekWas;
      peekWas = null;
    }
    HXA.Compositor.request();
  }

  function closeMask() {
    setMode(P.state.maskOf === 'layer' ? 'layers' : 'effects');
  }

  function setShutterParam(n) {
    P.state.shutterParam = n;
    changed('rows');
  }

  function setShutter(k, v) {
    const s = maskOwner().mask;
    s[k] = v;
    const line = $('valueLine');
    if (line) line.textContent = k === 'size' ? Math.round(v * 100) + ' %' : v + ' px';
    HXA.Touch.drawOver('mask');
    HXA.Compositor.request();
  }

  function toggleInvert() {
    const s = maskOwner().mask;
    s.invert = !s.invert;
    changed('picture');
  }

  // remove: the mask goes; a mask on an effect being tried hands the deck back to that trial (review, α0.5)
  function removeShutter() {
    const t = P.state.trial;
    maskOwner().mask = null;
    P.state.trial = t && t.kind === 'mask' ? t.under || null : null;
    closeMask();
  }

  // ── 5. save ─────────────────────────────────────────────────────

  function setRatio(r) {
    if (busy) return;
    P.state.ratio = r;
    P.state.crop = { x: 0.5, y: 0.5 };
    HXA.Export.clear();
    changed('crop');
  }

  // first tap makes the file; the tap after that, on the same destination, opens the share sheet
  async function saveTo(dest) {
    const st = P.state,
      E = HXA.Export;
    if (busy) return;
    if (st.dest === dest && E.isReady()) {
      const r = await E.share();
      HXA.Beam.build(
        'save',
        r === 'shared' ? 'saved' : r === 'downloaded' ? 'downloaded' : r === 'cancelled' ? 'not saved' : 'share refused'
      );
      Li.drawLight(true);
      return;
    }
    st.dest = dest;
    E.clear();
    busy = true;
    try {
      const made = await E.make(step => {
        HXA.Beam.build('save', step);
        Li.drawLight(true);
      });
      // he may have left the save or changed the frame while it was being made: then the file is not his frame
      if (st.mode !== 'save' || made.ratio !== st.ratio || made.cropAt !== JSON.stringify(st.crop)) E.clear();
      else HXA.Beam.build('save', made.note ? 'ready · ' + made.note : null);
    } catch (e) {
      HXA.Beam.build('save', 'could not make it · ' + (e && e.message ? e.message.slice(0, 24) : 'memory'));
    }
    busy = false;
    Li.drawLight(true);
    HXA.Compositor.request();
  }

  // ── 6. back and start over ──────────────────────────────────────

  function back() {
    const st = P.state;
    if (st.mode === 'mask') return cancelTrial();
    // back throws a trial or a tried look away, also one kept on while the deck was hidden (ruling 18 Dec 2026)
    if (st.trial || st.look || adjustWaiting()) {
      if (st.trial) dropTrial();
      if (st.look) cancelLook();
      if (adjustWaiting()) {
        dropAdjust();
        changed('layout');
      }
      hiddenFrom = null;
      if (st.mode === 'closed') return; // the deck is already down: back took the trial off, nothing more
    }
    if (st.mode !== 'closed') {
      setMode('closed');
      return;
    }
    if (backArmed && Date.now() - backArmed < 3000) {
      startOver();
      return;
    }
    backArmed = Date.now();
    chrome();
    setTimeout(() => {
      if (backArmed && Date.now() - backArmed >= 3000) {
        backArmed = 0;
        chrome();
      }
    }, 3100);
  }

  function startOver() {
    while (P.state.plates.length) P.removePlate(P.state.plates.length - 1);
    Object.assign(P.state, { sel: 0, effects: [], fxSel: 0, trial: null, mode: 'closed', colour: null, crop: { x: 0.5, y: 0.5 } });
    freshPicture();
    lastSection = 'layers';
    backArmed = 0;
    HXA.Export.clear();
    const c = $('plate'),
      gl = c.getContext('webgl2');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    changed('layout');
  }

  // a new photo starts clean: adjust, the frame, the strokes, no look being tried (yours stay)
  function freshPicture() {
    const st = P.state;
    st.adj = P.freshAdjust();
    st.frame = P.freshFrame();
    st.look = null;
    st.asking = false;
    st.comparing = false;
    st.view = { z: 1, cx: 0.5, cy: 0.5 };
    HXA.Adjust.forgetStrokes();
    HXA.History.clear();
    lookShotsCache = null;
  }

  // ── 7. adjust ───────────────────────────────────────────────────

  const AD = DB.adjust;
  const optionOf = id => {
    for (const g of AD.groups) {
      const q = AD[g].find(r => r[0] === id);
      if (q) return q;
    }
    return null;
  };

  function setAdjGroup(g) {
    P.state.adjGroup = g;
    P.state.comparing = false;
    changed('picture');
  }

  function setAdjParam(id) {
    P.state.comparing = false;
    P.state.adjParam[P.state.adjGroup] = id;
    changed('picture');
  }

  // whether an option is away from where it started (it wears a dot on the dial)
  function adjChanged(id) {
    const st = P.state,
      f = st.frame;
    const a = HXA.History.frame(); // α0.5: the frame's dot means away from the frame applied last
    if (id === 'dodge') return HXA.Adjust.painted();
    if (id === 'grading') return AD.tones.some(t => st.adj.grade[t].a > 0);
    if (id === 'crop') return JSON.stringify(f.crop) !== JSON.stringify(a.crop) || f.ratio !== a.ratio;
    if (id === 'straighten') return f.angle !== a.angle;
    if (id === 'rotate') return f.rot !== a.rot;
    if (id === 'flip') return f.flip !== a.flip;
    if (id === 'vertical') return (f.pv || 0) !== (a.pv || 0);
    if (id === 'horizontal') return (f.ph || 0) !== (a.ph || 0);
    const q = optionOf(id);
    return !!q && st.adj[id] !== q[3];
  }

  // the slider moves one option, live; the value line follows without rebuilding the deck
  function setAdjValue(k, v) {
    const q = optionOf(k);
    v = q[4] === 'ev' ? Math.round(v * 20) / 20 : Math.round(v);
    P.state.adj[k] = Math.abs(v) < 1e-9 ? 0 : v;
    const line = $('valueLine');
    if (line) line.textContent = HXA.Beam.adjShown(P.state.adj[k], q[4]);
    HXA.Compositor.request();
  }

  function resetAdj(k) {
    P.state.comparing = false;
    P.state.adj[k] = optionOf(k)[3];
    changed('picture');
  }

  function resetAdjAll() {
    const st = P.state;
    st.adj = P.freshAdjust();
    changed('picture');
  }

  // ── 7b. apply per section (α0.5) ────────────────────────────────

  // whether a group of adjust has changes waiting for its apply
  function groupWaiting(g) {
    if (g === 'frame') return JSON.stringify(P.state.frame) !== JSON.stringify(HXA.History.frame());
    return AD[g].some(([id]) => adjChanged(id));
  }
  const adjustWaiting = () => AD.groups.some(groupWaiting);

  // apply a group: its changes become one line in the history and its sliders rest at their start for the next round
  // (his ruling, 18 Dec 2026, replacing adjust-is-live); light keeps the dodge & burn painted with it
  function applyAdjust(g) {
    const st = P.state;
    if (!groupWaiting(g)) return;
    if (g === 'frame') HXA.History.add({ kind: 'frame', frame: HXA.History.copy(st.frame) });
    else {
      const adj = P.freshAdjust(),
        rest = P.freshAdjust();
      AD[g].forEach(([id, , , , unit]) => {
        if (unit === 'grade') AD.tones.forEach(t => (adj.grade[t] = { ...st.adj.grade[t] }));
        else if (unit !== 'brush') adj[id] = st.adj[id];
      });
      const strokes = g === 'light' ? HXA.Adjust.snapshot() : null;
      HXA.History.add({ kind: 'adjust', section: g, adj, strokes });
      AD[g].forEach(([id, , , , unit]) => {
        if (unit === 'grade') AD.tones.forEach(t => (st.adj.grade[t] = rest.grade[t]));
        else if (unit !== 'brush') st.adj[id] = rest[id];
      });
      if (strokes) HXA.Adjust.clearStrokes();
    }
    shots = lookShotsCache = null;
    changed('picture');
  }

  // adjust's waiting changes thrown away: the sliders, the strokes and the frame back to what is applied
  function dropAdjust() {
    const st = P.state;
    if (!adjustWaiting()) return;
    st.adj = P.freshAdjust();
    HXA.Adjust.clearStrokes();
    st.frame = HXA.History.frame();
    HXA.Export.clear();
  }

  // what is being tried and not applied yet, by name (save asks about it), or '' when nothing is
  function pendingName() {
    const st = P.state,
      t = st.trial;
    if (t && t.kind === 'effect') return HXA.Terms.name(t.e.id);
    if (t && t.kind === 'mask') return 'mask';
    if (st.look) return st.look.none ? 'none' : lookList()[st.look.at].name;
    return adjustWaiting() ? 'adjust changes' : '';
  }

  // save while something is still being tried: the deck asks once (apply and save, or save without it)
  function askSave() {
    P.state.asking = pendingName();
    if (P.state.mode === 'closed') {
      hiddenFrom = hiddenFrom || lastSection;
      P.state.mode = hiddenFrom;
      bloom();
    }
    changed('rows');
  }

  // the answer: apply everything waiting (then save), or throw it away (then save), or stay
  function answerSave(a) {
    const st = P.state;
    st.asking = false;
    if (a === 'stay') return changed('rows');
    if (a === 'apply') {
      if (st.trial) applyTrial();
      if (st.trial) applyTrial(); // a mask over an effect: the mask, then the effect
      if (st.look) applyLook();
      AD.groups.forEach(g => groupWaiting(g) && applyAdjust(g));
    }
    setMode('save'); // leaving drops whatever was not applied
  }

  // ── 7c. undo and redo (α0.5) ────────────────────────────────────

  // walk the history one line back or forward; what is being tried stays on top
  function undoRedo(way) {
    const H = HXA.History;
    if (busy) return; // a file being made reads the list as it was asked for (review, α0.5)
    const keepFrame = groupWaiting('frame'); // a frame change waiting in adjust stays on top, like any trial
    if (!(way === 'undo' ? H.undo() : H.redo())) return;
    const st = P.state;
    if (!keepFrame) st.frame = H.frame();
    shots = lookShotsCache = null;
    HXA.Export.clear();
    changed('layout'); // a frame line may have changed where the photo sits
  }

  // hold to compare: the picture without adjust (and without the strokes) while held
  function compare(held) {
    P.state.comparing = !!held;
    HXA.Compositor.request();
  }

  // grading: k is 'h' (the colour, 0..360) or 'a' (how much, 0..100) of the tone in use
  function setGrade(k, v) {
    const st = P.state,
      t = st.tone,
      gr = st.adj.grade[t];
    gr[k] = Math.round(v);
    const line = $('valueLine');
    if (line) line.textContent = t + ' · ' + HXA.Beam.hueName(gr.h).split(' · ')[0] + ' · ' + gr.a + ' %';
    HXA.Compositor.request();
  }

  function setTone(t) {
    P.state.tone = t;
    changed('rows');
  }

  // dodge & burn
  function setBrushMode(m) {
    P.state.brush.mode = m;
    changed('rows');
  }

  function setBrushParam(k) {
    P.state.brush.param = k;
    changed('rows');
  }

  function setBrushValue(v) {
    const b = P.state.brush;
    b[b.param] = Math.round(v);
    const line = $('valueLine');
    if (line) line.textContent = b.param === 'size' ? 'size ' + b.size + ' px' : 'strength ' + b.strength + ' %';
  }

  function clearStrokes() {
    HXA.Adjust.clearStrokes();
    changed('picture');
  }

  // the frame
  function setFrameRatio(r) {
    HXA.Frame.setRatio(r);
    HXA.Export.clear();
    changed('crop');
  }

  function setStraighten(deg) {
    HXA.Frame.setAngle(Math.round(deg * 10) / 10);
    const line = $('valueLine');
    if (line) line.textContent = HXA.Beam.adjShown(P.state.frame.angle, 'deg');
    HXA.Touch.drawOver(P.state.mode);
    HXA.Compositor.request();
  }

  // perspective (α0.5): vertical or horizontal, both ways from the middle; the crop grows in so no empty corner shows
  function setTip(k, v) {
    HXA.Frame.setTip(k, Math.round(v));
    const line = $('valueLine');
    if (line) line.textContent = HXA.Beam.adjShown(Math.round(v), 'x');
    HXA.Touch.drawOver(P.state.mode);
    HXA.Compositor.request();
  }

  function turnFrame() {
    HXA.Frame.turn();
    changed('picture');
  }

  function flipFrame() {
    HXA.Frame.flip();
    changed('picture');
  }

  function resetFrame() {
    P.state.frame = P.freshFrame();
    changed('picture');
  }

  // ── 8. looks ────────────────────────────────────────────────────

  // every look on the strip: yours first (newest first), then the built-in ones
  function lookList() {
    const st = P.state;
    return st.yours
      .map(y => ({ name: y.name, yours: true, recipe: y.recipe, ref: 'yours:' + y.uid }))
      .concat(DB.looks.map(([name, r]) => ({ name, yours: false, recipe: builtIn(r), ref: 'look:' + name })));
  }

  // a built-in look as a recipe: adjust values from the defaults, grading, effects with their options
  function builtIn(r) {
    const adj = P.freshAdjust();
    Object.assign(adj, r.a);
    r.g.forEach(([t, h, a]) => (adj.grade[t] = { h, a }));
    const effects = r.fx.map(([id, v]) => {
      const e = makeEffect(id);
      Object.assign(e.v, v);
      return e;
    });
    return { adj, effects };
  }

  // a recipe at a strength (0..1): every adjust value and grading amount moves toward its default, each effect's
  // own strength option toward nothing
  function atStrength(rc, k) {
    if (rc.steps)
      return {
        steps: rc.steps.map(s =>
          s.kind === 'adjust'
            ? { kind: 'adjust', adj: atStrength({ adj: s.adj, effects: [] }, k).adj }
            : { kind: 'effect', e: atStrength({ adj: P.freshAdjust(), effects: [s.e] }, k).effects[0] }
        )
      };
    const zero = P.freshAdjust(),
      adj = P.freshAdjust();
    Object.keys(zero).forEach(key => {
      if (key !== 'grade') adj[key] = zero[key] + (rc.adj[key] - zero[key]) * k;
    });
    AD.tones.forEach(t => (adj.grade[t] = { h: rc.adj.grade[t].h, a: rc.adj.grade[t].a * k }));
    const effects = rc.effects.map(e => {
      const c = JSON.parse(JSON.stringify(e)),
        sk = DB.strengthOf[c.id];
      delete c.trial;
      // an effect's strength may live in more than one option (glitch: shift, tears and scanlines)
      [].concat(sk || []).forEach(key => (c.v[key] = e.v[key] * k));
      return c;
    });
    return { adj, effects };
  }

  function lookShots() {
    if (lookShotsCache) return lookShotsCache;
    const base = P.state.plates[0];
    if (!base) return [];
    const w = 108,
      h = Math.max(1, Math.round((w * base.H) / base.W));
    // the first is 'none': your picture as the list has it, with no look on top
    lookShotsCache = HXA.Compositor.lookPreviews([null].concat(lookList().map(L => L.recipe)), w, h);
    return lookShotsCache;
  }

  // a look on the strip as the recipe laid on top, at a strength (0..1)
  const lookRecipe = (at, k) => atStrength(lookList()[at].recipe, k);

  // a look tapped: tried on top of everything, at full strength; another look tapped swaps the trial; at = -1 is
  // 'none' (no look on top). α0.5: a look never replaces his adjust or his effects (his ruling, 18 Dec 2026)
  function tryLook(at) {
    const st = P.state;
    if (st.trial) dropTrial();
    st.look = at < 0 ? { none: true } : { at, strength: 1 };
    changed('picture');
  }

  function setLookStrength(k) {
    const st = P.state;
    if (!st.look || st.look.none) return;
    st.look.strength = Math.round(k * 100) / 100;
    const line = $('valueLine');
    if (line) line.textContent = 'strength ' + Math.round(st.look.strength * 100) + ' %';
    HXA.Compositor.request();
  }

  // apply: the look (or none) becomes a line; the newest look line is the one laid on top
  function applyLook() {
    const st = P.state,
      L = st.look;
    if (!L) return;
    st.look = null;
    if (L.none) HXA.History.add({ kind: 'look', none: true });
    else {
      const it = lookList()[L.at];
      HXA.History.add({ kind: 'look', ref: it.ref, name: it.name, recipe: HXA.History.copy(it.recipe), strength: L.strength });
    }
    lookShotsCache = null;
    changed('picture');
  }

  // cancel, or leaving without apply: the look being tried is gone, the one applied (if any) is back on top
  function dropLook() {
    P.state.look = null;
  }

  function cancelLook() {
    dropLook();
    changed('picture');
  }

  // the look applied now (the newest look line), as the strip's index; -1 for none; -2 when the look on top is one of
  // yours that has since been removed (nothing on the strip is lit then; review, α0.5)
  function lookApplied() {
    const n = HXA.History.newest('look');
    if (!n || n.none) return -1;
    const i = lookList().findIndex(L => L.ref === n.ref);
    return i < 0 ? -2 : i;
  }

  // what he has now (adjust and the effects) kept as a look of his own, on this phone
  function saveYours() {
    const st = P.state;
    if (st.yours.length >= DB.limits.yours) {
      HXA.Beam.build('looks', DB.limits.yours + ' of yours for now');
      Li.drawLight(true);
      return;
    }
    // saving while a look is tried keeps it: what is saved is what is on the screen
    if (st.look) applyLook();
    let n = 1;
    while (st.yours.some(y => y.name === 'yours ' + n)) n++;
    // α0.5: yours keeps the history's steps in his order (dodge & burn stay with the photo they were painted on)
    const steps = HXA.History.done()
      .filter(l => l.kind === 'adjust' || l.kind === 'effect')
      .map(l => (l.kind === 'adjust' ? { kind: 'adjust', adj: HXA.History.copy(l.adj) } : { kind: 'effect', e: HXA.History.copy(l.e) }));
    // the look on top goes in last, as its steps, so yours is what the screen shows
    const L = HXA.History.newest('look');
    if (L && !L.none)
      HXA.History.ofRecipe(atStrength(L.recipe, L.strength)).forEach(x =>
        steps.push(x.kind === 'adjust' ? { kind: 'adjust', adj: HXA.History.copy(x.adj) } : { kind: 'effect', e: HXA.History.copy(x.e) })
      );
    st.yours.unshift({ name: 'yours ' + n, recipe: { steps }, uid: newUid() });
    keepYours();
    lookShotsCache = null;
    HXA.Beam.holdLook(0);
    changed('picture');
    HXA.Beam.build('looks', 'saved as yours ' + n);
    Li.drawLight(true);
  }

  function renameYours(i) {
    const y = P.state.yours[i];
    if (!y) return;
    const n = window.prompt('Name this look', y.name);
    if (n && n.trim()) y.name = n.trim().slice(0, 12).toLowerCase();
    keepYours();
    HXA.Beam.holdLook(i);
    changed('rows');
  }

  function removeYours(i) {
    P.state.yours.splice(i, 1);
    keepYours();
    lookShotsCache = null;
    HXA.Beam.clearActions();
    changed('rows');
  }

  // yours live in this browser on this phone (nothing leaves it); a browser that refuses storage just forgets them
  function keepYours() {
    try {
      localStorage.setItem(YOURS, JSON.stringify(P.state.yours));
    } catch {
      /* storage refused: yours last until the page closes */
    }
  }

  // every look of yours its own mark, so the strip knows which one a look line holds even after renames and removals
  const newUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // a saved effect filled in with today's defaults, so every option has a value
  function cleanEffect(e) {
    const d = HXA.FX.make(e.id);
    return Object.assign(d, e, { v: Object.assign(d.v, e.v), trial: undefined });
  }

  // saved steps: only the kinds a recipe holds, adjust values filled in with today's defaults
  function cleanSteps(list) {
    return list
      .filter(x => x && ((x.kind === 'adjust' && x.adj) || (x.kind === 'effect' && x.e && DB.effects[x.e.id])))
      .map(x =>
        x.kind === 'effect' ? { kind: 'effect', e: cleanEffect(x.e) } : { kind: 'adjust', adj: { ...P.freshAdjust(), ...x.adj } }
      );
  }

  function loadYours() {
    try {
      const v = JSON.parse(localStorage.getItem(YOURS) || '[]');
      if (!Array.isArray(v)) return;
      // a look saved by an older build is filled in with today's defaults, so every option has a value
      P.state.yours = v
        .filter(y => y && y.name && y.recipe && ((y.recipe.adj && Array.isArray(y.recipe.effects)) || Array.isArray(y.recipe.steps)))
        .map(y => {
          const uid = String(y.uid || newUid());
          if (y.recipe.steps) return { name: String(y.name).slice(0, 12), recipe: { steps: cleanSteps(y.recipe.steps) }, uid };
          const adj = Object.assign(P.freshAdjust(), y.recipe.adj, { grade: P.freshAdjust().grade });
          AD.tones.forEach(t => {
            const g = y.recipe.adj.grade && y.recipe.adj.grade[t];
            if (g && isFinite(g.h) && isFinite(g.a)) adj.grade[t] = { h: g.h, a: g.a };
          });
          const effects = y.recipe.effects.filter(e => e && DB.effects[e.id]).map(cleanEffect);
          return { name: String(y.name).slice(0, 12), recipe: { adj, effects }, uid };
        });
    } catch {
      P.state.yours = [];
    }
  }

  HXA.App = {
    isBusy: () => busy,
    changed,
    setMode,
    select,
    rename,
    setBlend,
    setOpacity,
    plateAction,
    addPlates,
    startOver,
    previews,
    tryEffect,
    applyTrial,
    cancelTrial,
    setEffectParam,
    setEffectValue,
    reroll,
    maskOwner,
    openMask,
    closeMask,
    setMaskOn,
    peekMask,
    setShutterParam,
    setShutter,
    toggleInvert,
    removeShutter,
    setRatio,
    saveTo,
    setAdjGroup,
    setAdjParam,
    adjChanged,
    setAdjValue,
    resetAdj,
    resetAdjAll,
    compare,
    setGrade,
    setTone,
    setBrushMode,
    setBrushParam,
    setBrushValue,
    clearStrokes,
    setFrameRatio,
    setStraighten,
    setTip,
    turnFrame,
    flipFrame,
    resetFrame,
    lookList,
    lookShots,
    tryLook,
    lookRecipe,
    lookApplied,
    atStrength,
    applyAdjust,
    groupWaiting,
    answerSave,
    pendingName,
    undoRedo,
    setLookStrength,
    applyLook,
    cancelLook,
    saveYours,
    renameYours,
    removeYours
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
