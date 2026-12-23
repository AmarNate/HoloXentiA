/* HXA · brush (α0.6): the hands of retouch
 * Contents:
 *   1. the pass: the strokes waiting for apply, one stroke back and forward, a pass that was dropped or cleared
 *   2. a stroke under the finger: stamp, smooth and reshape draw as it moves, blemish fix lands when it lifts
 *   3. where a blemish is filled from: the calmest skin near it that looks like the skin round it
 *   4. what is drawn over the photo: the ring, and the cross stamp copies from
 * The strokes themselves are worked out by retouch.js (paint) and reshape.js (the grid).
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const P = HXA.Plates;
  const st = () => P.state.retouch;
  const tool = () => P.state.adjParam.retouch;

  // ── 1. the pass ─────────────────────────────────────────────────

  let rev = 0, // counts every change, so two moments can be told apart (the kept bench, the file being made)
    hand = null, // the stroke under the finger
    aim = null; // where the finger is: { x, y } in stack units, { sx, sy, r } on the stage

  // retouch is the group in use: its strokes are what undo and redo step through first
  const here = () => P.state.mode === 'adjust' || (P.state.mode === 'closed' && st().ops.length + st().gone.length > 0);
  const open = () => P.state.adjGroup === 'retouch' && here();
  const bendsNow = () => HXA.Reshape.field(st().ops.filter(o => o.t === 'reshape'));

  // a stroke joins the pass. The first one notes what was already waiting in light, colour or detail: that lies under
  // it (he retouched what he saw), else retouch lies under what comes after
  function add(o) {
    const s = st();
    if (!s.ops.length) s.over = HXA.App.adjustUnder();
    s.ops = s.ops.concat([o]);
    s.gone = [];
    rev++;
  }

  // whatever the finger was doing ends here: the pass is about to change under it
  function letGo() {
    clearInterval(beat);
    hand = aim = null;
  }

  // one step back or forward inside the pass; false when there is none (then the history's own lines move)
  function step(way) {
    const s = st();
    letGo();
    if (way === 'undo') {
      if (!s.ops.length) return false;
      s.gone = s.gone.concat([s.ops.slice(-1)]);
      s.ops = s.ops.slice(0, -1);
    } else {
      if (!s.gone.length) return false;
      s.ops = s.ops.concat(s.gone[s.gone.length - 1]);
      s.gone = s.gone.slice(0, -1);
    }
    rev++;
    return true;
  }

  // the whole pass set aside in one step (clear, or adjust left without apply): one redo brings all of it back
  function setAside() {
    const s = st();
    letGo();
    if (!s.ops.length) return 0;
    const n = s.ops.length;
    s.gone = [s.ops];
    s.ops = [];
    rev++;
    return n;
  }

  // apply: the strokes go into the history, and the pass starts empty
  function applied() {
    const ops = st().ops;
    Object.assign(st(), { ops: [], gone: [], over: false });
    rev++;
    return ops;
  }

  // a new photo: nothing painted on the old one stays; the brushes keep their sizes
  function forget() {
    letGo();
    Object.assign(st(), { ops: [], gone: [], over: false, src: null, picking: false });
    HXA.Reshape.forget();
    rev++;
  }

  // ── 2. a stroke under the finger ────────────────────────────────

  const EVERY = 40; // ms: held still, enlarge, reduce and restore go on at this beat, whatever the screen's frame rate
  let before = null, // the pass as it was when the finger came down: a pinch puts all of it back
    beat = 0,
    since = 0,
    travelled = 0;

  const round = v => Math.round(v * 1e5) / 1e5; // a twenty-fifth of a pixel on a 4000 px photo

  // at: { x, y } on the photo as it came (stack units), { sx, sy } on the stage, r the radius (a share of the short side)
  function down(at) {
    const t = tool(),
      b = st().set[t];
    since = performance.now();
    travelled = 0;
    aim = at;
    before = { ...st() };
    if (t === 'stamp' && (st().picking || !st().src)) return pickSource(at);
    if (t === 'blemish') return; // it lands when the finger lifts, so he can aim first
    const F = t === 'reshape' ? null : bendsNow(),
      [x, y] = HXA.Reshape.under(F, at.x, at.y).map(round),
      o = { t, r: round(at.r), a: b.strength / 100, p: [x, y] };
    if (t === 'stamp') Object.assign(o, { dx: round(st().src.x - x), dy: round(st().src.y - y) });
    if (t === 'reshape') o.m = st().how;
    add(o);
    hand = o;
    if (t === 'reshape' && o.m !== 'push') beat = setInterval(press, EVERY);
  }

  // held: another touch where the finger is
  function press() {
    if (!hand || !aim) return;
    hand.p.push(round(aim.x), round(aim.y));
    rev++;
    HXA.Compositor.request();
  }

  function move(at) {
    const was = aim;
    aim = at;
    if (!was) return;
    travelled += Math.hypot(at.sx - was.sx, at.sy - was.sy);
    if (tool() === 'stamp' && st().picking) return pickSource(at);
    if (!hand) return;
    const F = hand.t === 'reshape' ? null : bendsNow(),
      [x, y] = HXA.Reshape.under(F, at.x, at.y).map(round),
      p = hand.p,
      b = P.state.plates[0],
      s = Math.min(b.W, b.H),
      far = Math.hypot(((x - p[p.length - 2]) * b.W) / s, ((y - p[p.length - 1]) * b.H) / s);
    // a point is kept when it is far enough from the last one to matter (a held push still follows a slow finger)
    if (far < hand.r * (hand.t === 'reshape' && hand.m !== 'push' ? 0.25 : 0.04)) return;
    p.push(x, y);
    rev++;
  }

  // the finger lifts; true when something changed. A stroke never lands once retouch is no longer what he is in
  function up() {
    const at = open() ? aim : null,
      t = tool();
    clearInterval(beat);
    aim = null;
    if (t === 'stamp' && st().picking) {
      if (!at) return true; // it was a pinch: the next tap still picks
      st().picking = false;
      rev++;
      return true;
    }
    if (t === 'blemish' && at && !hand) fix(at);
    hand = null;
    return true;
  }

  // a second finger came down (he meant to zoom), or the phone took the touch back. A stroke that had only just begun
  // never was: the pass, what waits for redo and stamp's source are what they were. One well under way ends where it is
  function cancel() {
    const held = hand && hand.m && hand.m !== 'push', // a hold stands still on purpose: only its time counts
      young = performance.now() - since < 300 || (!held && travelled < 6);
    if (before && (!hand || young)) {
      const { ops, gone, over, src, picking } = before;
      Object.assign(st(), { ops, gone, over, src, picking });
    }
    rev++;
    letGo();
  }

  // the spot under a waiting reshape, for light painted on top of it that lies under it (dodge & burn)
  const below = (x, y) => (st().over ? HXA.Reshape.under(bendsNow(), x, y) : [x, y]);

  function pickSource(at) {
    const [x, y] = HXA.Reshape.under(bendsNow(), at.x, at.y);
    Object.assign(st(), { src: { x: round(x), y: round(y) }, picking: true });
    rev++;
  }

  // ── 3. where a blemish is filled from ───────────────────────────

  function fix(at) {
    const [x, y] = HXA.Reshape.under(bendsNow(), at.x, at.y).map(round),
      r = round(at.r),
      seen = HXA.Compositor.around(x, y, r),
      from = seen ? source(seen, x, y) : [0, 0];
    add({ t: 'blemish', r, a: st().set.blemish.strength / 100, p: [x, y], dx: round(from[0]), dy: round(from[1]) });
  }

  // the points of a disc or a ring round the middle, as steps from it
  function spots(from, to) {
    const out = [],
      n = Math.ceil(to);
    for (let y = -n; y <= n; y++)
      for (let x = -n; x <= n; x++) {
        const d = Math.hypot(x, y);
        if (d >= from && d <= to) out.push([x, y]);
      }
    return out;
  }

  const DOT = HXA.Retouch.DOT,
    N = HXA.Retouch.VIEW,
    MID = N / 2,
    INNER = spots(0, DOT * 1.15),
    ROUND = spots(DOT * 1.15, DOT * 1.8);

  // the middle value of a list, colour by colour: a hair crossing the ring does not move it
  const middle = list => [0, 1, 2].map(c => list.map(v => v[c]).sort((a, b) => a - b)[list.length >> 1]);
  const gap = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

  // the place to fill from, as a step in stack units. Every place round the blemish is weighed: how calm it is inside
  // (no hair, no other spot), how near its colour is to the skin round the blemish, whether its own surroundings look
  // the same, and how far it is. The calmest near one wins; [0, 0]: no room anywhere, so only the rim fills it
  function source({ px, w, h }, x, y) {
    const read = (i, j) => {
        const k = (Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))) * 3;
        return [px[k], px[k + 1], px[k + 2]];
      },
      skin = middle(ROUND.map(([i, j]) => read(MID + i, MID + j))),
      own = ROUND.filter(([i, j]) => gap(read(MID + i, MID + j), skin) < 0.02); // the part of the ring that is skin
    let best = null;
    for (const d of [2.3, 2.8, 3.4, 4.2, 5.2])
      for (let k = 0; k < 24; k++) {
        const a = ((k + (d * 10) / 7) / 24) * Math.PI * 2,
          i = Math.round(Math.cos(a) * d * DOT),
          j = Math.round(Math.sin(a) * d * DOT),
          fx = (i / N) * w,
          fy = (j / N) * h,
          mx = (1.3 * DOT * w) / N,
          my = (1.3 * DOT * h) / N;
        if (x + fx < mx || x + fx > 1 - mx || y + fy < my || y + fy > 1 - my) continue;
        const c = cost(read, skin, own, i, j) + d * 0.00012;
        if (!best || c < best.c) best = { c, at: [fx, fy] };
      }
    return best ? best.at : [0, 0];
  }

  function cost(read, skin, own, i, j) {
    const inner = INNER.map(([a, b]) => read(MID + i + a, MID + j + b)),
      mean = [0, 1, 2].map(c => inner.reduce((t, v) => t + v[c], 0) / inner.length),
      uneven = inner.reduce((t, v) => t + gap(v, mean), 0) / inner.length,
      worst = Math.max(...inner.map(v => gap(v, mean))), // one hair through it, or one spot in it
      round = own.length
        ? own.reduce((t, [a, b]) => {
            const m = read(MID + a, MID + b),
              s = read(MID + i + a, MID + j + b);
            return t + gap([m[0] - skin[0], m[1] - skin[1], m[2] - skin[2]], [s[0] - mean[0], s[1] - mean[1], s[2] - mean[2]]);
          }, 0) / own.length
        : 0;
    return uneven + worst * 0.12 + gap(mean, skin) * 0.35 + Math.min(round, 0.02) * 0.5;
  }

  // ── 4. what is drawn over the photo ─────────────────────────────

  const circle = (x, y, r, dash) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--core)" stroke-width="1.2" ${dash ? 'stroke-dasharray="3 3"' : ''}/>`;

  // the cross stamp copies from: where he picked it; while he paints it travels with the finger (toScreen: stack to stage)
  function cross(toScreen) {
    const s = st().src;
    if (!s || P.state.mode !== 'adjust') return '';
    let at = s;
    if (hand && hand.t === 'stamp') at = { x: hand.p[hand.p.length - 2] + hand.dx, y: hand.p[hand.p.length - 1] + hand.dy };
    const [x, y] = toScreen(...HXA.Reshape.seen(bendsNow(), at.x, at.y)),
      arm = 9;
    return (
      `<path class="from" d="M${x - arm} ${y}H${x - 3}M${x + 3} ${y}H${x + arm}M${x} ${y - arm}V${y - 3}M${x} ${y + 3}V${y + arm}" ` +
      `stroke="var(--core)" stroke-width="1.6" stroke-linecap="round"/>` +
      (aim && (st().picking || hand) ? circle(x, y, aim.sr, true) : '')
    );
  }

  function marks(toScreen) {
    const picking = tool() === 'stamp' && st().picking;
    return (
      `<g class="brushRing" style="filter: drop-shadow(0 0 2px rgba(var(--beam),0.9))">` +
      (tool() === 'stamp' ? cross(toScreen) : '') +
      (aim && !picking ? circle(aim.sx, aim.sy, aim.sr, true) + `<circle cx="${aim.sx}" cy="${aim.sy}" r="1.6" fill="var(--core)"/>` : '') +
      `</g>`
    );
  }

  HXA.Brush = {
    open,
    down,
    move,
    up,
    cancel,
    step,
    setAside,
    applied,
    forget,
    marks,
    bendsNow,
    below,
    busy: () => !!aim,
    hand: () => hand,
    rev: () => rev,
    touched: () => rev++
  };
})();
