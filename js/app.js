/* HXA · app
 * Contents:
 *   1. start: the graphics chip, the layout, the buttons (the X, the four sections, guide, back, save)
 *   2. redraw: what changes when something changes (picture, light, rows, overlay)
 *   3. layers: load, add, select, blend, opacity, up / down / hide / remove
 *   3b. effects: the picks (previews), add, select, options, earlier / later / hide / remove
 *   4. the mask, on a layer or on an effect
 *   5. save: the ratio, the destination, make and share
 *   6. back and start over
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
    shots = null, // the picks' previews, made when the effects open
    homeShown = null; // whether the bench is showing a photo (the home scene draws when it is not)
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
      if (P.state.plates.length) setMode('save');
    });
    $('back').addEventListener('click', back);
    $('pick').addEventListener('change', e => loadFiles(e.target.files, true));
    $('add').addEventListener('change', e => loadFiles(e.target.files, false));
    HXA.Touch.init();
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
    setMode(P.state.mode === 'closed' ? lastSection : 'closed');
  }

  // the deck by hand: a mostly-downward swipe that starts anywhere on the deck pulls it back into the X; with the deck
  // down, a swipe up from the X's row brings it back (the X and the section words do the same by tap)
  function raiseBySwipe() {
    let start = null;
    document.addEventListener('pointerdown', e => {
      const L = Li.L,
        y = e.clientY / L.s,
        open = P.state.mode !== 'closed';
      start = null;
      if (!P.state.plates.length || !$('guide').hidden) return;
      if (open ? y > L.deckTop && y < L.deckBottom : y > L.xY - 50) start = { x: e.clientX, y: e.clientY, open };
    });
    document.addEventListener('pointerup', e => {
      if (!start) return;
      const dx = Math.abs(e.clientX - start.x) / Li.L.s,
        dy = (e.clientY - start.y) / Li.L.s;
      if (start.open && dy > 50 && dy > dx * 1.5) setMode('closed');
      else if (!start.open && -dy > 36) setMode(lastSection);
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
        setMode(P.state.mode === id ? 'closed' : id);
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
    // a trial is kept only by apply: leaving its section throws it away (his ruling, 5 Dec 2026)
    if (st.trial && !(st.trial.kind === 'effect' && m === 'effects') && !(st.trial.kind === 'mask' && m === 'mask')) dropTrial();
    if (m !== 'save') HXA.Export.clear();
    if (SECTION[m]) lastSection = SECTION[m];
    if (m === 'effects' && was !== 'effects') shots = null;
    st.mode = m;
    backArmed = 0;
    changed(m === 'mask' || was === 'mask' || m === 'effects' || was === 'effects' ? 'picture' : 'rows');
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
    try {
      for (const f of files) {
        if (P.state.plates.length >= DB.limits.plates) {
          note('four layers for now');
          break;
        }
        P.addPlate(await P.load(f));
      }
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
  function tryEffect(id) {
    const st = P.state;
    if (st.trial) dropTrial();
    if (st.effects.length >= DB.limits.effects) {
      note('four effects for now');
      setTimeout(() => note(''), 2000);
      return;
    }
    const e = makeEffect(id);
    e.trial = true;
    st.trial = { kind: 'effect', e, sel: st.fxSel };
    st.effects.push(e);
    st.fxSel = st.effects.length - 1;
    setMode('effects');
    changed('picture');
  }

  // apply: the trial joins the stack (an effect gets its number; a mask stays as it is now)
  function applyTrial() {
    const st = P.state,
      t = st.trial;
    if (!t) return;
    st.trial = null;
    if (t.kind === 'effect') {
      delete t.e.trial;
      shots = null;
      changed('picture');
    } else closeMask();
  }

  // cancel, or leaving without apply: the picture goes back exactly as it was
  function dropTrial() {
    const st = P.state,
      t = st.trial;
    if (!t) return;
    st.trial = null;
    if (t.kind === 'effect') {
      st.effects.splice(st.effects.indexOf(t.e), 1);
      st.fxSel = Math.max(0, Math.min(t.sel, st.effects.length - 1));
    } else t.owner.mask = t.before;
    changed('picture');
  }

  function cancelTrial() {
    const t = P.state.trial;
    dropTrial();
    if (t && t.kind === 'mask') closeMask();
  }

  // a new effect; glow starts on your photo's own light, so it shines the moment it lands; then pick any colour
  function makeEffect(id) {
    const e = HXA.FX.make(id);
    if (id === 'glow' && P.state.colour) e.v.colour = hueOf(P.state.colour.beam);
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
    const list = DB.effectOrder.map(id => {
      const own = st.effects.find(e => e.id === id);
      return own ? { ...own, hidden: false } : makeEffect(id);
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

  function selectEffect(i) {
    const st = P.state;
    if (st.trial) {
      const t = st.effects[i];
      dropTrial();
      i = Math.max(0, st.effects.indexOf(t));
    }
    st.fxSel = i;
    if (st.mode === 'mask' && st.maskOf === 'effect' && !st.effects[i].mask) st.mode = 'effects';
    changed('picture');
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

  // up runs it later (higher in the list), down earlier
  function effectAction(i, a) {
    const st = P.state,
      list = st.effects;
    if (a === 'up' || a === 'down') {
      const j = i + (a === 'up' ? 1 : -1);
      if (j >= 0 && j < list.length) {
        [list[i], list[j]] = [list[j], list[i]];
        st.fxSel = j;
      }
    } else if (a === 'hide' || a === 'show') list[i].hidden = a === 'hide';
    else if (a === 'remove') {
      shots = null;
      list.splice(i, 1);
      st.fxSel = Math.max(0, Math.min(st.fxSel, list.length - 1));
    }
    HXA.Beam.clearActions();
    changed('picture');
  }

  // ── 4. the mask ─────────────────────────────────────────────────

  // the layer or effect whose mask is open
  function maskOwner() {
    const st = P.state;
    return st.maskOf === 'layer' ? st.plates[st.sel] : st.effects[st.fxSel];
  }

  function openMask(kind) {
    const st = P.state;
    st.maskOf = kind;
    const o = maskOwner();
    st.trial = { kind: 'mask', owner: o, before: o.mask ? { ...o.mask } : null };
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

  function removeShutter() {
    maskOwner().mask = null;
    P.state.trial = null;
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
    selectEffect,
    setEffectParam,
    setEffectValue,
    effectAction,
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
    saveTo
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
