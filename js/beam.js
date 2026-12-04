/* HXA · beam
 * Contents:
 *   1. the parts: a lamp word, a side row, the dial, the slider, the value line, the hint line, a tap that knows a hold
 *   2. layers: the stack on the left (top layer first); add, mask, hide, remove on the right
 *   3. effects: the effect stack on the left (last applied on top); add, mask, hide, remove on the right
 *   4. the picker: every effect on a dial; add it or cancel
 *   5. the mask: size and feather on the dial; invert and remove on the right
 *   6. save: original / 4:5 post / 9:16 story; camera roll and instagram
 *   7. adjust and looks: say plainly they land in α0.3
 * Every row hangs off the photo's bottom edge and meets the beam at a lit node.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates,
    Li = HXA.Light,
    T = HXA.Terms;
  let root = null,
    actionsFor = -1,
    armed = null;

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

  // the dial: a row of names on one strip, the chosen one lit in the middle, the rest fading into the beam's edges;
  // swipe to turn it (it settles on the nearest), or tap a name you can see; ids go in, the chosen id comes out
  function dial(ids, selected, pick) {
    const y = Li.L.plateBottom + DB.rows.params,
      w = Math.min(Li.edgeX(1, y) - Li.edgeX(-1, y) - 16, 320),
      box = document.createElement('div'),
      strip = document.createElement('div');
    box.className = 'dial';
    box.style.left = 201 - w / 2 + 'px';
    box.style.width = w + 'px';
    box.style.top = y - 20 + 'px';
    strip.className = 'strip';
    ids.forEach(id => strip.appendChild(word(T.name(id), id === selected, null, null, null)));
    box.appendChild(strip);
    root.appendChild(box);
    const kids = [...strip.children],
      centre = el => el.offsetLeft + el.offsetWidth / 2;
    let at = w / 2 - centre(kids[Math.max(0, ids.indexOf(selected))]);
    const put = x => (strip.style.transform = 'translateX(' + x + 'px)');
    put(at);
    turn(
      box,
      kids,
      w,
      () => at,
      x => put(x),
      x => {
        const near = kids.reduce((best, k) => (Math.abs(x + centre(k) - w / 2) < Math.abs(x + centre(best) - w / 2) ? k : best));
        at = w / 2 - centre(near);
        put(at);
        const id = ids[kids.indexOf(near)];
        if (id !== selected) pick(id);
      }
    );
  }

  // the dial's hands: a drag turns the strip, a release without a drag is a tap on the name under the finger
  function turn(box, kids, w, getAt, put, settle) {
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
      y = Li.L.plateBottom + DB.rows.slider,
      x0 = Math.max(p.x + 38, Li.edgeX(-1, y) + 14),
      w = Math.min(p.x + p.w - 38, Li.edgeX(1, y) - 14) - x0,
      t = document.createElement('div');
    t.className = 'track';
    t.setAttribute('role', 'slider');
    t.setAttribute('aria-label', label);
    t.setAttribute('aria-valuenow', Math.round(v * 100));
    t.style.left = x0 + 'px';
    t.style.width = w + 'px';
    t.style.top = y - 15 + 'px';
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

  // what the thing in use does, in one or two short lines, held inside the beam's edges
  function hint(text) {
    const y = Li.L.plateBottom + DB.rows.hint,
      x0 = Li.edgeX(-1, y + 26) + 8,
      x1 = Li.edgeX(1, y + 26) - 8,
      h = document.createElement('div');
    h.className = 'hint off';
    h.id = 'hintLine';
    h.textContent = text;
    h.style.left = x0 + 'px';
    h.style.width = x1 - x0 + 'px';
    h.style.top = y + 'px';
    root.appendChild(h);
  }

  // in the hold menu the value line is the layer's name, and tapping it renames the layer
  function nameLine(p, i) {
    const b = word(p.name + ' · rename', true, null, () => HXA.App.rename(i), null, 'Rename ' + p.name);
    b.classList.add('value');
    b.style.left = '101px';
    b.style.top = Li.L.plateBottom + DB.rows.value - 8 + 'px';
    b.style.height = '28px';
    root.appendChild(b);
  }

  // a row that asks once more before it does something that cannot be undone; armed on the thing itself, so it
  // never carries over to another layer, effect or mask
  function sure(side, i, text, key, act, label) {
    const on = armed && armed.key === key && Date.now() - armed.at < 3000;
    return sideRow(
      side,
      i,
      on ? 'sure? tap' : text,
      on,
      null,
      () => {
        if (on) {
          armed = null;
          act();
        } else {
          armed = { key, at: Date.now() };
          HXA.App.changed('rows');
          setTimeout(() => armed && armed.key === key && Date.now() - armed.at >= 3000 && ((armed = null), HXA.App.changed('rows')), 3100);
        }
      },
      null,
      label
    );
  }

  // a value as he reads it
  function shown(v, unit) {
    if (unit === 'px') return Math.round(v) + ' px';
    if (unit === 'deg') return Math.round(v) + '°';
    if (unit === '%') return Math.round(v) + ' %';
    if (unit === 'hue') return hueName(v);
    return String(Math.round(v * 10) / 10);
  }

  function hueName(h) {
    const names = ['red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan', 'sky', 'blue', 'violet', 'magenta', 'pink'];
    return names[Math.round((((h % 360) + 360) % 360) / 30) % 12] + ' · ' + Math.round(h) + '°';
  }

  // ── 2. layers ───────────────────────────────────────────────────

  function layerList(lightSel) {
    const st = P.state,
      n = st.plates.length;
    for (let r = 0; r < n; r++) {
      const i = n - 1 - r,
        p = st.plates[i],
        on = lightSel && i === st.sel;
      const sub = p.hidden ? 'hidden' : i === 0 ? 'bottom' : T.name(p.blend);
      sideRow(
        -1,
        r,
        p.name,
        on,
        sub,
        () => {
          if (actionsFor === i) actionsFor = -1; // a tap on the held layer leaves its menu
          HXA.App.select(i);
        },
        () => {
          actionsFor = i;
          HXA.App.select(i);
        },
        p.name + ', ' + sub + '. Tap to select, hold to move or rename'
      );
    }
  }

  function layerRows() {
    const st = P.state,
      p = st.plates[st.sel];
    if (actionsFor === st.sel) {
      dialOfActions(st.sel === 0 ? ['up'] : ['up', 'down'], a => HXA.App.plateAction(st.sel, a));
      nameLine(p, st.sel);
      hint('up and down move it in the stack');
    } else if (st.sel > 0) {
      dial(DB.blends, p.blend, b => HXA.App.setBlend(b));
      slider(p.opacity, v => HXA.App.setOpacity(v), 'opacity');
      value('opacity ' + Math.round(p.opacity * 100) + ' %', true);
      hint(T.hint(p.blend));
    } else {
      value('the photo', false);
      hint(st.plates.length > 1 ? 'the bottom layer: the frame the rest sits on' : 'add a layer to stack a picture on it');
    }
    layerList(true);
    if (st.plates.length < DB.limits.plates) sideRow(1, 0, '+ layer', false, null, () => HXA.App.addPlates(), null, 'Add a layer');
    const m = p.mask;
    sideRow(1, 1, 'mask', false, m ? (m.invert ? 'inverted' : 'on') : null, () => HXA.App.openMask('layer'), null, 'Mask on this layer');
    if (st.sel > 0) {
      sideRow(
        1,
        2,
        p.hidden ? 'show' : 'hide',
        false,
        null,
        () => HXA.App.plateAction(st.sel, p.hidden ? 'show' : 'hide'),
        null,
        'Hide or show'
      );
      sure(1, 3, 'remove', p, () => HXA.App.plateAction(st.sel, 'remove'), 'Remove this layer');
    } else if (st.plates.length === 1) sure(1, 3, 'new photo', 'restart', () => HXA.App.startOver(), 'Start over with a new photo');
  }

  // the hold menu's actions, as plain words on the params row
  function dialOfActions(names, act) {
    const y = Li.L.plateBottom + DB.rows.params,
      row = document.createElement('div');
    row.className = 'params';
    row.style.left = '101px';
    row.style.width = '200px';
    row.style.top = y - 9 + 'px';
    names.forEach(n => row.appendChild(word(n, false, null, () => act(n))));
    root.appendChild(row);
  }

  // ── 3. effects ──────────────────────────────────────────────────

  function effectList(lightSel) {
    const st = P.state,
      n = st.effects.length;
    for (let r = 0; r < n; r++) {
      const i = n - 1 - r,
        e = st.effects[i],
        on = lightSel && i === st.fxSel;
      const sub = e.hidden ? 'hidden' : e.mask && e.mask.on ? 'masked' : null;
      sideRow(
        -1,
        r,
        T.name(e.id),
        on,
        sub,
        () => {
          if (actionsFor === 100 + i) actionsFor = -1;
          HXA.App.selectEffect(i);
        },
        () => {
          actionsFor = 100 + i;
          HXA.App.selectEffect(i);
        },
        T.name(e.id) + '. Tap to select, hold to move'
      );
    }
  }

  function effectRows() {
    const st = P.state;
    if (!st.effects.length) {
      value('no effects yet', false);
      hint('tap + effect to add one');
      sideRow(1, 0, '+ effect', false, null, () => HXA.App.setMode('picker'), null, 'Add an effect');
      return;
    }
    const e = st.effects[st.fxSel],
      def = DB.effects[e.id];
    if (actionsFor === 100 + st.fxSel) {
      dialOfActions(['up', 'down'], a => HXA.App.effectAction(st.fxSel, a));
      value(T.name(e.id), true);
      hint('up runs it later, down runs it earlier');
    } else {
      const ids = def.p.map(([k]) => e.id + '.' + k);
      dial(ids, e.id + '.' + e.param, id => HXA.App.setEffectParam(id.split('.')[1]));
      const [k, min, max, , unit] = def.p.find(q => q[0] === e.param);
      slider((e.v[k] - min) / (max - min), v => HXA.App.setEffectValue(k, min + v * (max - min)), T.name(e.id + '.' + k));
      value(shown(e.v[k], unit), true);
      hint(def.centre ? T.hint(e.id) : T.hint(e.id + '.' + k));
    }
    effectList(true);
    if (st.effects.length < DB.limits.effects)
      sideRow(1, 0, '+ effect', false, null, () => HXA.App.setMode('picker'), null, 'Add an effect');
    const m = e.mask;
    sideRow(1, 1, 'mask', false, m ? (m.invert ? 'inverted' : 'on') : null, () => HXA.App.openMask('effect'), null, 'Mask on this effect');
    sideRow(
      1,
      2,
      e.hidden ? 'show' : 'hide',
      false,
      null,
      () => HXA.App.effectAction(st.fxSel, e.hidden ? 'show' : 'hide'),
      null,
      'Hide or show'
    );
    sure(1, 3, 'remove', e, () => HXA.App.effectAction(st.fxSel, 'remove'), 'Remove this effect');
  }

  // ── 4. the picker ───────────────────────────────────────────────

  function pickerRows() {
    const st = P.state,
      ids = DB.effectOrder;
    dial(ids, st.pickAt, id => HXA.App.pickerAt(id));
    value(ids.indexOf(st.pickAt) + 1 + ' of ' + ids.length + ' · swipe', false);
    hint(T.hint(st.pickAt));
    effectList(false);
    sideRow(1, 0, 'add', true, T.name(st.pickAt), () => HXA.App.addEffect(st.pickAt), null, 'Add ' + T.name(st.pickAt));
    sideRow(1, 1, 'cancel', false, null, () => HXA.App.setMode('effects'), null, 'Back without adding');
  }

  // ── 5. the mask ─────────────────────────────────────────────────

  function maskRows() {
    const st = P.state,
      owner = HXA.App.maskOwner(),
      m = owner.mask,
      prm = st.shutterParam;
    dial(['mask.size', 'mask.feather'], 'mask.' + prm, id => HXA.App.setShutterParam(id.split('.')[1]));
    if (prm === 'size') {
      slider((m.size - 0.1) / 1.1, v => HXA.App.setShutter('size', 0.1 + v * 1.1), 'mask size');
      value(Math.round(m.size * 100) + ' %', true);
    } else {
      slider(m.feather / 200, v => HXA.App.setShutter('feather', Math.round(v * 200)), 'mask feather');
      value(m.feather + ' px', true);
    }
    hint(T.hint('mask'));
    if (st.maskOf === 'layer') layerList(true);
    else effectList(true);
    sideRow(1, 0, '‹ ' + (st.maskOf === 'layer' ? owner.name : T.name(owner.id)), false, null, () => HXA.App.closeMask(), null, 'Back');
    sideRow(1, 1, 'invert', m.invert, null, () => HXA.App.toggleInvert(), null, 'Invert the mask');
    sure(1, 2, 'remove mask', m, () => HXA.App.removeShutter(), 'Remove the mask');
  }

  // ── 6. save ─────────────────────────────────────────────────────

  function saveRows(note) {
    const st = P.state,
      E = HXA.Export,
      o = E.outSize();
    dial(['original', 'post', 'story'], st.ratio, r => HXA.App.setRatio(r));
    const ready = E.isReady();
    value(note || (ready ? 'ready · tap again' : o.w + ' × ' + o.h + ' · jpeg'), !!note || ready);
    hint(ready ? 'tap it again for Save Image or Instagram' : 'drag the dashed frame to place it');
    sideRow(1, 0, 'camera roll', st.dest === 'roll', null, () => HXA.App.saveTo('roll'), null, 'Save to the camera roll, full size');
    sideRow(
      1,
      1,
      'instagram',
      st.dest === 'instagram',
      null,
      () => HXA.App.saveTo('instagram'),
      null,
      'Make the Instagram size and share it'
    );
  }

  // ── 7. adjust and looks ─────────────────────────────────────────

  function laterRows(section) {
    value(section + ' · next drop', false);
    hint(T.hint(section));
  }

  // ── build ───────────────────────────────────────────────────────

  function build(mode, note) {
    root = document.getElementById('beam');
    root.innerHTML = '';
    root.style.height = Li.L.H + 'px';
    Li.L.nodes = [];
    const st = P.state;
    if ((mode !== 'layers' || st.sel !== actionsFor) && (mode !== 'effects' || 100 + st.fxSel !== actionsFor)) actionsFor = -1;
    if (!st.plates.length || mode === 'closed') return;
    if (mode === 'layers') layerRows();
    else if (mode === 'effects') effectRows();
    else if (mode === 'picker') pickerRows();
    else if (mode === 'mask') maskRows();
    else if (mode === 'save') saveRows(note);
    else laterRows(mode);
  }

  HXA.Beam = {
    build,
    onPress,
    shown,
    clearActions: () => {
      actionsFor = -1;
    }
  };
})();
