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
 *   9. (α0.5.1) the bench coming back after a reload (keep.js reads it, this puts it on)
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
    loading = false,
    noteTimer = 0,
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
      // α0.5.1: the stage is laid out first (it had no height, so the message was cut off and the screen stayed black)
      Li.layout();
      $('empty').style.top = Li.L.H * 0.4 + 'px';
      $('empty').innerHTML =
        '<p class="lit">this browser cannot draw your photo</p>' +
        '<p class="off">HXA needs WebGL2, the part that draws pictures</p>' +
        '<p class="off">open it in the newest Safari or Chrome</p>';
      ['x', 'markH', 'markA', 'guideBtn', 'back', 'save'].forEach(id => ($(id).hidden = true));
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
    window.addEventListener('storage', e => e.key === YOURS && otherTabSaved());
    document.addEventListener('keydown', escape);
    $('plate').addEventListener('webglcontextlost', e => e.preventDefault());
    $('plate').addEventListener('webglcontextrestored', () => HXA.Compositor.restore());
    changed('layout');
    HXA.Keep.start();
  }

  // Escape steps back, like the word back: out of the guide first, then the mask, the trial, the deck (never as far as
  // starting over)
  function escape(e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (!$('guide').hidden) HXA.Guide.close();
    else if (P.state.asking) answerSave('stay');
    else if (P.state.mode !== 'closed') back();
  }

  function tapX() {
    if (HXA.Keep.waking() || loading) return;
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
    turnWords();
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
    HXA.Keep.soon();
  }

  // wider than tall: a phone is asked to turn; a computer is told what the window has to be (α0.5.1)
  function turnWords() {
    const wide = Li.width() > window.innerHeight,
      computer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    $('turn').hidden = !wide;
    if (!wide) return;
    $('turnWhat').textContent = computer ? 'HXA is built for a phone' : 'turn the phone upright';
    $('turnWhy').textContent = computer ? 'open it there, or make this window tall and narrow' : 'the bench is built for portrait';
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
      ['undo', HXA.History.canUndo() + (HXA.Brush.open() ? st.retouch.ops.length : 0), 'right', 402 - 152],
      ['redo', HXA.History.canRedo() + (HXA.Brush.open() ? st.retouch.gone.length : 0), 'left', 250]
    ].forEach(([id, n, side, at]) => {
      const b = $(id);
      b.hidden = !has || (id === 'undo' && !!backArmed);
      b.style.top = L.topY + 'px';
      b.style[side] = at + 'px';
      b.textContent = id + ' ' + n;
      b.disabled = !n;
      b.className = 'word top off' + (n ? '' : ' dim');
      b.setAttribute('aria-label', (id === 'undo' ? 'Undo: take back the last step, ' : 'Redo: bring back a step, ') + n + ' to go');
    });
    $('back').className = 'word top ' + (backArmed ? 'lit' : 'off');
    $('back').textContent = backArmed ? 'start over?' : 'back';
    $('save').className = 'word top ' + (st.mode === 'save' ? 'lit' : 'off');
    $('empty').hidden = has;
    $('empty').style.top = L.xY - 134 + 'px';
    if (has !== homeShown) {
      homeShown = has;
      HXA.Home.show(!has);
    }
    $('plate').style.visibility = has ? 'visible' : 'hidden';
    placeNote();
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

  // a message in a place of its own (α0.5.1: it used to print over the deck's last row and stay there): above the deck,
  // or above the words of the empty bench; ms: how long it stays, or until the next one
  function note(text, ms) {
    const b = $('busy');
    clearTimeout(noteTimer);
    b.textContent = text;
    b.className = 'busy ' + (text ? 'lit' : 'off');
    placeNote();
    if (ms) noteTimer = setTimeout(() => note(''), ms);
  }

  function placeNote() {
    const L = Li.L,
      b = $('busy');
    if (!L.xY) return;
    const floor = !P.state.plates.length ? L.xY - 146 : P.state.mode === 'closed' ? L.xY - 44 : L.deckTop - 10;
    b.style.bottom = L.H - floor + 'px';
  }

  // ── 3. layers ───────────────────────────────────────────────────

  // the first picture picked is the photo; any more picked with it go on top as layers (screen).
  // α0.5.1: each file on its own, so one that cannot be opened is named and the others still land
  async function loadFiles(list, asBase) {
    const files = [...(list || [])],
      failed = [];
    if (!files.length || loading) return;
    loading = true;
    note('loading');
    let holes = false;
    // no cap on layers (his ruling, 19 Dec 2026): the four-layer limit went with the four-effect one
    for (const f of files) {
      try {
        const p = await P.load(f);
        if (!P.state.plates.length) {
          freshPicture();
          holes = p.seeThrough;
        }
        P.addPlate(p);
      } catch {
        failed.push(f.name);
      }
    }
    loading = false;
    loadedNote(files.length, failed, holes);
    const landed = failed.length < files.length;
    if (landed && (asBase || P.state.mode === 'closed')) P.state.mode = 'layers';
    changed('layout');
    if (asBase && landed) bloom();
  }

  function loadedNote(n, failed, holes) {
    const short = f => (f.length > 22 ? f.slice(0, 19) + '…' : f);
    if (failed.length)
      note(
        'could not open ' + (failed.length > 1 ? failed.length + ' of ' + n + ': ' : '') + failed.slice(0, 3).map(short).join(', '),
        7000
      );
    else if (holes) note('this picture is see-through in places: at the bottom of the layers those places are black', 7000);
    else note('');
  }

  function addPlates() {
    if (loading) return;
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
      HXA.Brush.forget();
      HXA.History.forgetPhoto(); // the frame, retouch and light's strokes were made on the old photo; the rest stays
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
      // he may have left the save, moved the frame or changed the picture while it was being made: then the file is not
      // what is on the screen, and it is thrown away (α0.5.1: the picture is compared too)
      if (
        st.mode !== 'save' ||
        made.ratio !== st.ratio ||
        made.key !== HXA.History.pictureKey() ||
        made.cropAt !== JSON.stringify(st.crop)
      ) {
        E.clear();
        if (st.mode === 'save') HXA.Beam.build('save');
      } else HXA.Beam.build('save', made.note ? 'ready · ' + made.note : null);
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
    HXA.Brush.forget();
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
    if (DB.retouch.tools[id]) return st.retouch.ops.some(o => o.t === id);
    const a = HXA.History.frame(); // α0.5: the frame's dot means away from the frame applied last
    if (id === 'dodge') return HXA.Adjust.painted();
    if (id === 'grading') return AD.tones.some(t => st.adj.grade[t].a > 0);
    if (id === 'crop') return !HXA.Frame.sameCrop(f.crop, a.crop) || f.ratio !== a.ratio;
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
    HXA.Adjust.clearStrokes(); // the painted light sits in light, so it goes too (α0.5.1)
    changed('picture');
  }

  // ── 7b. apply per section (α0.5) ────────────────────────────────

  // whether a group of adjust has changes waiting for its apply
  function groupWaiting(g) {
    if (g === 'frame') return !HXA.Frame.same(P.state.frame, HXA.History.frame());
    return AD[g].some(([id]) => adjChanged(id));
  }
  const adjustWaiting = () => AD.groups.some(groupWaiting);
  // whether light, colour or detail had something waiting when a retouch began: then it lies under the retouch (α0.6)
  const adjustUnder = () => ['light', 'colour', 'detail'].some(groupWaiting);

  // apply a group: its changes become one line in the history and its sliders rest at their start for the next round
  // (his ruling, 18 Dec 2026, replacing adjust-is-live); light keeps the dodge & burn painted with it
  function applyAdjust(g) {
    const st = P.state;
    if (!groupWaiting(g)) return;
    if (g === 'frame') HXA.History.add({ kind: 'frame', frame: HXA.History.copy(st.frame) });
    else if (g === 'retouch') applyRetouch();
    else {
      const adj = P.freshAdjust(),
        rest = P.freshAdjust();
      AD[g].forEach(([id, , , , unit]) => {
        if (unit === 'grade') AD.tones.forEach(t => (adj.grade[t] = { ...st.adj.grade[t] }));
        else if (unit !== 'brush') adj[id] = st.adj[id];
      });
      // light goes under a reshape that still waits: what he painted on top of it stays on the same spot (α0.6)
      if (g === 'light' && !st.retouch.over) carryLight(HXA.Reshape.under);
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

  // a pass of retouch becomes one line; light still waiting under it now lies on top, so its strokes move with the bend
  function applyRetouch() {
    if (P.state.retouch.over) carryLight(HXA.Reshape.seen);
    HXA.History.add({ kind: 'retouch', ops: HXA.Brush.applied() });
  }

  // the painted light still waiting, carried to the other side of the reshape still waiting
  function carryLight(way) {
    const F = HXA.Adjust.painted() && HXA.Brush.bendsNow();
    if (F) HXA.Adjust.takeStrokes(HXA.Reshape.carry(F, HXA.Adjust.strokesNow(), way));
  }

  // adjust's waiting changes thrown away: the sliders, the strokes and the frame back to what is applied. Retouch is
  // hand work, so its pass is set aside instead: redo in retouch brings it back, and he is told (α0.6)
  function dropAdjust() {
    const st = P.state;
    if (!adjustWaiting()) return;
    if (HXA.Brush.setAside()) note('retouch was not applied. redo in retouch brings it back', 6000);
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
      // in the order they lie on the picture, so the save is what he saw (α0.6)
      const order = st.retouch.over ? AD.groups : ['retouch'].concat(AD.groups);
      order.forEach(g => groupWaiting(g) && applyAdjust(g));
    }
    setMode('save'); // leaving drops whatever was not applied
  }

  // ── 7c. undo and redo (α0.5) ────────────────────────────────────

  // walk the history one line back or forward; what is being tried stays on top
  function undoRedo(way) {
    const H = HXA.History;
    if (busy) return; // a file being made reads the list as it was asked for (review, α0.5)
    // while he retouches, undo and redo take his strokes back and forth first (α0.6)
    if (HXA.Brush.open() && HXA.Brush.step(way)) return changed('picture');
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

  // retouch (α0.6): the brush of the tool in use, what reshape does, where stamp copies from, and the pass cleared
  function setRetouchParam(k) {
    P.state.retouch.param = k;
    changed('rows');
  }

  function setRetouchValue(v) {
    const s = P.state.retouch,
      b = s.set[P.state.adjParam.retouch],
      line = $('valueLine');
    b[s.param] = Math.round(v);
    if (line) line.textContent = HXA.Beam.brushShown(s.param, b);
  }

  function setReshape(how) {
    P.state.retouch.how = how;
    changed('rows');
  }

  function pickSource() {
    P.state.retouch.picking = !P.state.retouch.picking;
    changed('rows');
  }

  function clearRetouch() {
    HXA.Brush.setAside();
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
    const st = P.state,
      say = text => {
        if (st.look) return note(text, 4000); // the value line belongs to the look being tried
        HXA.Beam.build('looks', text);
        Li.drawLight(true);
      };
    // asked first, so a refusal changes nothing on the bench
    if (readYours().length >= DB.limits.yours) return say(DB.limits.yours + ' of yours for now');
    if (!stepsNow().length && !(st.look && !st.look.none)) return say('nothing to save yet');
    // saving while a look is tried keeps it: what is saved is what is on the screen
    if (st.look) applyLook();
    const steps = stepsNow();
    let name = '';
    const kept = changeYours(list => {
      let n = 1;
      while (list.some(y => y.name === 'yours ' + n)) n++;
      name = 'yours ' + n;
      return [{ name, recipe: { steps }, uid: newUid() }].concat(list);
    });
    HXA.Beam.holdLook(0);
    changed('picture');
    say(kept ? 'saved as ' + name : name + ' · not kept, no room');
  }

  // the steps on the picture now, as a look keeps them, in his order (α0.5); dodge & burn stay with the photo they were
  // painted on; the look on top goes in last, as its steps, so yours is what the screen shows
  function stepsNow() {
    const H = HXA.History,
      adj = a => ({ kind: 'adjust', adj: H.copy(a) }),
      fx = e => ({ kind: 'effect', e: H.copy(e) }),
      steps = H.done()
        .filter(l => l.kind === 'effect' || (l.kind === 'adjust' && !HXA.Adjust.idle(l.adj, { painted: false })))
        .map(l => (l.kind === 'adjust' ? adj(l.adj) : fx(l.e))),
      L = H.newest('look');
    if (L && !L.none) H.ofRecipe(atStrength(L.recipe, L.strength)).forEach(x => steps.push(x.kind === 'adjust' ? adj(x.adj) : fx(x.e)));
    return steps;
  }

  function renameYours(i) {
    const y = P.state.yours[i],
      n = y && window.prompt('Name this look', y.name);
    if (!n || !n.trim()) return;
    changeYours(list => list.map(o => (o.uid === y.uid ? { ...o, name: n.trim().slice(0, 12).toLowerCase() } : o)));
    HXA.Beam.holdLook(P.state.yours.findIndex(o => o.uid === y.uid));
    changed('rows');
  }

  function removeYours(i) {
    const y = P.state.yours[i];
    if (y) changeYours(list => list.filter(o => o.uid !== y.uid));
    HXA.Beam.clearActions();
    changed('rows');
  }

  // yours live in this browser on this phone (nothing leaves it). α0.5.1: every change starts from what is stored now
  // (another tab may have saved since), and says whether it was kept: true, or false when the browser refused it
  function changeYours(change) {
    const st = P.state,
      stored = readYours(),
      list = change(st.yours.filter(y => y.only && !stored.some(o => o.uid === y.uid)).concat(stored));
    let kept = true;
    try {
      localStorage.setItem(YOURS, JSON.stringify(list.map(y => ({ name: y.name, recipe: y.recipe, uid: y.uid }))));
      list.forEach(y => delete y.only);
    } catch {
      kept = false;
      list.forEach(y => stored.some(o => o.uid === y.uid) || (y.only = true)); // only: on the screen, not in the store
    }
    takeYours(list);
    return kept;
  }

  // the list on the strip changes: a look being tried is found again by its mark, not by its place
  function takeYours(list) {
    const st = P.state,
      tried = st.look && !st.look.none ? lookList()[st.look.at].ref : null;
    st.yours = list;
    lookShotsCache = null;
    if (!tried) return;
    const at = lookList().findIndex(L => L.ref === tried);
    if (at < 0) st.look = null;
    else st.look.at = at;
  }

  // another tab saved, renamed or removed one of yours
  function otherTabSaved() {
    takeYours(P.state.yours.filter(y => y.only).concat(readYours()));
    changed(P.state.mode === 'looks' ? 'picture' : 'rows');
  }

  // every look of yours its own mark, so the strip knows which one a look line holds even after renames and removals
  const newUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // a saved effect filled in with today's defaults, so every option has a value
  function cleanEffect(e) {
    const d = HXA.FX.make(e.id);
    return Object.assign(d, e, { v: Object.assign(d.v, e.v), trial: undefined });
  }

  // saved adjust values filled in with today's defaults; a grading part that is damaged or missing is left at rest
  // (α0.5.1: one damaged look used to stop the whole looks section)
  function cleanAdj(a) {
    const adj = P.freshAdjust();
    Object.keys(adj).forEach(k => k !== 'grade' && isFinite(a[k]) && a[k] !== null && (adj[k] = Number(a[k])));
    AD.tones.forEach(t => {
      const g = a.grade && a.grade[t];
      if (g && Number.isFinite(g.h) && Number.isFinite(g.a)) adj.grade[t] = { h: g.h, a: g.a };
    });
    return adj;
  }

  // saved steps: only the kinds a recipe holds
  function cleanSteps(list) {
    return list
      .filter(x => x && ((x.kind === 'adjust' && x.adj) || (x.kind === 'effect' && x.e && DB.effects[x.e.id])))
      .map(x => (x.kind === 'effect' ? { kind: 'effect', e: cleanEffect(x.e) } : { kind: 'adjust', adj: cleanAdj(x.adj) }));
  }

  // one saved look as today's build wants it, or null when nothing in it can be used
  function cleanLook(y) {
    try {
      const r = y.recipe,
        uid = String(y.uid || newUid()),
        name = String(y.name).slice(0, 12);
      if (Array.isArray(r.steps)) return { name, recipe: { steps: cleanSteps(r.steps) }, uid };
      const effects = r.effects.filter(e => e && DB.effects[e.id]).map(cleanEffect);
      return { name, recipe: { adj: cleanAdj(r.adj), effects }, uid };
    } catch {
      return null;
    }
  }

  // what is stored now; a store that cannot be read at all is set aside before anything is written over it
  function readYours() {
    let raw = null;
    try {
      raw = localStorage.getItem(YOURS);
      const v = JSON.parse(raw || '[]');
      if (Array.isArray(v)) return v.map(cleanLook).filter(Boolean);
    } catch {
      /* not a list: below */
    }
    try {
      if (raw) localStorage.setItem(YOURS + '.damaged', raw);
    } catch {
      /* no room to set it aside */
    }
    return [];
  }

  // looks from before each had its own mark get one now, written back once, so rename and remove find them
  function loadYours() {
    P.state.yours = readYours();
    try {
      if (JSON.parse(localStorage.getItem(YOURS) || '[]').some(y => y && !y.uid)) changeYours(() => P.state.yours);
    } catch {
      /* nothing stored, or nothing that can be read */
    }
  }

  // ── 9. the bench coming back (α0.5.1) ───────────────────────────

  // rec: what keep.js wrote down; plates: its photos, opened again. The bench stands as it was, what was being tried
  // still being tried
  function takeBench(rec, plates) {
    const st = P.state,
      H = HXA.History,
      lines = rec.lines.map(cleanLine), // before anything lands: a line that cannot be read stops it all here
      adj = cleanAdj(rec.adj),
      retouch = cleanRetouch(rec.retouch);
    freshPicture();
    plates.forEach(p => {
      const k = p.kept;
      p.key = k.key;
      P.addPlate(p);
      Object.assign(p, { blend: k.blend, opacity: k.opacity, scale: k.scale, move: k.move, mask: k.mask, hidden: k.hidden });
      delete p.kept;
    });
    H.take(lines, rec.at);
    Object.assign(st, {
      sel: Math.min(rec.sel, plates.length - 1),
      adj,
      frame: Object.assign(P.freshFrame(), rec.frame),
      crop: rec.crop,
      ratio: rec.ratio,
      dest: rec.dest,
      adjGroup: rec.adjGroup,
      adjParam: Object.assign(st.adjParam, rec.adjParam),
      brush: Object.assign(st.brush, rec.brush),
      tone: rec.tone || st.tone
    });
    HXA.Adjust.takeStrokes(rec.strokes);
    Object.assign(st.retouch, retouch);
    HXA.Brush.touched();
    st.mode = modeBack(rec);
    if (SECTION[st.mode]) lastSection = SECTION[st.mode];
    changed('layout');
  }

  // the strokes of a kept pass that this build can work out; anything damaged, or from a newer one, is left out
  function cleanStrokes(list) {
    const number = Number.isFinite,
      spot = p => Array.isArray(p) && p.length > 1 && p.length % 2 === 0 && p.every(number);
    return (Array.isArray(list) ? list : []).filter(o => {
      if (!o || !DB.retouch.tools[o.t] || !number(o.r) || o.r <= 0 || !number(o.a) || !spot(o.p)) return false;
      return o.t === 'smooth' || (o.t === 'reshape' ? DB.retouch.modes.includes(o.m) : number(o.dx) && number(o.dy));
    });
  }

  // the pass of retouch that was waiting, its brushes and stamp's source; a bench from before α0.6 has none
  function cleanRetouch(r) {
    const s = P.freshRetouch();
    if (!r) return s;
    for (const k in s.set)
      ['size', 'strength'].forEach(q => {
        const [min, max] = DB.retouch.tools[k][q],
          v = r.set && r.set[k] && r.set[k][q];
        if (Number.isFinite(v)) s.set[k][q] = Math.max(min, Math.min(max, v));
      });
    if (r.src && Number.isFinite(r.src.x) && Number.isFinite(r.src.y)) s.src = { x: r.src.x, y: r.src.y };
    if (DB.retouch.modes.includes(r.how)) s.how = r.how;
    if (r.param === 'strength') s.param = 'strength';
    const gone = (Array.isArray(r.gone) ? r.gone : []).map(cleanStrokes).filter(l => l.length);
    return Object.assign(s, { ops: cleanStrokes(r.ops), gone, over: !!r.over });
  }

  // a line written down by an older build gets today's defaults for what it did not know
  function cleanLine(l) {
    if (l.kind === 'effect') return { ...l, e: cleanEffect(l.e) };
    if (l.kind === 'adjust') return { ...l, adj: cleanAdj(l.adj) };
    if (l.kind === 'retouch') return { ...l, ops: cleanStrokes(l.ops) };
    if (l.kind === 'look' && l.recipe) return { ...l, recipe: cleanLook({ name: l.name, recipe: l.recipe }).recipe };
    return l;
  }

  // the deck opens where something was being tried, else where he was (the save and the mask are not places to land in)
  function modeBack(rec) {
    const st = P.state;
    if (rec.trying) {
      const e = Object.assign(cleanEffect(rec.trying), { trial: true });
      st.effects = [e];
      st.fxSel = 0;
      st.trial = { kind: 'effect', e, sel: 0 };
      return 'effects';
    }
    if (rec.look) {
      const at = rec.look.none ? -1 : lookList().findIndex(L => L.ref === rec.look.ref);
      if (rec.look.none || at >= 0) st.look = rec.look.none ? { none: true } : { at, strength: rec.look.strength };
      if (st.look) return 'looks';
    }
    if (adjustWaiting()) return 'adjust';
    return SECTION[rec.mode] ? rec.mode : 'closed';
  }

  HXA.App = {
    isBusy: () => busy,
    note,
    takeBench,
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
    adjustUnder,
    setRetouchParam,
    setRetouchValue,
    setReshape,
    pickSource,
    clearRetouch,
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
