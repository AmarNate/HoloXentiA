/* HXA · history (α0.5)
 * Contents:
 *   1. the list: every apply adds one line, in his order; undo and redo walk along it
 *   2. what the list says now: the steps done to the picture, the look on top, the frame
 *   3. the steps on the screen: the done lines kept baked, what is being tried drawn live on top
 *   4. running a list of steps on the graphics chip
 * A line is one of:
 *   { kind: 'effect', e }                  an effect with its settings and its mask
 *   { kind: 'adjust', section, adj, strokes } one section of adjust (light keeps the dodge & burn it was applied with)
 *   { kind: 'look', name, recipe, strength } or { kind: 'look', none: true }   the look laid on top of everything
 *   { kind: 'frame', frame }               the crop, level, turn and mirror (always the last copy)
 * Effects and adjust lines run in his order on the stacked layers. A look is never in that order: the newest look
 * line is laid on top of all of them (his ruling, 18 Dec 2026). The newest frame line is the frame.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const P = HXA.Plates;

  // ── 1. the list ─────────────────────────────────────────────────

  // a deep copy of anything the lines keep, so later changes on the bench never reach a line
  const copy = v => JSON.parse(JSON.stringify(v));
  // a line or a look with no dodge & burn of its own: the live strokes are only ever adjust's waiting ones
  const NO_STROKES = { painted: false };

  // every line done so far (the ones past 'at' wait for redo)
  const done = () => P.state.lines.slice(0, P.state.at);

  // a new line: anything waiting for redo is gone, as in every editor
  function add(line) {
    const st = P.state;
    st.lines.slice(st.at).forEach(forget); // the lines waiting for redo are gone: their stroke pictures with them
    st.lines = st.lines.slice(0, st.at);
    st.lines.push(line);
    st.at = st.lines.length;
    st.hrev++;
  }

  function undo() {
    const st = P.state;
    if (!st.at) return false;
    st.at--;
    st.hrev++;
    return true;
  }

  function redo() {
    const st = P.state;
    if (st.at >= st.lines.length) return false;
    st.at++;
    st.hrev++;
    return true;
  }

  // a kept bench coming back (keep.js): its lines, and how far along them he was
  function take(lines, at) {
    clear();
    P.state.lines = lines;
    P.state.at = Math.max(0, Math.min(at, lines.length));
  }

  // a line leaving the list frees what it holds on the graphics chip (light's strokes; review, α0.5)
  function forget(l) {
    if (l.strokes) HXA.Adjust.forgetLine(l.strokes);
  }

  // a new photo at the bottom of the layers: the frame lines and light's strokes belonged to the old one and go;
  // every other line stays, in its place (review, α0.5: α0.4.1 kept adjust and effects through this too)
  function forgetPhoto() {
    const st = P.state;
    let at = st.at;
    st.lines = st.lines.filter((l, i) => {
      forget(l);
      if (l.strokes) l.strokes = null;
      if (l.kind !== 'frame') return true;
      if (i < st.at) at--;
      return false;
    });
    st.at = at;
    st.hrev++;
  }

  // a new photo: a new list
  function clear() {
    const st = P.state;
    st.lines.forEach(forget);
    st.lines = [];
    st.at = 0;
    st.hrev++;
  }

  // ── 2. what the list says now ───────────────────────────────────

  // a recipe ({ adj, effects } as a look keeps it, or { steps } as yours keeps a history) as steps;
  // always: its adjust shows even while compare is held (a preview, a line already applied)
  function ofRecipe(r, always) {
    if (r.steps) return r.steps.map(s => (s.kind === 'adjust' ? { ...s, always: true, strokes: NO_STROKES } : s));
    return [{ kind: 'adjust', adj: r.adj, always, strokes: NO_STROKES }].concat(r.effects.map(e => ({ kind: 'effect', e })));
  }

  // a done line as the step it runs (looks and frames are not steps in the order)
  function stepOf(l) {
    if (l.kind === 'effect') return { kind: 'effect', e: l.e };
    if (l.kind === 'adjust') return { kind: 'adjust', adj: l.adj, strokes: l.strokes || NO_STROKES, always: true };
    return null;
  }

  // the steps every done line runs, in his order
  const doneSteps = () => done().map(stepOf).filter(Boolean);

  // the newest done line of a kind
  function newest(kind) {
    const d = done();
    for (let i = d.length - 1; i >= 0; i--) if (d[i].kind === kind) return d[i];
    return null;
  }

  // the frame the list holds (the newest frame line), else the photo as it came
  const frame = () => {
    const f = newest('frame');
    return f ? copy(f.frame) : P.freshFrame();
  };

  // the look laid on top: one being tried wins over the one applied; null when there is none
  function lookOnTop() {
    const st = P.state,
      L = st.look;
    if (L) return L.none ? null : HXA.App.lookRecipe(L.at, L.strength);
    const n = newest('look');
    return n && !n.none ? HXA.App.atStrength(n.recipe, n.strength) : null;
  }

  // what is being worked on and not applied yet, drawn live over the done lines: adjust's waiting changes,
  // the effect being tried (with its mask), then the look on top
  function live() {
    const st = P.state,
      out = [{ kind: 'adjust', adj: st.adj }];
    st.effects.forEach(e => out.push({ kind: 'effect', e }));
    const L = lookOnTop();
    return L ? out.concat(ofRecipe(L, true)) : out;
  }

  // everything on the picture now, as steps: the done lines, then the live ones (the save runs this)
  const now = () => doneSteps().concat(live());

  // ── 3. the steps on the screen ──────────────────────────────────

  // the done lines worked out once and kept (baked), so ten applied effects cost what none cost while he works;
  // they are worked out again only when the layers under them, the list or the size changes
  let bakeT = null,
    bakeKey = '';

  // the lines the bake holds, first to last
  let baked = [];

  // everything the baked picture depends on besides the list: the layers as they stand
  const layersKey = () => JSON.stringify(P.state.plates.map(p => [p.uid, p.blend, p.opacity, p.scale, p.move, p.hidden, p.mask]));

  // everything that decides the picture, as one text: two equal texts are the same picture (a file made for another
  // text is not handed over; the kept bench is written again only when it changes)
  function pictureKey() {
    const st = P.state;
    return JSON.stringify([layersKey(), st.hrev, st.at, st.adj, st.frame, st.effects, st.look, HXA.Adjust.strokesRev()]);
  }

  // the picture on the screen: layers in 'from', then the done lines (from the bake), then the live steps.
  // α0.5.1: a line added on top (an apply, a redo) runs alone on the bake; before, every line under it ran again
  function screen(ctx, from, to) {
    const lines = done().filter(stepOf);
    if (!lines.length) return run(ctx, live(), from, to);
    const key = from.w + 'x' + from.h + '|' + layersKey(),
      fits = bakeT && key === bakeKey && baked.length <= lines.length && baked.every((l, i) => l === lines[i]);
    if (fits && baked.length === lines.length) {
      // nothing live on top (no waiting adjust, no trial, no look): the bake is the picture, no copy needed
      if (liveIdle()) return [bakeT, from];
      HXA.Compositor.copyInto(bakeT, from);
      return run(ctx, live(), from, to);
    }
    if (fits) HXA.Compositor.copyInto(bakeT, from);
    const more = lines.slice(fits ? baked.length : 0).map(stepOf);
    [from, to] = run(ctx, more, from, to);
    if (!bakeT || bakeT.w !== from.w || bakeT.h !== from.h) {
      HXA.GL.free(ctx, bakeT);
      bakeT = null;
      bakeT = HXA.GL.target(ctx, from.w, from.h);
    }
    HXA.Compositor.copyInto(from, bakeT);
    bakeKey = key;
    baked = lines;
    bakes++;
    return run(ctx, live(), from, to);
  }

  // whether the live steps would leave the picture as it is
  const liveIdle = () => !P.state.effects.length && !lookOnTop() && (P.state.comparing || HXA.Adjust.idle(P.state.adj));

  // the graphics chip was rebuilt: the bake is made again when needed (adjust.js drops the lines' strokes itself)
  function reset() {
    bakeT = null;
    bakeKey = '';
    baked = [];
  }

  // how many times the bake was worked out (the check reads it: it must not grow while nothing under it changes)
  let bakes = 0;

  // ── 4. running steps ────────────────────────────────────────────

  // every step from 'from', ping-ponging with 'to'; returns [the finished picture, the spare buffer]
  function run(ctx, steps, from, to) {
    for (const s of steps) {
      if (s.kind === 'adjust') [from, to] = HXA.Adjust.run(ctx, s.adj, from, to, s.always, s.strokes);
      else if (s.kind === 'effect') [from, to] = HXA.FX.run(ctx, [s.e], from, to);
    }
    return [from, to];
  }

  HXA.History = {
    add,
    forgetPhoto,
    undo,
    redo,
    take,
    pictureKey,
    clear,
    copy,
    done,
    doneSteps,
    newest,
    frame,
    live,
    now,
    ofRecipe,
    run,
    screen,
    reset,
    bakes: () => bakes,
    canUndo: () => P.state.at,
    canRedo: () => P.state.lines.length - P.state.at
  };
})();
