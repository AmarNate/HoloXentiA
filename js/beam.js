/* HXA · beam
 * Contents:
 *   1. the parts: a lamp word, a row of words, the dial, the slider, the value line, the hint line, a tap that knows a hold
 *   2. layers: the stack as a row (the photo first); add, mask, hide, remove in the row under it
 *   3. effects: the picks (every effect as a preview of your picture with it); its options; mask, hide, remove
 *   5. the mask: size and feather on the dial; back, invert and remove under it
 *   6. save: original / 4:5 post / 9:16 story; camera roll and instagram
 *   7. adjust and looks: say plainly they land in α0.3
 * Everything lives inside the deck, the hologram cast up from the X, measured down from its top edge.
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

  // a row of words inside the deck, centred, held inside its edges; it scrolls sideways if it ever runs long
  // items: { text, lit, dim, tap, hold, label }
  function row(rowY, items, cls) {
    const y = Li.L.rowsTop + rowY,
      x0 = Li.edgeX(-1, y + 10) + 10,
      x1 = Li.edgeX(1, y + 10) - 10,
      box = document.createElement('div');
    box.className = 'deckRow ' + (cls || '');
    box.style.left = x0 + 'px';
    box.style.width = x1 - x0 + 'px';
    box.style.top = y - 14 + 'px';
    items.forEach(it => {
      const b = word(it.text, it.lit, null, it.tap, it.hold, it.label);
      if (it.dim) b.classList.add('dim');
      box.appendChild(b);
    });
    root.appendChild(box);
    return box;
  }

  // the dial: a row of names on one strip, the chosen one lit in the middle, the rest fading into the beam's edges;
  // swipe to turn it (it settles on the nearest), or tap a name you can see; ids go in, the chosen id comes out
  function dial(ids, selected, pick) {
    const y = Li.L.rowsTop + DB.rows.params,
      w = Math.min(Li.edgeX(1, y) - Li.edgeX(-1, y) - 16, 320),
      box = document.createElement('div'),
      strip = document.createElement('div');
    box.className = 'dial';
    box.style.left = 201 - w / 2 + 'px';
    box.style.width = w + 'px';
    box.style.top = y - 15 + 'px'; // the dial's touch box starts at the deck's top edge, never on the photo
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
      y = Li.L.rowsTop + DB.rows.slider,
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
    v.style.top = Li.L.rowsTop + DB.rows.value - 2 + 'px';
    root.appendChild(v);
    return v;
  }

  // what the thing in use does, in one or two short lines, held inside the beam's edges
  function hint(text) {
    const y = Li.L.rowsTop + DB.rows.hint,
      x0 = Li.edgeX(-1, y + 13) + 10,
      x1 = Li.edgeX(1, y + 13) - 10,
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
    b.style.top = Li.L.rowsTop + DB.rows.value - 8 + 'px';
    b.style.height = '28px';
    root.appendChild(b);
  }

  // an action that asks once more before it does something that cannot be undone; armed on the thing itself,
  // so it never carries over to another layer, effect or mask
  function sure(text, key, act, label) {
    const on = armed && armed.key === key && Date.now() - armed.at < 3000;
    return {
      text: on ? 'sure?' : text,
      lit: on,
      label,
      tap: () => {
        if (on) {
          armed = null;
          act();
          return;
        }
        armed = { key, at: Date.now() };
        HXA.App.changed('rows');
        setTimeout(() => {
          if (armed && armed.key === key && Date.now() - armed.at >= 3000) {
            armed = null;
            HXA.App.changed('rows');
          }
        }, 3100);
      }
    };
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

  // the layers, bottom first as they stack (the photo leads the row); tap to select, hold to move or rename
  function layerList(lightSel) {
    const st = P.state;
    return st.plates.map((p, i) => ({
      text: p.name,
      lit: lightSel && i === st.sel,
      dim: p.hidden,
      label: p.name + (i === 0 ? ', the photo' : ', ' + p.blend) + '. Tap to select, hold to move or rename',
      tap: () => {
        if (actionsFor === i) actionsFor = -1; // a tap on the held layer leaves its menu
        HXA.App.select(i);
      },
      hold: () => {
        actionsFor = i;
        HXA.App.select(i);
      }
    }));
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
    row(DB.rows.list, layerList(true));
    const m = p.mask,
      acts = [];
    if (st.plates.length < DB.limits.plates) acts.push({ text: '+ layer', tap: () => HXA.App.addPlates(), label: 'Add a layer' });
    acts.push({
      text: maskWord(m),
      tap: () => HXA.App.openMask('layer'),
      label: 'Mask on this layer'
    });
    if (st.sel > 0) {
      acts.push({
        text: p.hidden ? 'show' : 'hide',
        tap: () => HXA.App.plateAction(st.sel, p.hidden ? 'show' : 'hide'),
        label: 'Hide or show'
      });
      acts.push(sure('remove', p, () => HXA.App.plateAction(st.sel, 'remove'), 'Remove this layer'));
    } else if (st.plates.length === 1) acts.push(sure('new photo', 'restart', () => HXA.App.startOver(), 'Start over with a new photo'));
    row(DB.rows.actions, acts, 'actions');
  }

  // the mask's word on a layer or an effect says its state: none yet, on, inverted, or off
  function maskWord(m) {
    if (!m) return 'mask';
    if (!m.on) return 'mask · off';
    return m.invert ? 'mask · inv' : 'mask · on';
  }

  // the hold menu's actions, as plain words where the dial sits
  function dialOfActions(names, act) {
    const y = Li.L.rowsTop + DB.rows.params,
      box = document.createElement('div');
    box.className = 'deckRow menu';
    box.style.left = '101px';
    box.style.width = '200px';
    box.style.top = y - 14 + 'px';
    names.forEach(n => box.appendChild(word(n, false, null, () => act(n))));
    root.appendChild(box);
  }

  // ── 3. effects ──────────────────────────────────────────────────

  // the picks: every effect as a small preview of your picture with it, in a strip across the top of the deck;
  // the ones in your stack are lit and numbered in the order the light passes through them
  function picks() {
    const y = Li.L.deckTop + 8,
      x0 = Li.edgeX(-1, y + 60) + 6,
      x1 = Li.edgeX(1, y + 60) - 6,
      strip = document.createElement('div'),
      shots = HXA.App.previews();
    strip.className = 'picks';
    strip.style.left = x0 + 'px';
    strip.style.width = x1 - x0 + 'px';
    strip.style.top = y + 'px';
    DB.effectOrder.forEach((id, k) => strip.appendChild(pick(id, shots[k])));
    root.appendChild(strip);
    const sel = strip.querySelector('.pick.sel');
    if (sel) strip.scrollLeft = sel.offsetLeft - (strip.clientWidth - sel.offsetWidth) / 2;
  }

  function pick(id, shot) {
    const st = P.state,
      at = st.effects.findIndex(e => e.id === id),
      on = at >= 0,
      trial = on && !!st.effects[at].trial,
      sel = on && at === st.fxSel,
      b = document.createElement('button');
    b.className = 'pick' + (on && !trial ? ' on' : '') + (trial ? ' trial' : '') + (sel ? ' sel' : '');
    b.dataset.id = id;
    const c = document.createElement('canvas');
    if (shot) {
      c.width = shot.width;
      c.height = shot.height;
      c.getContext('2d').putImageData(shot, 0, 0);
    }
    const name = document.createElement('span');
    name.className = 'name ' + (sel ? 'lit' : 'off');
    name.textContent = T.name(id);
    b.append(c, name);
    if (on && !trial) {
      const n = document.createElement('span');
      n.className = 'order lit';
      n.textContent = at + 1;
      b.appendChild(n);
    }
    const tap = () => {
      if (actionsFor >= 100) actionsFor = -1;
      if (trial) return;
      if (on) HXA.App.selectEffect(at);
      else HXA.App.tryEffect(id);
    };
    const hold = () => {
      actionsFor = 100 + at;
      HXA.App.selectEffect(at);
    };
    onPress(b, tap, on && !trial ? hold : null);
    const state = trial ? ', trying it' : on ? ', number ' + (at + 1) + ' in your stack' : '';
    b.setAttribute('aria-label', T.name(id) + state + ': ' + T.hint(id));
    return b;
  }

  function effectRows() {
    const st = P.state;
    picks();
    if (!st.effects.length) {
      value('pick an effect', false);
      hint('tap a picture above to add its effect');
      return;
    }
    const e = st.effects[st.fxSel],
      def = DB.effects[e.id];
    if (actionsFor === 100 + st.fxSel) {
      dialOfActions(['earlier', 'later'], a => HXA.App.effectAction(st.fxSel, a === 'later' ? 'up' : 'down'));
      value(T.name(e.id) + ' · ' + (st.fxSel + 1) + ' of ' + st.effects.length, true);
      hint('the light passes through them in number order');
    } else {
      const ids = def.p.map(([k]) => e.id + '.' + k);
      dial(ids, e.id + '.' + e.param, id => HXA.App.setEffectParam(id.split('.')[1]));
      const [k, min, max, , unit] = def.p.find(q => q[0] === e.param);
      slider((e.v[k] - min) / (max - min), v => HXA.App.setEffectValue(k, min + v * (max - min)), T.name(e.id + '.' + k));
      value(shown(e.v[k], unit), true);
      hint(def.centre ? T.hint(e.id) : T.hint(e.id + '.' + k));
    }
    if (e.trial) {
      row(
        DB.rows.actions,
        [
          { text: 'apply ' + T.name(e.id), lit: true, tap: () => HXA.App.applyTrial(), label: 'Keep it in your stack' },
          { text: 'cancel', tap: () => HXA.App.cancelTrial(), label: 'Throw it away' }
        ],
        'actions'
      );
      return;
    }
    const m = e.mask;
    row(
      DB.rows.actions,
      [
        { text: maskWord(m), tap: () => HXA.App.openMask('effect'), label: 'Mask on this effect' },
        { text: e.hidden ? 'show' : 'hide', tap: () => HXA.App.effectAction(st.fxSel, e.hidden ? 'show' : 'hide'), label: 'Hide or show' },
        sure('remove', e, () => HXA.App.effectAction(st.fxSel, 'remove'), 'Remove this effect')
      ],
      'actions'
    );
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
    const who = st.maskOf === 'layer' ? owner.name : T.name(owner.id);
    hint(!m.on ? 'mask off: ' + who + ' shows everywhere' : who + ' shows only ' + (m.invert ? 'outside' : 'inside') + ' the oval');
    // the mask's state, plain: on or off, and a hold to compare the picture without it
    const state = row(DB.rows.list, [
      { text: 'on', lit: m.on, tap: () => HXA.App.setMaskOn(true), label: 'Mask on' },
      { text: 'off', lit: !m.on, tap: () => HXA.App.setMaskOn(false), label: 'Mask off' },
      { text: 'invert', lit: m.invert, tap: () => HXA.App.toggleInvert(), label: 'Invert the mask' },
      { text: 'hold to compare', label: 'Hold to see the picture without the mask' }
    ]);
    peek(state.lastChild);
    row(
      DB.rows.actions,
      [
        { text: 'apply', lit: true, tap: () => HXA.App.applyTrial(), label: 'Keep the mask as it is now, back to ' + who },
        { text: 'cancel', tap: () => HXA.App.cancelTrial(), label: 'Put the mask back as it was, back to ' + who },
        sure('remove mask', m, () => HXA.App.removeShutter(), 'Remove the mask')
      ],
      'actions'
    );
  }

  // while the finger is down the picture shows without the mask; let go and it is back
  function peek(b) {
    b.disabled = false;
    const on = held => HXA.App.peekMask(held);
    b.addEventListener('pointerdown', e => {
      b.setPointerCapture(e.pointerId);
      b.className = 'word lit';
      on(true);
    });
    const up = () => {
      b.className = 'word off';
      on(false);
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', e => e.preventDefault());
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
    row(
      DB.rows.actions,
      [
        { text: 'camera roll', lit: st.dest === 'roll', tap: () => HXA.App.saveTo('roll'), label: 'Save to the camera roll, full size' },
        {
          text: 'instagram',
          lit: st.dest === 'instagram',
          tap: () => HXA.App.saveTo('instagram'),
          label: 'Make the Instagram size and share it'
        }
      ],
      'actions'
    );
  }

  // ── 7. adjust and looks ─────────────────────────────────────────

  function laterRows(section) {
    value(section + ' · next drop', false);
    hint(T.hint(section));
  }

  // the deck's own surface, under its rows: a drag here belongs to the deck (app.js reads the swipe down that
  // pulls it back), so it never moves the layer underneath by accident
  function pullDown() {
    const c = document.createElement('div'),
      T = Li.L.deckTop;
    c.className = 'deckCatch';
    c.style.top = T + 'px';
    c.style.height = Li.L.deckBottom - T + 'px';
    root.appendChild(c);
  }

  // ── build ───────────────────────────────────────────────────────

  function build(mode, note) {
    root = document.getElementById('beam');
    root.innerHTML = '';
    root.style.height = Li.L.H + 'px';
    const st = P.state;
    if ((mode !== 'layers' || st.sel !== actionsFor) && (mode !== 'effects' || 100 + st.fxSel !== actionsFor)) actionsFor = -1;
    if (!st.plates.length || mode === 'closed') return;
    pullDown();
    if (mode === 'layers') layerRows();
    else if (mode === 'effects') effectRows();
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
