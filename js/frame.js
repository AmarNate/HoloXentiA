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

  // ── 1b. perspective (α0.5) ──────────────────────────────────────
  // The photo's plane tipped by vertical and horizontal: a point P (centred, in units of the long side) on the plane
  // comes from the stack point P / (1 - kh·P.x - kv·P.y). The far edge shrinks, the near edge grows, lines stay lines.

  // the two tips, as the shaders and the maps want them: [kh, kv] and the photo's sides over its long side
  function tips() {
    const f = F(),
      k = DB.adjust.perspective / 100,
      { W, H } = base(),
      S = Math.max(W, H);
    return { kh: (f.ph || 0) * k, kv: (f.pv || 0) * k, nx: W / S, ny: H / S };
  }

  // a point on the plane (0..1 across the photo) to the stack, and back; null where the plane has no picture
  function planeToStack(x, y) {
    const t = tips();
    if (!t.kh && !t.kv) return [x, y];
    const X = (x - 0.5) * t.nx,
      Y = (y - 0.5) * t.ny,
      d = 1 - t.kh * X - t.kv * Y;
    if (d <= 1e-3) return [-9, -9];
    return [X / d / t.nx + 0.5, Y / d / t.ny + 0.5];
  }

  function stackToPlane(x, y) {
    const t = tips();
    if (!t.kh && !t.kv) return [x, y];
    const X = (x - 0.5) * t.nx,
      Y = (y - 0.5) * t.ny,
      d = 1 + t.kh * X + t.kv * Y;
    return [X / d / t.nx + 0.5, Y / d / t.ny + 0.5];
  }

  // a point on the view to the same point on the stack (the photo as it came)
  function viewToStack(vx, vy) {
    const [x, y] = viewToPlane(vx, vy);
    return planeToStack(x, y);
  }

  // a point on the view to the photo's plane (before the perspective)
  function viewToPlane(vx, vy) {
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
    delete f.long;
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

  // a perspective slider (vertical or horizontal): the crop he chose, fitted again, so no empty corner shows
  function setTip(k, v) {
    const f = F();
    f[k === 'vertical' ? 'pv' : 'ph'] = v;
    if (!f.base) f.base = { ...f.crop };
    f.crop = fit(f.base);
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
    // α0.5.1: the crop turns with the photo (it used to jump back to the whole picture). A chosen shape stays that
    // shape (a 4:5 post is still 4:5): as long as it was, on the same spot, fitted inside the picture
    const q = c => ({ x: 1 - c.y - c.h, y: c.x, w: c.h, h: c.w }),
      c = q(f.base || f.crop);
    if (Array.isArray(DB.adjust.ratios[f.ratio])) {
      const { VW, VH } = view();
      // the size he chose is remembered through the turns: a 9:16 has less room lying down, and has it back standing up
      f.long = f.long || Math.max(c.w * VW, c.h * VH);
      f.base = shaped(c, want(f.ratio), f.long);
    } else f.base = c;
    f.crop = fit(f.base);
  }

  // a crop of the shape w0 (width over height, in pixels) on c's middle, its long side 'long' pixels where there is room
  function shaped(c, w0, long) {
    const { VW, VH } = view(),
      pw = w0 >= 1 ? long : long * w0,
      k = Math.min(1, VW / pw, (VH * w0) / pw), // never bigger than the picture
      w = (pw * k) / VW,
      h = ((pw / w0) * k) / VH,
      mid = (at, size) => clamp(at - size / 2, 0, 1 - size);
    return { x: mid(c.x + c.w / 2, w), y: mid(c.y + c.h / 2, h), w, h };
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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
    delete F().long;
    return true;
  }

  // whether two frames show the same picture (four quarter turns come back with the last digits a hair off)
  function same(a, b) {
    const near = (x, y) => Math.abs((x || 0) - (y || 0)) < 1e-6;
    return (
      a.rot === b.rot &&
      a.flip === b.flip &&
      a.ratio === b.ratio &&
      ['angle', 'pv', 'ph'].every(k => near(a[k], b[k])) &&
      sameCrop(a.crop, b.crop)
    );
  }
  const sameCrop = (a, b) => ['x', 'y', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) < 1e-6);

  function isIdentity() {
    const f = F(),
      c = f.crop;
    return !f.rot && !f.flip && !f.angle && !f.pv && !f.ph && c.x === 0 && c.y === 0 && c.w === 1 && c.h === 1;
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

  // a point on what is shown to the photo's plane (the perspective not yet undone)
  function toPlane(u, v, whole) {
    const c = shown(whole);
    return viewToPlane(c.x + u * c.w, c.y + v * c.h);
  }

  // the affine the last copy uses: plane = (mx · [u, v, 1], my · [u, v, 1]) for a shown point (u, v); the
  // perspective, when there is one, takes the plane to the stack after it (tips(), the shader's u_tip)
  function affine(whole) {
    const o = toPlane(0, 0, whole),
      ux = toPlane(1, 0, whole),
      vy = toPlane(0, 1, whole);
    return { mx: [ux[0] - o[0], vy[0] - o[0], o[0]], my: [ux[1] - o[1], vy[1] - o[1], o[1]] };
  }

  // a stack point back to the shown picture (for the lines drawn over it)
  function toShown(x, y, whole) {
    const A = affine(whole),
      [a, b, e] = A.mx,
      [c, d, f] = A.my,
      det = a * d - b * c || 1e-9,
      [qx, qy] = stackToPlane(x, y),
      px = qx - e,
      py = qy - f;
    return [(d * px - b * py) / det, (-c * px + a * py) / det];
  }

  // a move of the hands on the shown picture (shown units), from where it started, as a move on the stack
  function deltaToStack(du, dv, whole, from) {
    const [u0, v0] = from || [0.5, 0.5],
      a = toStack(u0, v0, whole),
      b = toStack(u0 + du, v0 + dv, whole);
    return [b[0] - a[0], b[1] - a[1]];
  }

  // ── 4. the zoom (α0.5) ──────────────────────────────────────────
  // A view only: the shown picture seen through a window (its middle cx, cy and its zoom z); the save never sees it.
  // It rests at the whole picture while framing and in save, where the whole picture has to be under the hands.

  const zoomable = () => !framing() && P.state.mode !== 'save';

  // the window on the shown picture: [x0, y0, w, h] in shown units
  function zoomWindow() {
    const z = zoomable() ? P.state.view.z : 1,
      { cx, cy } = P.state.view;
    if (z <= 1) return [0, 0, 1, 1];
    return [cx - 0.5 / z, cy - 0.5 / z, 1 / z, 1 / z];
  }

  // a spot on the photo's place on screen (0..1 across it) to the shown picture, and back
  function screenToShown(sx, sy) {
    const [x0, y0, w, h] = zoomWindow();
    return [x0 + sx * w, y0 + sy * h];
  }
  function shownToScreen(u, v) {
    const [x0, y0, w, h] = zoomWindow();
    return [(u - x0) / w, (v - y0) / h];
  }

  // a new zoom and middle, kept so the window never runs off the picture
  function setZoom(z, cx, cy) {
    const v = P.state.view,
      zm = Math.max(1, Math.min(DB.adjust.zoom.max, z)),
      half = 0.5 / zm;
    v.z = zm < 1.02 ? 1 : zm;
    v.cx = v.z === 1 ? 0.5 : Math.max(half, Math.min(1 - half, cx));
    v.cy = v.z === 1 ? 0.5 : Math.max(half, Math.min(1 - half, cy));
  }

  const zoomNow = () => (zoomable() ? P.state.view.z : 1);

  // how the shown picture sits turned on screen, in degrees (for lines drawn round a stack shape)
  function screenAngle() {
    const f = F();
    return f.rot * 90 + f.angle;
  }

  // framing: the frame group is open, so the whole view shows with the crop drawn on it
  const framing = () => P.state.mode === 'adjust' && P.state.adjGroup === 'frame';
  // the tools that touch the photo show it whole above the deck: the crop, dodge & burn, and retouch (α0.6)
  const above = () => {
    const st = P.state;
    if (st.mode !== 'adjust') return false;
    return st.adjGroup === 'frame' || st.adjGroup === 'retouch' || (st.adjGroup === 'light' && st.adjParam.light === 'dodge');
  };

  HXA.Frame = {
    framing,
    above,
    view,
    fit,
    fits,
    setRatio,
    setAngle,
    setTip,
    tips,
    zoomWindow,
    screenToShown,
    shownToScreen,
    setZoom,
    zoomNow,
    turn,
    flip,
    tryCrop,
    isIdentity,
    same,
    sameCrop,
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
