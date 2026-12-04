/* HXA · touch
 * Contents:
 *   1. the overlay on the photo: the mask (thin dashed lines only), the zoom blur's centre, the post/story frame guide
 *   2. hands on the photo: drag moves what is selected (a layer, a mask, the zoom centre, the save frame),
 *      pinch scales a layer
 * Nothing drawn here ever covers or dims the photo: lines only.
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
    const z = zoomSelected();
    if (mode === 'effects' && z) centreRing(svg, p, z.centre);
  }

  function zoomSelected() {
    const e = P.state.effects[P.state.fxSel];
    return e && e.id === 'zoom' && !e.hidden ? e : null;
  }

  // the zoom blur's centre: a ring with a cross, drag it on the photo
  function centreRing(svg, p, c) {
    const x = p.x + c.x * p.w,
      y = p.y + c.y * p.h;
    svg.innerHTML +=
      `<g style="filter: drop-shadow(0 0 2px rgba(var(--beam),0.9))">` +
      `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="var(--core)" stroke-width="1.2"/>` +
      `<path d="M${x - 4} ${y}H${x + 4}M${x} ${y - 4}V${y + 4}" stroke="var(--core)" stroke-width="1"/></g>`;
  }

  function shutterLines(svg, p) {
    const s = HXA.App.maskOwner().mask;
    const cx = p.x + s.cx * p.w,
      cy = p.y + s.cy * p.h;
    const rx = (s.size * Math.min(p.w, p.h)) / 2,
      ry = rx * DB.shutter.aspect;
    const f = (s.feather * Math.min(p.w, p.h)) / 1080,
      inner = Math.max(0, 1 - f / rx),
      outer = 1 + f / rx;
    svg.innerHTML =
      `<g style="filter: drop-shadow(0 0 2px rgba(var(--beam),0.9))">` +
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

  function down(e) {
    if (!P.state.plates.length) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start = snapshot();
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
    const dx = (now.x - a.x) / pw,
      dy = (now.y - a.y) / ph;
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
      st.crop.x = clamp(start.crop.x + dx, r.w / 2, 1 - r.w / 2);
      st.crop.y = clamp(start.crop.y + dy, r.h / 2, 1 - r.h / 2);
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

  function spread(list) {
    const v = list || [...pts.values()];
    return Math.max(1, Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y));
  }

  function up(e) {
    pts.delete(e.pointerId);
    start = pts.size ? snapshot() : null;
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
