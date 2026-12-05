/* HXA · frame (α0.3)
 * Contents:
 *   1. the view: the photo turned a quarter at a time, mirrored, then levelled by the straighten angle
 *   2. the crop on the view, kept inside the picture (the crop zooms in to fill when the photo is levelled)
 *   3. the maps between the screen, the view and the stack (the shader's affine, the overlay, the hands)
 * Everything is in top-left units (y down), 0..1 across the picture; the shaders turn it into the chip's rows.
 * The stack, every layer, every mask and every stroke stay in the photo's own units; only the last copy is framed.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates;
  const F = () => P.state.frame;

  // ── 1. the view ─────────────────────────────────────────────────

  function base() {
    const b = P.state.plates[0];
    return b ? { W: b.W, H: b.H } : { W: 3, H: 4 };
  }

  // the view's size in the photo's pixels: a quarter turn swaps the sides
  function view() {
    const { W, H } = base();
    return F().rot % 2 ? { VW: H, VH: W } : { VW: W, VH: H };
  }

  // a point on the view to the same point on the stack (the photo as it came)
  function viewToStack(vx, vy) {
    const f = F(),
      { W, H } = base(),
      { VW, VH } = view(),
      a = (f.angle * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    let x = (vx - 0.5) * VW,
      y = (vy - 0.5) * VH;
    [x, y] = [c * x + s * y, -s * x + c * y]; // the level undone
    if (f.flip) x = -x;
    for (let k = 0; k < f.rot; k++) [x, y] = [y, -x]; // each quarter turn undone
    return [x / W + 0.5, y / H + 0.5];
  }

  // ── 2. the crop ─────────────────────────────────────────────────

  const inPicture = (vx, vy) => {
    const [x, y] = viewToStack(vx, vy);
    return x >= -1e-4 && y >= -1e-4 && x <= 1 + 1e-4 && y <= 1 + 1e-4;
  };

  function fits(c) {
    return (
      c.x >= -1e-6 &&
      c.y >= -1e-6 &&
      c.x + c.w <= 1 + 1e-6 &&
      c.y + c.h <= 1 + 1e-6 &&
      inPicture(c.x, c.y) &&
      inPicture(c.x + c.w, c.y) &&
      inPicture(c.x, c.y + c.h) &&
      inPicture(c.x + c.w, c.y + c.h)
    );
  }

  // the biggest copy of c, same centre and shape, that holds only picture (no black corners)
  function fit(c) {
    if (fits(c)) return { ...c };
    let cx = c.x + c.w / 2,
      cy = c.y + c.h / 2;
    // a centre in a cut corner slides toward the middle until it stands on picture, so the crop can grow from it
    if (!inPicture(cx, cy)) {
      let a = 0,
        b = 1;
      for (let i = 0; i < 24; i++) {
        const m = (a + b) / 2;
        if (inPicture(cx + (0.5 - cx) * m, cy + (0.5 - cy) * m)) b = m;
        else a = m;
      }
      cx += (0.5 - cx) * b;
      cy += (0.5 - cy) * b;
    }
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2,
        t = { x: cx - (c.w * m) / 2, y: cy - (c.h * m) / 2, w: c.w * m, h: c.h * m };
      if (fits(t)) lo = m;
      else hi = m;
    }
    const m = Math.max(lo, DB.adjust.minCrop / Math.min(c.w, c.h)); // never smaller than the smallest crop
    return { x: cx - (c.w * m) / 2, y: cy - (c.h * m) / 2, w: c.w * m, h: c.h * m };
  }

  // the shape a ratio asks for, as width over height in pixels; free keeps what is there
  function want(ratio) {
    const r = DB.adjust.ratios[ratio],
      { VW, VH } = view();
    if (r === 'photo') return VW / VH;
    return r ? r[0] / r[1] : null;
  }

  // the largest crop of the chosen shape, centred on the view, then fitted inside the levelled picture
  function setRatio(ratio) {
    const f = F(),
      { VW, VH } = view(),
      w0 = want(ratio);
    f.ratio = ratio;
    let c = { x: 0, y: 0, w: 1, h: 1 };
    if (w0) {
      const have = VW / VH,
        w = have > w0 ? w0 / have : 1,
        h = have > w0 ? 1 : have / w0;
      c = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
    }
    f.base = c;
    f.crop = fit(c);
  }

  // the level changed: the crop he chose, fitted again (it grows back when the photo comes level again)
  function setAngle(deg) {
    const f = F();
    f.angle = deg;
    if (!f.base) f.base = { ...f.crop };
    f.crop = fit(f.base);
  }

  function turn() {
    const f = F();
    f.rot = (f.rot + (f.flip ? 3 : 1)) % 4; // mirrored, a quarter clockwise on screen is a quarter back underneath
    setRatio(f.ratio);
  }

  function flip() {
    const f = F(),
      m = c => ({ ...c, x: 1 - c.x - c.w });
    f.flip = !f.flip;
    f.angle = -f.angle; // the mirror of a photo levelled one way is levelled the other way
    f.base = m(f.base || f.crop);
    f.crop = fit(f.base);
  }

  // a crop his hands asked for: taken only if it holds nothing but picture and is not too small
  function tryCrop(c) {
    if (c.w < DB.adjust.minCrop || c.h < DB.adjust.minCrop || !fits(c)) return false;
    F().crop = { ...c };
    F().base = { ...c };
    return true;
  }

  function isIdentity() {
    const f = F(),
      c = f.crop;
    return !f.rot && !f.flip && !f.angle && c.x === 0 && c.y === 0 && c.w === 1 && c.h === 1;
  }

  // ── 3. the maps ─────────────────────────────────────────────────

  // the picture on screen: the whole view while framing (so the crop can be seen and moved), else the crop
  function shown(whole) {
    return whole ? { x: 0, y: 0, w: 1, h: 1 } : F().crop;
  }

  // its size in the photo's pixels, and its shape
  function size(whole) {
    const { VW, VH } = view(),
      c = shown(whole);
    return { w: VW * c.w, h: VH * c.h };
  }

  const aspect = whole => {
    const s = size(whole);
    return s.w / s.h;
  };

  // a point on what is shown to the stack
  function toStack(u, v, whole) {
    const c = shown(whole);
    return viewToStack(c.x + u * c.w, c.y + v * c.h);
  }

  // the affine the last copy uses: stack = (mx · [u, v, 1], my · [u, v, 1]) for a shown point (u, v)
  function affine(whole) {
    const o = toStack(0, 0, whole),
      ux = toStack(1, 0, whole),
      vy = toStack(0, 1, whole);
    return { mx: [ux[0] - o[0], vy[0] - o[0], o[0]], my: [ux[1] - o[1], vy[1] - o[1], o[1]] };
  }

  // a stack point back to the shown picture (for the lines drawn over it)
  function toShown(x, y, whole) {
    const A = affine(whole),
      [a, b, e] = A.mx,
      [c, d, f] = A.my,
      det = a * d - b * c || 1e-9,
      px = x - e,
      py = y - f;
    return [(d * px - b * py) / det, (-c * px + a * py) / det];
  }

  // a move of the hands on the shown picture (shown units) as a move on the stack (stack units)
  function deltaToStack(du, dv, whole) {
    const A = affine(whole);
    return [A.mx[0] * du + A.mx[1] * dv, A.my[0] * du + A.my[1] * dv];
  }

  // how the shown picture sits turned on screen, in degrees (for lines drawn round a stack shape)
  function screenAngle() {
    const f = F();
    return f.rot * 90 + f.angle;
  }

  // framing: the frame group is open, so the whole view shows with the crop drawn on it
  const framing = () => P.state.mode === 'adjust' && P.state.adjGroup === 'frame';
  // the tools that touch the photo show it whole above the deck: the crop, and dodge & burn
  const above = () => framing() || (P.state.mode === 'adjust' && P.state.adjGroup === 'light' && P.state.adjParam.light === 'dodge');

  HXA.Frame = {
    framing,
    above,
    view,
    fit,
    fits,
    setRatio,
    setAngle,
    turn,
    flip,
    tryCrop,
    isIdentity,
    size,
    aspect,
    toStack,
    toShown,
    deltaToStack,
    affine,
    screenAngle,
    want
  };
})();
