/* HXA · reshape (α0.6)
 * Contents:
 *   1. the grid: for every point of the picture, where its light comes from (nothing moved = the point itself)
 *   2. one touch of the brush on the grid: push, enlarge, reduce, restore
 *   3. strokes into a grid: a growing stroke adds only its new touches; the last few grids stay at hand
 *   4. the maps: a point he sees to the picture under the reshape, and back
 * A whole pass bends one grid, so the picture is read once however many strokes there are, and stays sharp.
 * Units as everywhere: x and y are 0..1 of the photo from the top left, a radius is a share of its short side.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates;

  // ── 1. the grid ─────────────────────────────────────────────────

  // an empty grid for the photo at the bottom: d holds two numbers a point (how far to look sideways and down)
  function make() {
    const b = P.state.plates[0],
      k = DB.retouch.grid / Math.max(b.W, b.H),
      w = Math.max(2, Math.round(b.W * k) + 1),
      h = Math.max(2, Math.round(b.H * k) + 1),
      short = Math.min(b.W, b.H);
    // sx, sy: the short side as a share of the width and of the height, so a round brush is round on the photo
    return { w, h, sx: short / b.W, sy: short / b.H, d: new Float32Array(w * h * 2), box: null, rev: 0 };
  }

  // how far a point is moved: read between the four grid points round it, into 'got'
  const got = [0, 0];
  function read(F, x, y) {
    const gx = Math.max(0, Math.min(1, x)) * (F.w - 1),
      gy = Math.max(0, Math.min(1, y)) * (F.h - 1),
      x0 = Math.min(F.w - 2, Math.floor(gx)),
      y0 = Math.min(F.h - 2, Math.floor(gy)),
      fx = gx - x0,
      fy = gy - y0,
      i = (y0 * F.w + x0) * 2,
      j = i + F.w * 2,
      d = F.d;
    for (let c = 0; c < 2; c++)
      got[c] = (d[i + c] * (1 - fx) + d[i + 2 + c] * fx) * (1 - fy) + (d[j + c] * (1 - fx) + d[j + 2 + c] * fx) * fy;
  }

  // the same, as a pair of its own
  function at(F, x, y) {
    read(F, x, y);
    return [got[0], got[1]];
  }

  // ── 2. one touch of the brush ───────────────────────────────────

  // the picture's own edges stay where they are: a pull across an edge fades to nothing on it, so no empty strip or
  // smear is ever drawn in
  const pin = (at0, reach) => Math.min(1, Math.min(at0, 1 - at0) / reach);

  // a touch t = { m, a, dx, dy } at (x, y) with radius r: the points under the brush look somewhere else from now on. w is
  // how much of the brush is on a point (1 in the middle, 0 at its edge). Written into 'fresh' first, so every point
  // reads the grid as it was before this touch
  let fresh = new Float32Array(0);
  function touch(F, t, x, y, r) {
    const rx = r * F.sx,
      ry = r * F.sy,
      x0 = Math.max(0, Math.ceil((x - rx) * (F.w - 1))),
      x1 = Math.min(F.w - 1, Math.floor((x + rx) * (F.w - 1))),
      y0 = Math.max(0, Math.ceil((y - ry) * (F.h - 1))),
      y1 = Math.min(F.h - 1, Math.floor((y + ry) * (F.h - 1))),
      wide = Math.max(0, x1 - x0 + 1) * 2,
      grown = (t.m === 'enlarge' ? -1 : 1) * t.a * DB.retouch.growth;
    if (fresh.length < wide * (y1 - y0 + 1)) fresh = new Float32Array(wide * (y1 - y0 + 1));
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const nx = i / (F.w - 1) - x,
          ny = j / (F.h - 1) - y,
          w = Math.max(0, 1 - (nx / rx) ** 2 - (ny / ry) ** 2) ** 2,
          k = (j * F.w + i) * 2,
          n = (j - y0) * wide + (i - x0) * 2;
        if (!w || t.m === 'restore') {
          const keep = 1 - w * t.a * DB.retouch.restore;
          fresh[n] = w ? faint(F.d[k] * keep) : F.d[k];
          fresh[n + 1] = w ? faint(F.d[k + 1] * keep) : F.d[k + 1];
          continue;
        }
        const push = t.m === 'push',
          mx = (push ? -t.dx * t.a : nx * grown) * w * pin(nx + x, rx),
          my = (push ? -t.dy * t.a : ny * grown) * w * pin(ny + y, ry);
        read(F, nx + x + mx, ny + y + my);
        fresh[n] = mx + got[0];
        fresh[n + 1] = my + got[1];
      }
    for (let j = y0; j <= y1; j++) F.d.set(fresh.subarray((j - y0) * wide, (j - y0 + 1) * wide), (j * F.w + x0) * 2);
    grow(F, x - rx, y - ry, x + rx, y + ry);
  }

  // a restore only ever takes a share away; what is too small to see is nothing, so the picture is truly back
  const faint = v => (Math.abs(v) < 2e-5 ? 0 : v);

  // the part of the picture any touch has reached: only there is the picture read again
  function grow(F, x0, y0, x1, y1) {
    const b = F.box || [1, 1, 0, 0];
    F.box = [Math.min(b[0], x0), Math.min(b[1], y0), Math.max(b[2], x1), Math.max(b[3], y1)];
    F.rev++;
  }

  // ── 3. strokes into a grid ──────────────────────────────────────

  // the touches of a stroke from its point 'from' on. A push goes along the finger's path in steps short enough that
  // the picture never folds over itself; the others touch once at every point kept
  function lay(F, o, from) {
    const p = o.p;
    if (o.m !== 'push') {
      for (let i = from; i < p.length; i += 2) touch(F, { m: o.m, a: o.a }, p[i], p[i + 1], o.r);
      return;
    }
    for (let i = Math.max(2, from); i < p.length; i += 2) {
      const dx = p[i] - p[i - 2],
        dy = p[i + 1] - p[i - 1],
        n = Math.max(1, Math.ceil(Math.hypot(dx / F.sx, dy / F.sy) / (o.r * 0.2)));
      for (let k = 1; k <= n; k++)
        touch(F, { m: 'push', a: o.a, dx: dx / n, dy: dy / n }, p[i - 2] + (dx * k) / n, p[i - 1] + (dy * k) / n, o.r);
    }
  }

  const HELD = 16; // grids kept (1.5 MB each at most), the ones used last: undo and redo bend nothing again
  let held = []; // { ops: the strokes in it, ends: how much of each is in it, photo, F }

  // whether a kept grid is the beginning of these strokes: the same ones, none of them shorter than it was
  const begins = (h, ops) => h.ops.length <= ops.length && h.ops.every((o, i) => o === ops[i] && h.ends[i] <= o.p.length);

  // the grid of these strokes; null when nothing bends
  function field(ops) {
    if (!ops.length || !P.state.plates[0]) return null;
    const photo = P.state.plates[0].uid;
    let h = held.filter(x => x.photo === photo && begins(x, ops)).sort((a, b) => b.ops.length - a.ops.length)[0];
    // the strokes of another moment are continued on a copy, so an undo finds its own grid again
    if (!h || h.ops.length !== ops.length) {
      h = h
        ? { ops: h.ops.slice(), ends: h.ends.slice(), photo, F: { ...h.F, d: h.F.d.slice() } }
        : { ops: [], ends: [], photo, F: make() };
    }
    held = held
      .filter(x => x !== h)
      .slice(1 - HELD)
      .concat([h]);
    ops.forEach((o, i) => {
      const from = h.ends[i] || 0;
      if (o.p.length > from) lay(h.F, o, from);
      h.ops[i] = o;
      h.ends[i] = o.p.length;
    });
    return h.F;
  }

  // ── 4. the maps ─────────────────────────────────────────────────

  // the spot of the picture that is seen at (x, y)
  function under(F, x, y) {
    if (!F) return [x, y];
    const [dx, dy] = at(F, x, y);
    return [x + dx, y + dy];
  }

  // where a spot of the picture is seen after the reshape (found by walking: each step halves what is left, or better)
  function seen(F, x, y) {
    if (!F) return [x, y];
    let q = [x, y];
    for (let i = 0; i < 24; i++) {
      const [dx, dy] = at(F, ...q);
      q = [x - dx, y - dy];
    }
    return q;
  }

  // painted light carried to the other side of a reshape, so it stays on what it was painted on; way: under or seen
  function carry(F, paths, way) {
    return paths.map(s => {
      const p = [];
      for (let i = 0; i < s.p.length; i += 2) p.push(...way(F, s.p[i], s.p[i + 1]));
      return { ...s, p };
    });
  }

  HXA.Reshape = { field, under, seen, carry, forget: () => (held = []), kept: () => held.length };
})();
