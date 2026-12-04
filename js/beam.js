/* HXA · beam
 * Contents:
 *   1. the parts: a lamp word, the params row, the slider, the value line, a tap that knows a hold
 *   2. the plates rows: the stack top-down on the left; + plate and shutter on the right
 *   3. the shutter rows: size / feather / invert
 *   4. the export rows: original / post / story; camera roll and instagram
 * Every row hangs off the plate's bottom edge and meets the beam at a lit node.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates,
    Li = HXA.Light;
  let root = null,
    actionsFor = -1;

  // ── 1. the parts ────────────────────────────────────────────────

  // after a hold the rows are rebuilt, and iOS sends the hold's release as a click on whatever now sits under the
  // finger; a click whose touch began before the hold fired is that release, and is swallowed (a new tap is not)
  let lastDown = 0,
    holdAt = -1;
  document.addEventListener('pointerdown', () => (lastDown = performance.now()), true);
  document.addEventListener(
    'click',
    e => {
      if (lastDown <= holdAt) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );

  // a tap that tells a hold apart; the hold fires once, and the tap after it is swallowed
  function onPress(btn, tap, hold) {
    let t = null,
      held = false;
    btn.addEventListener('pointerdown', () => {
      held = false;
      if (hold)
        t = setTimeout(() => {
          held = true;
          holdAt = performance.now();
          hold();
        }, DB.holdMs);
    });
    const cancel = () => clearTimeout(t);
    btn.addEventListener('pointerup', cancel);
    btn.addEventListener('pointerleave', cancel);
    btn.addEventListener('pointercancel', cancel);
    btn.addEventListener('click', e => {
      e.preventDefault();
      if (!held && tap) tap();
      held = false;
    });
    btn.addEventListener('contextmenu', e => e.preventDefault());
  }

  function word(text, lit, sub, tap, hold, label) {
    const b = document.createElement('button');
    b.className = 'word ' + (lit ? 'lit' : 'off');
    b.textContent = text;
    if (sub) {
      const s = document.createElement('span');
      s.className = 'sub off';
      s.textContent = sub;
      b.appendChild(s);
    }
    if (label) b.setAttribute('aria-label', label);
    if (tap || hold) onPress(b, tap, hold);
    else b.disabled = true;
    return b;
  }

  // a row on the left or right edge of the beam, i = which step down from the plate
  function sideRow(side, i, text, lit, sub, tap, hold, label) {
    const top = Li.L.plateBottom + DB.rows.list[i],
      y = top + 22,
      b = word(text, lit, sub, tap, hold, label);
    const ex = Li.edgeX(side, y);
    b.style.top = top + 'px';
    if (side < 0) {
      b.style.left = '0px';
      b.style.width = ex - 14 + 'px';
      b.style.textAlign = 'right';
    } else {
      b.style.left = ex + 13 + 'px';
      b.style.width = 402 - ex - 21 + 'px';
      b.style.textAlign = 'left';
    }
    Li.L.nodes.push({ side, y, on: lit });
    root.appendChild(b);
    return b;
  }

  function params(names, selected, pick) {
    const p = Li.L.plate,
      w = Math.min(p.w - 60, 302),
      row = document.createElement('div');
    row.className = 'params';
    row.style.left = 201 - w / 2 + 'px';
    row.style.width = w + 'px';
    row.style.top = Li.L.plateBottom + DB.rows.params - 9 + 'px'; // the row's centre on its line; tap boxes clear the photo
    names.forEach(n => row.appendChild(word(n, n === selected, null, () => pick(n))));
    root.appendChild(row);
  }

  // the blend dial: every blend on one strip, the chosen one lit in the middle, the rest fading into the beam's edges;
  // swipe to turn it (it settles on the nearest), or tap a name you can see
  function dial(names, selected, pick) {
    const y = Li.L.plateBottom + DB.rows.params,
      w = Math.min(Li.edgeX(1, y) - Li.edgeX(-1, y) - 16, 320),
      box = document.createElement('div'),
      strip = document.createElement('div');
    box.className = 'dial';
    box.style.left = 201 - w / 2 + 'px';
    box.style.width = w + 'px';
    box.style.top = y - 20 + 'px';
    strip.className = 'strip';
    names.forEach(n => strip.appendChild(word(n, n === selected, null, null, null)));
    box.appendChild(strip);
    root.appendChild(box);
    const kids = [...strip.children],
      centre = el => el.offsetLeft + el.offsetWidth / 2;
    let at = w / 2 - centre(kids[names.indexOf(selected)]);
    const put = x => (strip.style.transform = 'translateX(' + x + 'px)');
    put(at);
    turn(
      box,
      strip,
      kids,
      w,
      () => at,
      x => put(x),
      x => {
        const near = kids.reduce((best, k) => (Math.abs(x + centre(k) - w / 2) < Math.abs(x + centre(best) - w / 2) ? k : best));
        at = w / 2 - centre(near);
        put(at);
        if (near.textContent !== selected) pick(near.textContent);
      }
    );
  }

  // the dial's hands: a drag turns the strip, a release without a drag is a tap on the name under the finger
  function turn(box, strip, kids, w, getAt, put, settle) {
    let x0 = null,
      at0 = 0,
      moved = false;
    box.addEventListener('pointerdown', e => {
      box.setPointerCapture(e.pointerId);
      x0 = e.clientX;
      at0 = getAt();
      moved = false;
    });
    box.addEventListener('pointermove', e => {
      if (x0 === null) return;
      const dx = (e.clientX - x0) / Li.L.s;
      if (Math.abs(dx) > 6) moved = true;
      if (moved) put(at0 + dx);
    });
    box.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = (e.clientX - x0) / Li.L.s;
      x0 = null;
      if (moved) return settle(at0 + dx);
      const r = box.getBoundingClientRect(),
        local = (e.clientX - r.left) / Li.L.s - at0;
      const hit = kids.find(k => local >= k.offsetLeft && local <= k.offsetLeft + k.offsetWidth);
      if (hit) settle(w / 2 - (hit.offsetLeft + hit.offsetWidth / 2));
    });
    box.addEventListener('pointercancel', () => (x0 = null));
  }

  // a straight-line slider; v and the change are 0..1
  function slider(v, change, label) {
    const p = Li.L.plate,
      x0 = p.x + 38,
      w = p.w - 76,
      t = document.createElement('div');
    t.className = 'track';
    t.setAttribute('role', 'slider');
    t.setAttribute('aria-label', label);
    t.setAttribute('aria-valuenow', Math.round(v * 100));
    t.style.left = x0 + 'px';
    t.style.width = w + 'px';
    t.style.top = Li.L.plateBottom + DB.rows.slider - 15 + 'px';
    t.innerHTML = '<div class="dots"></div><div class="fill"></div><div class="knob"></div>';
    const set = val => {
      t.querySelector('.fill').style.width = val * w + 'px';
      t.querySelector('.knob').style.left = val * w + 'px';
    };
    set(v);
    const move = e => {
      const r = t.getBoundingClientRect(),
        val = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      set(val);
      change(val);
    };
    t.addEventListener('pointerdown', e => {
      t.setPointerCapture(e.pointerId);
      move(e);
    });
    t.addEventListener('pointermove', e => {
      if (t.hasPointerCapture(e.pointerId)) move(e);
    });
    root.appendChild(t);
  }

  function value(text, lit) {
    const v = document.createElement('div');
    v.className = 'value ' + (lit ? 'lit' : 'off');
    v.id = 'valueLine';
    v.textContent = text;
    v.style.left = '101px';
    v.style.top = Li.L.plateBottom + DB.rows.value - 2 + 'px';
    root.appendChild(v);
    return v;
  }

  // in the hold menu the value line is the plate's name, and tapping it renames the plate
  function nameLine(p, i) {
    const b = word(p.name + ' · rename', true, null, () => HXA.App.rename(i), null, 'Rename ' + p.name);
    b.classList.add('value');
    b.style.left = '101px';
    b.style.top = Li.L.plateBottom + DB.rows.value - 8 + 'px';
    b.style.height = '28px';
    root.appendChild(b);
  }

  // ── 2. the plates rows ──────────────────────────────────────────

  function platesList(lightSel) {
    const st = P.state,
      n = st.plates.length;
    for (let r = 0; r < n; r++) {
      const i = n - 1 - r,
        p = st.plates[i],
        on = lightSel && i === st.sel;
      const sub = on ? null : p.hidden ? 'hidden' : i === 0 ? 'base' : p.blend;
      sideRow(
        -1,
        r,
        p.name,
        on,
        sub,
        () => HXA.App.select(i),
        () => {
          actionsFor = i;
          HXA.App.select(i);
        },
        p.name + ', ' + (i === 0 ? 'base plate' : p.blend) + '. Tap to select, hold for move and remove'
      );
    }
  }

  function platesRows() {
    const st = P.state,
      p = st.plates[st.sel];
    if (actionsFor === st.sel) {
      params(st.sel === 0 ? ['up', 'remove'] : ['up', 'down', p.hidden ? 'show' : 'hide', 'remove'], null, a =>
        HXA.App.plateAction(st.sel, a)
      );
      nameLine(p, st.sel);
    } else if (st.sel > 0) {
      dial(DB.blends, p.blend, b => HXA.App.setBlend(b));
      slider(p.opacity, v => HXA.App.setOpacity(v), 'opacity');
      value(String(Math.round(p.opacity * 100)), true);
    } else value('base plate', false);
    platesList(true);
    if (st.plates.length < DB.limits.plates) sideRow(1, 1, '+ plate', false, null, () => HXA.App.addPlates(), null, 'Add a plate');
    const s = p.shutter;
    sideRow(
      1,
      2,
      'shutter',
      false,
      s ? (s.invert ? 'inverted' : 'on') : null,
      () => HXA.App.setMode('shutter'),
      null,
      s ? "Open this plate's shutter" : 'Add a shutter to this plate'
    );
  }

  // ── 3. the shutter rows ─────────────────────────────────────────

  function shutterRows() {
    const st = P.state,
      p = st.plates[st.sel],
      s = p.shutter,
      prm = st.shutterParam;
    params(DB.shutter.params, prm, n => (n === 'invert' ? HXA.App.toggleInvert() : HXA.App.setShutterParam(n)));
    if (prm === 'size') {
      slider((s.size - 0.1) / 1.1, v => HXA.App.setShutter('size', 0.1 + v * 1.1), 'shutter size');
      value(Math.round(s.size * 100) + ' %', true);
    } else {
      slider(s.feather / 200, v => HXA.App.setShutter('feather', Math.round(v * 200)), 'shutter feather');
      value(s.feather + ' px', true);
    }
    platesList(false);
    sideRow(1, 1, p.name, false, null, () => HXA.App.setMode('plates'), null, 'Back to the plate');
    sideRow(1, 2, 'shutter', true, s.invert ? 'inverted' : null, null, () => HXA.App.removeShutter(), 'The shutter. Hold to remove it');
  }

  // ── 4. the export rows ──────────────────────────────────────────

  function exportRows(note) {
    const st = P.state,
      E = HXA.Export,
      o = E.outSize();
    params(['original', 'post', 'story'], st.ratio, r => HXA.App.setRatio(r));
    const ready = E.isReady();
    value(note || (ready ? 'ready · tap again' : o.w + ' × ' + o.h + ' · jpeg'), !!note || ready);
    sideRow(1, 1, 'camera roll', st.dest === 'roll', null, () => HXA.App.saveTo('roll'), null, 'Save to the camera roll, full size');
    sideRow(
      1,
      2,
      'instagram',
      st.dest === 'instagram',
      null,
      () => HXA.App.saveTo('instagram'),
      null,
      'Make the Instagram size and share it'
    );
  }

  // ── build ───────────────────────────────────────────────────────

  function build(mode, note) {
    root = document.getElementById('beam');
    root.innerHTML = '';
    root.style.height = Li.L.H + 'px';
    Li.L.nodes = [];
    if (mode !== 'plates' || P.state.sel !== actionsFor) actionsFor = -1;
    if (!P.state.plates.length || mode === 'closed') return;
    if (mode === 'plates') platesRows();
    else if (mode === 'shutter') shutterRows();
    else if (mode === 'export') exportRows(note);
  }

  HXA.Beam = {
    build,
    onPress,
    clearActions: () => {
      actionsFor = -1;
    }
  };
})();
