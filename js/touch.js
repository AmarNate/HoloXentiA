/* HXA · touch
 * Contents:
 *   1. the overlay on the photo: the mask (thin dashed lines only), the zoom blur's centre, the post/story frame guide
 *   2. hands on the photo: drag moves what is selected (a layer, a mask, the zoom centre, the save frame),
 *      pinch scales a layer
 *   3. (α0.3) the crop while framing: dashed, a thirds grid, four corners to drag; dodge & burn painted by finger
 * Nothing drawn here ever covers or dims the photo: lines only.
 * The photo's own things (masks, the zoom centre, layers, strokes) live in stack units; the frame maps them to
 * the screen and back (HXA.Frame), so they stay put through a crop, a level, a turn or a mirror.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates,
    Li = HXA.Light;

  // ── 1. the overlay ──────────────────────────────────────────────

  function drawOver(mode) {
    const svg = document.getElementById('over'),
      p = Li.L.plate;
    svg.setAttribute('width', 402);
    svg.setAttribute('height', Li.L.H);
    svg.innerHTML = '';
    if (!P.state.plates.length) return;
    if (mode === 'mask') shutterLines(svg, p);
    if (mode === 'save') cropGuide(svg, p);
    if (HXA.Frame.framing()) frameLines(svg, p);
    if (ring) brushRing(svg, ring);
    const z = zoomSelected();
    if (mode === 'effects' && z) centreRing(svg, p, z.centre);
  }

  // a stack point on the screen (stage units)
  function onScreen(p, x, y) {
    const [u, v] = HXA.Frame.toShown(x, y, HXA.Frame.framing());
    return [p.x + u * p.w, p.y + v * p.h];
  }

  // stage units per photo pixel on what is shown
  const perPixel = p => p.w / HXA.Frame.size(HXA.Frame.framing()).w;

  // the crop while framing: dashed, a thirds grid in the beam's light, a lit corner to hold at each corner
  function frameLines(svg, p) {
    const c = P.state.frame.crop,
      x = p.x + c.x * p.w,
      y = p.y + c.y * p.h,
      w = c.w * p.w,
      h = c.h * p.h,
      L = Math.min(16, w / 3, h / 3);
    let g = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="var(--core)" stroke-width="1" stroke-dasharray="5 4"/>`;
    for (let i = 1; i < 3; i++)
      g += `<path d="M${x + (w * i) / 3} ${y}V${y + h}M${x} ${y + (h * i) / 3}H${x + w}" stroke="rgb(var(--beam))" stroke-width="0.6" stroke-opacity="0.55"/>`;
    [
      [x, y, 1, 1],
      [x + w, y, -1, 1],
      [x, y + h, 1, -1],
      [x + w, y + h, -1, -1]
    ].forEach(
      ([cx, cy, sx, sy]) =>
        (g += `<path d="M${cx} ${cy + sy * L}L${cx} ${cy}L${cx + sx * L} ${cy}" fill="none" stroke="var(--core)" stroke-width="2.5" stroke-linecap="round"/>`)
    );
    svg.innerHTML += `<g class="cropLines" style="filter: drop-shadow(0 0 3px rgba(var(--beam),0.9))">${g}</g>`;
  }

  // the brush: a dashed ring the size of the stroke, where the finger is
  let ring = null;
  function brushRing(svg, r) {
    svg.innerHTML +=
      `<g class="brushRing" style="filter: drop-shadow(0 0 2px rgba(var(--beam),0.9))">` +
      `<circle cx="${r.x}" cy="${r.y}" r="${r.r}" fill="none" stroke="var(--core)" stroke-width="1.2" stroke-dasharray="3 3"/>` +
      `<circle cx="${r.x}" cy="${r.y}" r="1.6" fill="var(--core)"/></g>`;
  }

  // the selected effect when it has a centre he drags (zoom blur, vignette, light rays)
  function zoomSelected() {
    const e = P.state.effects[P.state.fxSel];
    return e && DB.effects[e.id].centre && !e.hidden ? e : null;
  }

  // the zoom blur's centre: a ring with a cross, drag it on the photo
  function centreRing(svg, p, c) {
    const [x, y] = onScreen(p, c.x, c.y);
    svg.innerHTML +=
      `<g style="filter: drop-shadow(0 0 2px rgba(var(--beam),0.9))">` +
      `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="var(--core)" stroke-width="1.2"/>` +
      `<path d="M${x - 4} ${y}H${x + 4}M${x} ${y - 4}V${y + 4}" stroke="var(--core)" stroke-width="1"/></g>`;
  }

  function shutterLines(svg, p) {
    const s = HXA.App.maskOwner().mask,
      b = P.state.plates[0],
      k = perPixel(p),
      [cx, cy] = onScreen(p, s.cx, s.cy),
      turn = HXA.Frame.screenAngle();
    const rx = ((s.size * Math.min(b.W, b.H)) / 2) * k,
      ry = rx * DB.shutter.aspect;
    const f = ((s.feather * Math.min(b.W, b.H)) / 1080) * k,
      inner = Math.max(0, 1 - f / rx),
      outer = 1 + f / rx;
    svg.innerHTML =
      `<g style="filter: drop-shadow(0 0 2px rgba(var(--beam),0.9))" transform="rotate(${turn} ${cx} ${cy})">` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx * inner}" ry="${ry * inner}" fill="none" stroke="var(--core)" stroke-width="1" stroke-dasharray="3 3"/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx * outer}" ry="${ry * outer}" fill="none" stroke="var(--core)" stroke-opacity="0.45" stroke-width="0.8" stroke-dasharray="1 4"/>` +
      `<circle cx="${cx}" cy="${cy}" r="5" fill="none" stroke="var(--core)" stroke-width="1.2"/></g>`;
  }

  function cropGuide(svg, p) {
    const c = HXA.Export.cropRect();
    if (c.w === 1 && c.h === 1) return;
    svg.innerHTML =
      `<rect x="${p.x + c.x * p.w}" y="${p.y + c.y * p.h}" width="${c.w * p.w}" height="${c.h * p.h}" ` +
      `fill="none" stroke="var(--core)" stroke-width="1" stroke-dasharray="4 3" style="filter: drop-shadow(0 0 2px rgba(var(--beam),0.9))"/>`;
  }

  // ── 2. hands on the photo ───────────────────────────────────────

  const pts = new Map();
  let start = null;

  function placeTouch() {
    const t = document.getElementById('touch'),
      p = Li.L.plate;
    Object.assign(t.style, { left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px' });
  }

  function snapshot() {
    const st = P.state,
      p = st.plates[st.sel];
    return {
      move: { ...p.move },
      scale: p.scale,
      shutter: st.mode === 'mask' && HXA.App.maskOwner().mask ? { ...HXA.App.maskOwner().mask } : null,
      centre: zoomSelected() ? { ...zoomSelected().centre } : null,
      crop: { ...st.crop },
      pts: [...pts.values()].map(v => ({ ...v }))
    };
  }

  // where a finger is on what is shown, 0..1 across the photo on screen
  function shownAt(e) {
    const k = Li.L.s,
      p = Li.L.plate;
    return [(e.clientX / k - p.x) / p.w, (e.clientY / k - p.y) / p.h];
  }

  const painting = () => HXA.Frame.above() && !HXA.Frame.framing();

  // the crop part under a finger while framing: a corner (within reach of a fingertip), the middle, or nothing
  function cropGrab(u, v) {
    const c = P.state.frame.crop,
      p = Li.L.plate,
      reach = 26;
    const corners = [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ];
    for (const [sx, sy] of corners) {
      const dx = (u - (c.x + sx * c.w)) * p.w,
        dy = (v - (c.y + sy * c.h)) * p.h;
      if (Math.hypot(dx, dy) < reach) return { corner: [sx, sy] };
    }
    if (u > c.x && u < c.x + c.w && v > c.y && v < c.y + c.h) return { move: true };
    return null;
  }

  // dodge & burn: a stroke from the last point to this one, in stack units; the brush's size is on screen
  let lastPaint = null;
  function paint(e, first) {
    const b = P.state.brush,
      p = Li.L.plate,
      base = P.state.plates[0],
      [u, v] = shownAt(e),
      [x, y] = HXA.Frame.toStack(u, v, false),
      r = ((b.size / 2) * HXA.Frame.size(false).w) / p.w / Math.min(base.W, base.H),
      a = (b.strength / 100) * 0.12;
    if (first || !lastPaint) HXA.Adjust.dab(b.mode, x, y, r, a);
    else HXA.Adjust.stroke(b.mode, lastPaint[0], lastPaint[1], x, y, r, a);
    lastPaint = [x, y];
    ring = { x: p.x + u * p.w, y: p.y + v * p.h, r: b.size / 2 };
    drawOver(P.state.mode);
    HXA.Compositor.request();
  }

  function down(e) {
    if (!P.state.plates.length) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start = snapshot();
    if (P.state.mode !== 'adjust') return;
    if (HXA.Frame.framing()) {
      const [u, v] = shownAt(e);
      start.grab = pts.size === 1 ? cropGrab(u, v) : null;
      start.cropAt = { ...P.state.frame.crop };
    } else if (painting() && pts.size === 1) paint(e, true);
  }

  function moved(e) {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const st = P.state,
      mode = st.mode,
      plate = st.plates[st.sel];
    const k = Li.L.s,
      pw = Li.L.plate.w * k,
      ph = Li.L.plate.h * k;
    const a = start.pts[0],
      now = [...pts.values()][0];
    const du = (now.x - a.x) / pw,
      dv = (now.y - a.y) / ph,
      whole = HXA.Frame.framing(),
      [dx, dy] = HXA.Frame.deltaToStack(du, dv, whole); // the photo's own units, through any crop or turn
    if (mode === 'adjust') {
      if (whole && start.grab) moveCrop(start, du, dv);
      else if (painting() && pts.size === 1) return paint(e, false);
      return;
    }
    if (mode === 'mask' && start.shutter) {
      const m = HXA.App.maskOwner().mask;
      m.cx = clamp(start.shutter.cx + dx, 0, 1);
      m.cy = clamp(start.shutter.cy + dy, 0, 1);
    } else if (mode === 'effects' && start.centre) {
      const z = zoomSelected();
      z.centre.x = clamp(start.centre.x + dx, 0, 1);
      z.centre.y = clamp(start.centre.y + dy, 0, 1);
    } else if (mode === 'save' && !HXA.App.isBusy()) {
      // the frame's centre stays where the whole frame fits, so dragging back never meets a dead zone
      const r = HXA.Export.cropRect();
      st.crop.x = clamp(start.crop.x + du, r.w / 2, 1 - r.w / 2);
      st.crop.y = clamp(start.crop.y + dv, r.h / 2, 1 - r.h / 2);
      HXA.Export.clear();
    } else if (mode === 'layers' && st.sel > 0) {
      if (pts.size > 1 && start.pts.length > 1) plate.scale = clamp((start.scale * spread()) / spread(start.pts), 0.2, 6);
      else {
        plate.move.x = start.move.x + dx;
        plate.move.y = start.move.y + dy;
      }
    } else return;
    HXA.App.changed(mode === 'save' ? 'crop' : 'picture');
  }

  // the crop under his hands: a corner drag sizes it from the opposite corner (holding the shape if one is
  // chosen), a drag in the middle moves it; a crop that would show black or get too small is not taken
  function moveCrop(st0, du, dv) {
    const c0 = st0.cropAt,
      g = st0.grab;
    let c;
    if (g.move) c = { ...c0, x: c0.x + du, y: c0.y + dv };
    else {
      const [sx, sy] = g.corner;
      let w = c0.w + (sx ? du : -du),
        h = c0.h + (sy ? dv : -dv);
      const want = HXA.Frame.want(P.state.frame.ratio);
      if (want) {
        const { VW, VH } = HXA.Frame.view(),
          ar = (want * VH) / VW; // the shape in frame units (width over height)
        if (Math.abs(w - c0.w) * VW >= Math.abs(h - c0.h) * VH) h = w / ar;
        else w = h * ar;
      }
      c = { x: sx ? c0.x : c0.x + c0.w - w, y: sy ? c0.y : c0.y + c0.h - h, w, h };
    }
    if (!HXA.Frame.tryCrop(c) && g.move) {
      // a move that runs into the edge slides along it instead of stopping dead
      if (!HXA.Frame.tryCrop({ ...c0, x: c.x, y: c0.y })) HXA.Frame.tryCrop({ ...c0, x: c0.x, y: c.y });
    }
    HXA.Export.clear();
    HXA.App.changed('crop');
  }

  function spread(list) {
    const v = list || [...pts.values()];
    return Math.max(1, Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y));
  }

  function up(e) {
    pts.delete(e.pointerId);
    start = pts.size ? snapshot() : null;
    if (!pts.size && (ring || lastPaint)) {
      ring = null;
      lastPaint = null;
      HXA.App.changed('rows'); // the dial's dot for dodge & burn, and the ring gone
    }
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function init() {
    const t = document.getElementById('touch');
    t.addEventListener('pointerdown', down);
    t.addEventListener('pointermove', moved);
    t.addEventListener('pointerup', up);
    t.addEventListener('pointercancel', up);
  }

  HXA.Touch = { init, drawOver, placeTouch };
})();
