/* HXA · app
 * Contents:
 *   1. start: the graphics chip, the layout, the buttons
 *   2. redraw: what changes when something changes (picture, light, rows, overlay)
 *   3. plates: load, add, select, blend, opacity, up / down / hide / remove
 *   4. the shutter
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
    busy = false;

  // ── 1. start ────────────────────────────────────────────────────

  function start() {
    if (!HXA.Compositor.init($('plate'))) {
      $('empty').innerHTML = '<p class="lit">this browser has no WebGL2</p><p class="off">HXA needs it to draw your plates</p>';
      return;
    }
    HXA.Beam.onPress($('x'), tapX, () => HXA.Guide.open());
    HXA.Beam.onPress(
      $('platesBtn'),
      () => setMode('plates'),
      () => setMode('plates')
    );
    $('save').addEventListener('click', () => {
      if (P.state.plates.length) setMode('export');
    });
    $('back').addEventListener('click', back);
    $('pick').addEventListener('change', e => loadFiles(e.target.files, true));
    $('add').addEventListener('change', e => loadFiles(e.target.files, false));
    HXA.Touch.init();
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
    setMode(P.state.mode === 'closed' ? 'plates' : 'closed');
  }

  // ── 2. redraw ───────────────────────────────────────────────────

  // what: 'layout' | 'picture' | 'rows' | 'crop'
  function changed(what) {
    const st = P.state;
    $('turn').hidden = window.innerWidth <= window.innerHeight;
    if (what === 'layout') {
      Li.layout();
      sizeCanvas();
    }
    Li.applyColour();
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

  // the X, the plates glyph, back / save and the empty bench: lit when in use, off when not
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
    const pb = $('platesBtn');
    pb.hidden = !has;
    pb.style.left = L.xC - 71 + 'px';
    pb.style.top = L.xY - 22 + 'px';
    pb.innerHTML = Li.platesGlyph(B, st.plates.length, st.mode === 'plates' || st.mode === 'shutter');
    pb.setAttribute('aria-label', 'Plates: ' + st.plates.length + '. Tap to open');
    $('back').style.top = L.topY + 'px';
    $('back').style.left = '12px';
    $('save').style.top = L.topY + 'px';
    $('save').style.right = '12px';
    $('back').hidden = $('save').hidden = !has;
    $('back').className = 'word top ' + (backArmed ? 'lit' : 'off');
    $('back').textContent = backArmed ? 'start over?' : 'back';
    $('save').className = 'word top ' + (st.mode === 'export' ? 'lit' : 'off');
    $('empty').hidden = has;
    $('empty').style.top = L.plateBottom - 120 + 'px';
    $('plate').style.visibility = has ? 'visible' : 'hidden';
    $('busy').style.top = L.xY - 60 + 'px';
  }

  function setMode(m) {
    const st = P.state,
      was = st.mode;
    if (!st.plates.length) return;
    if (m === 'shutter' && !st.plates[st.sel].shutter) st.plates[st.sel].shutter = P.newShutter();
    if (m === 'shutter' && st.plates[st.sel].shutter) st.plates[st.sel].shutter.on = true;
    if (m !== 'export') HXA.Export.clear();
    st.mode = m;
    backArmed = 0;
    changed(m === 'shutter' && was !== 'shutter' ? 'picture' : 'rows');
    if (was === 'closed' && m !== 'closed') bloom();
  }

  // the beam flickers into place when the tools bloom from the X
  function bloom() {
    const b = $('beam'),
      l = $('light');
    [b, l].forEach(e => {
      e.classList.remove('bloom');
      void e.getBoundingClientRect();
      e.classList.add('bloom');
    });
  }

  function note(text) {
    const b = $('busy');
    b.textContent = text;
    b.className = 'busy ' + (text ? 'lit' : 'off');
  }

  // ── 3. plates ───────────────────────────────────────────────────

  async function loadFiles(list, asBase) {
    const files = [...(list || [])];
    if (!files.length) return;
    note('loading');
    try {
      for (const f of files) {
        if (P.state.plates.length >= DB.limits.plates) {
          note('four plates for now');
          break;
        }
        P.addPlate(await P.load(f));
      }
      note('');
    } catch {
      note('could not open that picture');
    }
    if (asBase || P.state.mode === 'closed') P.state.mode = 'plates';
    changed('layout');
    if (asBase) bloom();
  }

  function addPlates() {
    $('add').value = '';
    $('add').click();
  }

  // a plate without a shutter has nothing to show in the shutter rows, so selecting it returns to the plates
  function select(i) {
    const st = P.state;
    st.sel = i;
    if (st.mode === 'shutter' && !st.plates[i].shutter) st.mode = 'plates';
    changed(st.mode === 'shutter' ? 'picture' : 'rows');
  }

  function setBlend(b) {
    P.state.plates[P.state.sel].blend = b;
    changed('picture');
  }

  function setOpacity(v) {
    P.state.plates[P.state.sel].opacity = v;
    const line = $('valueLine');
    if (line) line.textContent = String(Math.round(v * 100));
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
      n = window.prompt('Name this plate', p.name);
    if (n && n.trim()) p.name = n.trim().slice(0, 12).toLowerCase();
    HXA.Beam.clearActions();
    changed('rows');
  }

  // ── 4. the shutter ──────────────────────────────────────────────

  function setShutterParam(n) {
    P.state.shutterParam = n;
    changed('rows');
  }

  function setShutter(k, v) {
    const s = P.state.plates[P.state.sel].shutter;
    s[k] = v;
    const line = $('valueLine');
    if (line) line.textContent = k === 'size' ? Math.round(v * 100) + ' %' : v + ' px';
    HXA.Touch.drawOver('shutter');
    HXA.Compositor.request();
  }

  function toggleInvert() {
    const s = P.state.plates[P.state.sel].shutter;
    s.invert = !s.invert;
    changed('picture');
  }

  function removeShutter() {
    P.state.plates[P.state.sel].shutter = null;
    P.state.mode = 'plates';
    changed('picture');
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
        'export',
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
        HXA.Beam.build('export', step);
        Li.drawLight(true);
      });
      // he may have left the save or changed the frame while it was being made: then the file is not his frame
      if (st.mode !== 'export' || made.ratio !== st.ratio || made.cropAt !== JSON.stringify(st.crop)) E.clear();
      else HXA.Beam.build('export', made.note ? 'ready · ' + made.note : null);
    } catch (e) {
      HXA.Beam.build('export', 'could not make it · ' + (e && e.message ? e.message.slice(0, 24) : 'memory'));
    }
    busy = false;
    Li.drawLight(true);
    HXA.Compositor.request();
  }

  // ── 6. back and start over ──────────────────────────────────────

  function back() {
    const st = P.state;
    if (st.mode === 'shutter') {
      setMode('plates');
      return;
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
    Object.assign(P.state, { sel: 0, mode: 'closed', colour: null, crop: { x: 0.5, y: 0.5 } });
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
