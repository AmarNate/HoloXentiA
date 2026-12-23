/* HXA · beam
 * Contents:
 *   1. the parts: a lamp word, a row of words, the dial, the slider, the value line, the hint line, a tap that knows a hold
 *   2. layers: the stack as a row (the photo first); add, mask, hide, remove in the row under it
 *   3. effects: the picks (every effect as a preview of your picture with it); its options; mask, hide, remove
 *   5. the mask: size and feather on the dial; back, invert and remove under it
 *   6. save: original / 4:5 post / 9:16 story; camera roll and instagram
 *   7. adjust: light · colour · detail · frame · retouch on a row of its own, live sliders (no apply), dodge & burn, grading,
 *      the frame's ratios and turns
 *   8. looks: picks of whole recipes, tried first like an effect; + save yours; hold one of yours to rename or remove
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
  // is he moving with the keyboard or with a finger? the last of the two decides whether the place is shown
  const keys = on => document.documentElement.classList.toggle('keys', on);
  document.addEventListener('keydown', () => keys(true), true);
  document.addEventListener(
    'pointerdown',
    () => {
      lastDown = performance.now();
      keys(false);
    },
    true
  );
  document.addEventListener(
    'click',
    e => {
      if (lastDown <= holdAt && e.detail !== 0) {
        // (a click from the keyboard, detail 0, is nobody's release)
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
    // from the keyboard: Enter is the tap, Shift and Enter the hold
    if (hold)
      btn.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || !e.shiftKey) return;
        e.preventDefault();
        hold();
      });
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
  // items: { text, lit, dim, waits, pressed, tap, hold, label }; waits: a dot after the word that takes no room (α0.6: with five
  // groups the dots pushed the row past the deck)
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
      if (it.waits) b.classList.add('waits');
      if (it.pressed) b.setAttribute('aria-pressed', !!it.lit); // one of a set, or on and off: a screen reader hears which
      box.appendChild(b);
    });
    root.appendChild(box);
    return box;
  }

  // a row that runs past the deck brings its lit word into view (the sixth layer used to be chosen out of sight)
  function showLit(box) {
    const b = box.querySelector('.lit');
    if (!b || box.scrollWidth <= box.clientWidth) return;
    box.scrollLeft = b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2;
  }

  // the dial: a row of names on one strip, the chosen one lit in the middle, the rest fading into the beam's edges;
  // swipe to turn it (it settles on the nearest), or tap a name you can see; ids go in, the chosen id comes out
  function dial(ids, selected, pick, marked, nameOf) {
    nameOf = nameOf || T.name;
    const go = id => id !== selected && pick(id);
    const y = Li.L.rowsTop + DB.rows.params,
      w = Math.min(Li.edgeX(1, y) - Li.edgeX(-1, y) - 16, 320),
      box = document.createElement('div'),
      strip = document.createElement('div');
    box.className = 'dial';
    box.style.left = 201 - w / 2 + 'px';
    box.style.width = w + 'px';
    box.style.top = y - 15 + 'px'; // the dial's touch box starts at the deck's top edge, never on the photo
    strip.className = 'strip';
    // an option he has changed wears a dot, so he can see at a glance what he touched
    ids.forEach(id => strip.appendChild(word(nameOf(id) + (marked && marked.includes(id) ? ' •' : ''), id === selected, null, null, null)));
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
        go(ids[kids.indexOf(near)]);
      }
    );
    dialKeys(box, kids, ids, selected, go);
  }

  // the dial for the keyboard and a screen reader: a list, one stop for Tab, the arrows turn it
  function dialKeys(box, kids, ids, selected, go) {
    const at = Math.max(0, ids.indexOf(selected));
    box.tabIndex = 0;
    box.dataset.key = 'dial';
    box.setAttribute('role', 'listbox');
    box.setAttribute('aria-orientation', 'horizontal');
    box.setAttribute('aria-label', 'options');
    kids.forEach((k, i) => {
      k.id = 'opt-' + i;
      k.setAttribute('role', 'option');
      k.setAttribute('aria-selected', i === at);
    });
    box.setAttribute('aria-activedescendant', 'opt-' + at);
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: ids.length - 1 };
    box.addEventListener('keydown', e => {
      if (!(e.key in to)) return;
      e.preventDefault();
      go(ids[Math.max(0, Math.min(ids.length - 1, to[e.key]))]);
    });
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
  // o.centre: the fill runs from a tick in the middle (options that go both ways); o.hue: the track is the rainbow;
  // o.row: which row it sits on; o.end: called when the finger lifts
  function slider(v, change, label, o) {
    o = o || {};
    const p = Li.L.plate,
      y = Li.L.rowsTop + (o.row === undefined ? DB.rows.slider : o.row),
      narrow = p.w < 160, // a very narrow photo (a thin crop): the slider takes the deck's width instead
      x0 = narrow ? Li.edgeX(-1, y) + 14 : Math.max(p.x + 38, Li.edgeX(-1, y) + 14),
      w = (narrow ? Li.edgeX(1, y) - 14 : Math.min(p.x + p.w - 38, Li.edgeX(1, y) - 14)) - x0,
      t = document.createElement('div');
    t.className = 'track';
    t.setAttribute('role', 'slider');
    t.setAttribute('aria-label', label);
    t.setAttribute('aria-valuemin', 0);
    t.setAttribute('aria-valuemax', 100);
    t.tabIndex = 0;
    t.dataset.key = 'slider ' + label;
    t.style.left = x0 + 'px';
    t.style.width = w + 'px';
    t.style.top = y - 15 + 'px';
    t.innerHTML = '<div class="dots"></div><div class="fill"></div><div class="knob"></div>';
    if (o.centre) t.classList.add('centre');
    if (o.hue) t.classList.add('hue');
    const fill = t.querySelector('.fill'),
      knob = t.querySelector('.knob');
    const set = val => {
      v = val;
      t.setAttribute('aria-valuenow', Math.round(val * 100));
      const a = o.centre ? Math.min(val, 0.5) : 0,
        b = o.centre ? Math.max(val, 0.5) : val;
      fill.style.left = a * w + 'px';
      fill.style.width = (b - a) * w + 'px';
      knob.style.left = val * w + 'px';
      if (o.hue) knob.style.setProperty('--hue', Math.round(val * 360));
    };
    set(v);
    const move = e => {
      const r = t.getBoundingClientRect(),
        val = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      turnTo(val);
    };
    // the value line says what it is now; a screen reader hears the same words (α0.5.1: it kept hearing the first one)
    const turnTo = val => {
      set(val);
      change(val);
      say(t);
    };
    t.addEventListener('keydown', e => {
      const step = (e.shiftKey ? 10 : 1) / 100,
        by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: 0.1, PageDown: -0.1, Home: -1, End: 1 }[e.key];
      if (!by) return;
      e.preventDefault();
      turnTo(Math.max(0, Math.min(1, v + by)));
    });
    t.addEventListener('keyup', e => o.end && /^(Arrow|Page|Home|End)/.test(e.key) && o.end());
    t.addEventListener('pointerdown', e => {
      t.setPointerCapture(e.pointerId);
      move(e);
    });
    t.addEventListener('pointermove', e => {
      if (t.hasPointerCapture(e.pointerId)) move(e);
    });
    if (o.end) t.addEventListener('pointerup', () => o.end());
    root.appendChild(t);
  }

  function say(t) {
    const line = document.getElementById('valueLine');
    if (line) t.setAttribute('aria-valuetext', line.textContent);
  }

  function value(text, lit) {
    const v = document.createElement('div');
    v.className = 'value ' + (lit ? 'lit' : 'off');
    v.id = 'valueLine';
    v.textContent = text;
    v.style.left = '71px';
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
    b.style.left = '71px';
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
    showLit(row(DB.rows.list, layerList(true)));
    const m = p.mask,
      acts = [];
    acts.push({ text: '+ layer', tap: () => HXA.App.addPlates(), label: 'Add a layer' }); // no cap (19 Dec 2026)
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

  // a pick: lit and numbered when its effect is in the history (the number is its newest line), a dashed frame while
  // it is being tried; a tap tries it (again, with the settings it was last applied with)
  function pick(id, shot) {
    const st = P.state,
      tried = st.effects[0],
      trial = !!tried && tried.id === id,
      b = document.createElement('button');
    let at = -1;
    HXA.History.done().forEach((l, k) => l.kind === 'effect' && l.e.id === id && (at = k));
    const on = at >= 0;
    b.className = 'pick' + (on && !trial ? ' on' : '') + (trial ? ' trial sel' : '');
    b.dataset.id = id;
    const c = document.createElement('canvas');
    if (shot) {
      c.width = shot.width;
      c.height = shot.height;
      c.getContext('2d').putImageData(shot, 0, 0);
    }
    const name = document.createElement('span');
    name.className = 'name ' + (trial ? 'lit' : 'off');
    name.textContent = T.name(id);
    b.append(c, name);
    if (on && !trial) {
      const n = document.createElement('span');
      n.className = 'order lit';
      n.textContent = at + 1;
      b.appendChild(n);
    }
    onPress(b, () => !trial && HXA.App.tryEffect(id));
    const state = trial ? ', trying it' : on ? ', line ' + (at + 1) + ' of your history' : '';
    b.setAttribute('aria-label', T.name(id) + state + ': ' + T.hint(id));
    return b;
  }

  // the effect being tried: its options on the dial and slider, then apply · mask · cancel; with none, the strip
  function effectRows() {
    const st = P.state;
    picks();
    const e = st.effects[st.fxSel];
    if (!e) {
      value('pick an effect', false);
      hint(HXA.History.canUndo() ? 'tap a picture to try its effect on top of what you did' : 'tap a picture above to add its effect');
      return;
    }
    const def = DB.effects[e.id],
      ids = def.p.filter(q => q[4] !== 'seed').map(([k]) => e.id + '.' + k); // a seed is rolled, never slid
    dial(ids, e.id + '.' + e.param, id => HXA.App.setEffectParam(id.split('.')[1]));
    const [k, min, max, , unit] = def.p.find(q => q[0] === e.param);
    slider((e.v[k] - min) / (max - min), v => HXA.App.setEffectValue(k, min + v * (max - min)), T.name(e.id + '.' + k));
    value(shown(e.v[k], unit), true);
    hint(def.centre ? T.hint(e.id) : T.hint(e.id + '.' + k));
    // what the effect being tried can carry sits one row up, where the deck is wider; apply and cancel on the bottom
    // row, where they always are (α0.5: with mask added the bottom row ran past the deck on bokeh and glitch)
    row(DB.rows.list, [
      { text: maskWord(e.mask), tap: () => HXA.App.openMask('effect'), label: 'A mask on this effect, kept with it when you apply' },
      ...(e.id === 'glitch' ? [{ text: 'reroll', tap: () => HXA.App.reroll(), label: 'A new random glitch' }] : [])
    ]);
    row(
      DB.rows.actions,
      [
        { text: 'apply ' + T.name(e.id), lit: true, tap: () => HXA.App.applyTrial(), label: 'Keep it: a line in your history' },
        { text: 'cancel', tap: () => HXA.App.cancelTrial(), label: 'Throw it away' }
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
    peek(state.lastChild, held => HXA.App.peekMask(held));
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
  // held: on(true) while the finger is down, on(false) when it lifts
  function peek(b, on) {
    b.disabled = false;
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
    b.addEventListener('lostpointercapture', up);
    // from the keyboard: Space or Enter held
    b.addEventListener('keydown', e => {
      if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return;
      e.preventDefault();
      b.className = 'word lit';
      on(true);
    });
    b.addEventListener('keyup', up);
    b.addEventListener('blur', up);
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
    const less = E.limitNote();
    hint(
      ready
        ? 'tap it again for Save Image or Instagram'
        : less
          ? 'your photo is bigger: ' +
            (less === 'graphics limit' ? 'this is the most this device can draw' : less.replace(/^saved at/, 'HXA saves up to'))
          : st.ratio === 'original'
            ? 'the whole picture, as you framed it'
            : 'drag the dashed frame to place it'
    );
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

  // ── 7. adjust ───────────────────────────────────────────────────

  const A = DB.adjust;

  // a value as he reads it: stops with a sign, plain numbers with a sign, degrees with one decimal
  function adjShown(v, unit) {
    if (unit === 'ev') return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
    if (unit === 'deg') return (Math.round(v * 10) / 10).toFixed(1) + '°';
    const r = Math.round(v);
    return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r);
  }

  // hold to compare: the picture without adjust while the finger is down
  function compareItem(row) {
    const b = row.querySelector('[data-compare]');
    if (b) peek(b, held => HXA.App.compare(held));
  }

  function adjustRows() {
    const st = P.state,
      g = st.adjGroup,
      prm = st.adjParam[g];
    // α0.5: apply sits at the end of the groups row, the one place every adjust layout shares; it sets the group in
    // use down as a line in the history (dim while that group has nothing waiting)
    const waits = HXA.App.groupWaiting(g),
      gr = row(
        -26,
        A.groups
          .map(id => ({
            text: T.adjName(id),
            waits: id !== g && HXA.App.groupWaiting(id),
            lit: id === g,
            tap: () => HXA.App.setAdjGroup(id),
            label: T.adjName(id) + (HXA.App.groupWaiting(id) ? ', not applied yet' : '') + ': ' + T.adjHint(id)
          }))
          .concat([
            { text: 'apply', lit: waits, tap: () => HXA.App.applyAdjust(g), label: 'Apply ' + T.adjName(g) + ': a line in your history' }
          ]),
        'groups'
      );
    const ap = gr.lastChild;
    ap.disabled = !waits;
    if (!waits) ap.classList.add('dim');
    const ids = A[g].map(q => q[0]);
    dial(
      ids,
      prm,
      id => HXA.App.setAdjParam(id),
      ids.filter(id => HXA.App.adjChanged(id)),
      T.adjName
    );
    if (g === 'frame') return frameRows(prm);
    if (g === 'retouch') return retouchRows(prm);
    if (prm === 'dodge') return dodgeRows();
    if (prm === 'grading') return gradingRows();
    const [k, min, max, , unit] = A[g].find(q => q[0] === prm),
      v = st.adj[k];
    slider((v - min) / (max - min), x => HXA.App.setAdjValue(k, min + x * (max - min)), T.adjName(k), {
      centre: min < 0,
      end: () => HXA.App.changed('rows')
    });
    value(adjShown(v, unit), true);
    hint(T.adjHint(k));
    // one row up from the bottom, where the deck is wider: three words with room round them
    const acts = row(
      DB.rows.list,
      [
        { text: 'reset', tap: () => HXA.App.resetAdj(k), label: 'Put ' + T.adjName(k) + ' back' },
        { text: 'hold to compare', label: 'Hold to see the picture without adjust' },
        sure('reset all', 'adjust-all', () => HXA.App.resetAdjAll(), 'Put light, colour and detail back')
      ],
      'actions'
    );
    acts.children[1].dataset.compare = '1';
    compareItem(acts);
  }

  // dodge & burn: the slider moves the brush's size or strength; paint on the photo
  function dodgeRows() {
    const b = P.state.brush,
      [min, max] = DB.brush[b.param];
    slider((b[b.param] - min) / (max - min), x => HXA.App.setBrushValue(min + x * (max - min)), 'brush ' + b.param);
    value(brushShown(b.param, b), true);
    hint(T.hint('dodge.' + b.mode));
    row(DB.rows.list, [
      { text: 'dodge', lit: b.mode === 'dodge', tap: () => HXA.App.setBrushMode('dodge'), label: 'Paint light on' },
      { text: 'burn', lit: b.mode === 'burn', tap: () => HXA.App.setBrushMode('burn'), label: 'Paint light off' },
      { text: 'erase', lit: b.mode === 'erase', tap: () => HXA.App.setBrushMode('erase'), label: 'Rub out what you painted' },
      sure('clear', 'strokes', () => HXA.App.clearStrokes(), 'Take every stroke away')
    ]);
    brushRow(b.param, HXA.App.setBrushParam, 'Hold to see the picture without adjust');
  }

  // what the slider moves on a brush, as he reads it
  const brushShown = (k, b) => (k === 'size' ? 'size ' + Math.round(b.size) + ' px' : 'strength ' + Math.round(b.strength) + ' %');

  // retouch (α0.6), like dodge & burn: the slider is the brush's size or strength, and he works on the photo. Stamp has
  // the word that picks its source, reshape the four things it does
  function retouchRows(t) {
    const r = P.state.retouch,
      b = r.set[t],
      [min, max] = DB.retouch.tools[t][r.param],
      pick = t === 'stamp' && (r.picking || !r.src);
    slider((b[r.param] - min) / (max - min), x => HXA.App.setRetouchValue(min + x * (max - min)), 'brush ' + r.param);
    value(brushShown(r.param, b), true);
    hint(T.hint(pick ? 'stamp.pick' : t === 'reshape' ? 'reshape.' + r.how : t));
    const does = DB.retouch.modes.map(m => {
      const id = 'reshape.' + m;
      return { text: m, pressed: true, lit: r.how === m, tap: () => HXA.App.setReshape(m), label: T.name(id) + ': ' + T.hint(id) };
    });
    const source = [
      { text: 'source', pressed: true, lit: pick, tap: () => HXA.App.pickSource(), label: 'Pick the spot stamp copies from' }
    ];
    row(
      DB.rows.list,
      (t === 'reshape' ? does : t === 'stamp' ? source : []).concat([
        sure('clear', 'retouch', () => HXA.App.clearRetouch(), 'Take every stroke away')
      ]),
      'tools'
    );
    brushRow(r.param, HXA.App.setRetouchParam, 'Hold to see the picture without the strokes');
  }

  // the bottom row every brush shares: what the slider moves, and hold to compare
  function brushRow(param, pickParam, compareLabel) {
    const acts = row(
      DB.rows.actions,
      [
        { text: 'size', pressed: true, lit: param === 'size', tap: () => pickParam('size'), label: 'The slider sizes the brush' },
        {
          text: 'strength',
          pressed: true,
          lit: param === 'strength',
          tap: () => pickParam('strength'),
          label: 'The slider sets how strong a stroke is'
        },
        { text: 'hold to compare', label: compareLabel }
      ],
      'actions'
    );
    acts.children[2].dataset.compare = '1';
    compareItem(acts);
  }

  // grading: the tone on the bottom row, its colour on the rainbow, how much on the slider under the hint
  function gradingRows() {
    const st = P.state,
      t = st.tone,
      gr = st.adj.grade[t];
    slider(gr.h / 360, x => HXA.App.setGrade('h', x * 360), t + ' colour', { hue: true, end: () => HXA.App.changed('rows') });
    value(t + ' · ' + hueName(gr.h).split(' · ')[0] + ' · ' + Math.round(gr.a) + ' %', true);
    hint(T.hint('grading.' + t));
    slider(gr.a / 100, x => HXA.App.setGrade('a', x * 100), t + ' amount', { row: DB.rows.list, end: () => HXA.App.changed('rows') });
    row(
      DB.rows.actions,
      A.tones.map(id => ({ text: id, lit: id === t, tap: () => HXA.App.setTone(id), label: 'Grade the ' + id })),
      'actions'
    );
  }

  // the frame: straighten on the slider; the crop's shape on the list row; the turns under it
  function frameRows(prm) {
    const f = P.state.frame;
    if (prm === 'straighten') {
      slider((f.angle + 45) / 90, x => HXA.App.setStraighten(-45 + x * 90), 'straighten', {
        centre: true,
        end: () => HXA.App.changed('rows')
      });
      value(adjShown(f.angle, 'deg'), true);
    } else if (prm === 'vertical' || prm === 'horizontal') {
      const v = (prm === 'vertical' ? f.pv : f.ph) || 0;
      slider((v + 100) / 200, x => HXA.App.setTip(prm, -100 + x * 200), prm, { centre: true, end: () => HXA.App.changed('rows') });
      value(adjShown(v, 'x'), true);
    } else if (prm === 'crop') {
      const sz = HXA.Frame.size(false);
      value(Math.round(sz.w) + ' × ' + Math.round(sz.h), true);
    } else if (prm === 'rotate') value(f.rot * 90 + '°', true);
    else value(f.flip ? 'mirrored' : 'as taken', true);
    hint(T.hint(prm));
    row(
      DB.rows.list,
      Object.keys(A.ratios).map(r => ({ text: r, lit: r === f.ratio, tap: () => HXA.App.setFrameRatio(r), label: 'Crop shape ' + r }))
    );
    row(
      DB.rows.actions,
      [
        { text: 'rotate ↻', tap: () => HXA.App.turnFrame(), label: 'Turn a quarter clockwise' },
        { text: 'flip ⇋', tap: () => HXA.App.flipFrame(), label: 'Mirror left to right' },
        sure('reset frame', 'frame', () => HXA.App.resetFrame(), 'Put the frame back as the photo came')
      ],
      'actions'
    );
  }

  // ── 8. looks ────────────────────────────────────────────────────

  // α0.5: 'none' leads the strip (no look on top); the look applied now wears the lit frame
  function lookPick(L, shot, i) {
    const st = P.state,
      trial = !!st.look && (L.none ? !!st.look.none : !st.look.none && st.look.at === i),
      held = actionsFor === 200 + i,
      applied = !L.save && HXA.App.lookApplied() === (L.none ? -1 : i),
      b = document.createElement('button');
    b.className = 'pick' + (trial ? ' trial sel' : '') + (held ? ' sel on' : '') + (applied && !trial && !held ? ' on' : '');
    b.dataset.id = L.name;
    const c = document.createElement('canvas');
    if (shot) {
      c.width = shot.width;
      c.height = shot.height;
      c.getContext('2d').putImageData(shot, 0, 0);
    } else {
      // + save yours: a dashed frame with a plus, drawn in the beam's light
      c.width = c.height = 108;
      const g = c.getContext('2d'),
        col = 'rgb(' + (st.colour || P.lamps(DB.beamCool)).beam.join(',') + ')';
      g.strokeStyle = col;
      g.lineWidth = 3;
      g.setLineDash([6, 6]);
      g.strokeRect(8, 8, 92, 92);
      g.setLineDash([]);
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(54, 34);
      g.lineTo(54, 74);
      g.moveTo(34, 54);
      g.lineTo(74, 54);
      g.stroke();
    }
    const name = document.createElement('span');
    name.className = 'name ' + (trial || held ? 'lit' : 'off');
    name.textContent = L.name;
    b.append(c, name);
    if (L.save) {
      onPress(b, () => HXA.App.saveYours());
      b.setAttribute('aria-label', 'Save what you have now as a look of your own');
    } else if (L.none) {
      onPress(b, () => !trial && HXA.App.tryLook(-1));
      b.setAttribute('aria-label', 'none' + (trial ? ', trying it' : '') + ': ' + T.hint('look.none'));
    } else {
      onPress(
        b,
        () => {
          if (actionsFor >= 200) actionsFor = -1;
          if (!trial) HXA.App.tryLook(i);
        },
        L.yours
          ? () => {
              HXA.App.cancelLook();
              actionsFor = 200 + i;
              HXA.App.changed('rows');
            }
          : null
      );
      b.setAttribute(
        'aria-label',
        L.name + (trial ? ', trying it' : '') + ': ' + (L.yours ? 'one of yours, hold to rename or remove' : T.hint('look.' + L.name))
      );
    }
    return b;
  }

  function looksRows(note) {
    const st = P.state,
      list = HXA.App.lookList(),
      shots = HXA.App.lookShots(),
      y = Li.L.deckTop + 8,
      x0 = Li.edgeX(-1, y + 60) + 6,
      x1 = Li.edgeX(1, y + 60) - 6,
      strip = document.createElement('div');
    strip.className = 'picks';
    strip.style.left = x0 + 'px';
    strip.style.width = x1 - x0 + 'px';
    strip.style.top = y + 'px';
    strip.appendChild(lookPick({ name: 'none', none: true }, shots[0], -1));
    list.forEach((L, i) => strip.appendChild(lookPick(L, shots[i + 1], i)));
    strip.appendChild(lookPick({ name: '+ save yours', save: true }, null, -1));
    root.appendChild(strip);
    const sel = strip.querySelector('.pick.sel');
    if (sel) strip.scrollLeft = sel.offsetLeft - (strip.clientWidth - sel.offsetWidth) / 2;
    if (st.look && st.look.none) {
      value('no look on top', true);
      hint(T.hint('look.none'));
      row(
        DB.rows.actions,
        [
          { text: 'apply', lit: true, tap: () => HXA.App.applyLook(), label: 'Take the look off: a line in your history' },
          { text: 'cancel', tap: () => HXA.App.cancelLook(), label: 'Keep the look you had' }
        ],
        'actions'
      );
      return;
    }
    if (st.look) {
      const L = list[st.look.at];
      slider(st.look.strength, x => HXA.App.setLookStrength(x), 'strength', { end: () => HXA.App.changed('rows') });
      value('strength ' + Math.round(st.look.strength * 100) + ' %', true);
      hint(L.yours ? 'your light, colour and effects as one look' : T.hint('look.' + L.name));
      row(
        DB.rows.actions,
        [
          { text: 'apply ' + L.name, lit: true, tap: () => HXA.App.applyLook(), label: 'Keep this look' },
          { text: 'cancel', tap: () => HXA.App.cancelLook(), label: 'Throw it away' }
        ],
        'actions'
      );
      return;
    }
    if (actionsFor >= 200 && list[actionsFor - 200]) {
      const i = actionsFor - 200,
        L = list[i];
      value(note || L.name, true);
      hint('your own look: rename it or remove it');
      row(
        DB.rows.actions,
        [
          { text: 'rename', tap: () => HXA.App.renameYours(i), label: 'Rename ' + L.name },
          sure('remove', 'yours-' + L.name, () => HXA.App.removeYours(i), 'Remove ' + L.name)
        ],
        'actions'
      );
      return;
    }
    value(note || 'pick a look', !!note);
    hint('a look lies on top of everything you did');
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

  // save while something is still being tried: one question, three answers (his pick, 20 Dec 2026)
  function askRows() {
    const what = P.state.asking;
    value('apply ' + what + ' first?', true);
    hint('the save keeps only what is applied');
    // one row up from the bottom, where the deck is wide enough for three answers with room round them
    row(
      DB.rows.list,
      [
        { text: 'apply and save', lit: true, tap: () => HXA.App.answerSave('apply'), label: 'Apply it, then save' },
        { text: 'save without', tap: () => HXA.App.answerSave('without'), label: 'Throw it away, then save' },
        { text: 'stay', tap: () => HXA.App.answerSave('stay'), label: 'Stay and keep working' }
      ],
      'actions'
    );
  }

  // ── build ───────────────────────────────────────────────────────

  function build(mode, note) {
    root = document.getElementById('beam');
    const back = focusedKey();
    root.innerHTML = '';
    root.style.height = Li.L.H + 'px';
    const st = P.state;
    if ((mode !== 'layers' || st.sel !== actionsFor) && (mode !== 'looks' || actionsFor < 200)) actionsFor = -1;
    // the rows are rebuilt under a held compare: its button is gone, so the hold ends with it
    if (st.comparing) {
      st.comparing = false;
      HXA.Compositor.request();
    }
    if (!st.plates.length || mode === 'closed') return;
    pullDown();
    if (st.asking) askRows();
    else if (mode === 'layers') layerRows();
    else if (mode === 'effects') effectRows();
    else if (mode === 'mask') maskRows();
    else if (mode === 'save') saveRows(note);
    else if (mode === 'adjust') adjustRows();
    else if (mode === 'looks') looksRows(note);
    root.querySelectorAll('.track').forEach(say);
    if (back && document.documentElement.classList.contains('keys')) refocus(back);
  }

  // the rows are built anew after every tap: whoever moves with the keyboard keeps their place
  const keyOf = e => e.dataset.key || e.dataset.id || e.getAttribute('aria-label') || e.textContent;
  function focusedKey() {
    const e = document.activeElement;
    return e && root.contains(e) ? keyOf(e) : null;
  }
  function refocus(key) {
    const all = [...root.querySelectorAll('button:not(:disabled), [tabindex]')],
      e = all.find(x => keyOf(x) === key) || all.find(x => x.dataset.key === 'dial') || all[0];
    if (e) e.focus({ preventScroll: true });
  }

  HXA.Beam = {
    build,
    onPress,
    shown,
    adjShown,
    brushShown,
    hueName,
    clearActions: () => {
      actionsFor = -1;
    },
    holdLook: i => {
      actionsFor = 200 + i;
    }
  };
})();
