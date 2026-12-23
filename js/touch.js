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
    zoomReadout();
    if (mode === 'mask') shutterLines(svg, p);
    if (mode === 'save') cropGuide(svg, p);
    if (HXA.Frame.framing()) frameLines(svg, p);
    if (ring) brushRing(svg, ring);
    if (mode === 'adjust' && HXA.Brush.open()) svg.innerHTML += HXA.Brush.marks((x, y) => onScreen(p, x, y));
    const z = zoomSelected();
    if (mode === 'effects' && z) centreRing(svg, p, z.centre);
    // the lines stay on the photo: zoomed in, a mask's oval can reach past its edges (α0.5)
    svg.innerHTML =
      `<defs><clipPath id="onPhoto"><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/></clipPath></defs>` +
      `<g clip-path="url(#onPhoto)">${svg.innerHTML}</g>`;
  }

  // a stack point on the screen (stage units), through the zoom's window (α0.5)
  function onScreen(p, x, y) {
    const [u, v] = HXA.Frame.toShown(x, y, HXA.Frame.framing()),
      [sx, sy] = HXA.Frame.shownToScreen(u, v);
    return [p.x + sx * p.w, p.y + sy * p.h];
  }

  // stage units per photo pixel on what is shown (zoomed in, each pixel is bigger on the screen)
  const perPixel = p => (p.w * HXA.Frame.zoomNow()) / HXA.Frame.size(HXA.Frame.framing()).w;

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

  // the zoom's readout above the photo, only while zoomed in; a tap on it brings the whole picture back
  function zoomReadout() {
    const b = document.getElementById('zoomBtn'),
      z = HXA.Frame.zoomNow();
    if (!b) return;
    b.hidden = z <= 1 || !P.state.plates.length;
    // it takes guide's place in the top bar while zoomed in (the photo can reach up under the bar's line; nothing may
    // sit on it); guide is back the moment the whole picture is, and the X's hold opens it any time
    document.getElementById('guideBtn').style.visibility = b.hidden ? '' : 'hidden';
    if (b.hidden) return;
    b.textContent = 'zoom ' + Math.round(z * 100) + ' %';
    b.style.top = Li.L.topY + 'px';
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
      view: { ...st.view },
      pts: [...pts.values()].map(v => ({ ...v }))
    };
  }

  // where a finger is on what is shown (0..1 across the shown picture), through the zoom's window
  function shownAt(e) {
    const k = Li.L.s,
      p = Li.L.plate;
    return HXA.Frame.screenToShown((e.clientX / k - p.x) / p.w, (e.clientY / k - p.y) / p.h);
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
      [x, y] = HXA.Brush.below(...HXA.Frame.toStack(u, v, false)),
      // the ring stays finger-size on the screen, so zoomed in the stroke is finer on the photo (α0.5)
      r = ((b.size / 2) * HXA.Frame.size(false).w) / (p.w * HXA.Frame.zoomNow()) / Math.min(base.W, base.H),
      a = (b.strength / 100) * 0.12;
    if (first || !lastPaint) HXA.Adjust.dab(b.mode, x, y, r, a);
    else HXA.Adjust.stroke(b.mode, lastPaint[0], lastPaint[1], x, y, r, a);
    lastPaint = [x, y];
    const [sx, sy] = HXA.Frame.shownToScreen(u, v);
    ring = { x: p.x + sx * p.w, y: p.y + sy * p.h, r: b.size / 2 };
    drawOver(P.state.mode);
    HXA.Compositor.request();
  }

  // where a finger is, as retouch wants it (α0.6): on the photo as it came, on the stage, and the brush's radius on both
  // (the ring stays finger-size on the screen, so zoomed in the brush is finer on the photo)
  function brushAt(e) {
    const p = Li.L.plate,
      base = P.state.plates[0],
      rt = P.state.retouch,
      sr = rt.set[P.state.adjParam.retouch].size / 2,
      [u, v] = shownAt(e),
      [x, y] = HXA.Frame.toStack(u, v, false),
      [sx, sy] = HXA.Frame.shownToScreen(u, v);
    return { x, y, sx: p.x + sx * p.w, sy: p.y + sy * p.h, sr, r: sr / perPixel(p) / Math.min(base.W, base.H) };
  }

  // the stroke of retouch under the finger ends, or is taken back (brush.js decides), and the screen says so
  function endStroke() {
    if (!HXA.Brush.busy()) return;
    HXA.Brush.cancel();
    HXA.App.changed('picture');
  }

  // one move of the finger while retouch is open
  function retouch(e, first) {
    if (first) HXA.Brush.down(brushAt(e));
    else HXA.Brush.move(brushAt(e));
    drawOver(P.state.mode);
    HXA.Compositor.request();
  }

  // the controls in the deck: a press that starts on one of these belongs to it (app.js reads it for the pull-down)
  const CONTROLS = 'button, .track, .dial, .picks, .strip, input, [role="slider"]';
  const REACH = 30; // stage px: a fingertip's reach round a centre he drags

  // the centre he drags, where it is on the screen: the selected effect's centre, or the open mask's middle
  function grabPoint() {
    const p = Li.L.plate,
      mode = P.state.mode,
      z = zoomSelected();
    if (mode === 'effects' && z) return onScreen(p, z.centre.x, z.centre.y);
    const m = mode === 'mask' && HXA.App.maskOwner() && HXA.App.maskOwner().mask;
    return m ? onScreen(p, m.cx, m.cy) : null;
  }

  // a centre that went under the deck stays in reach: a press on the deck's bare surface right on it grabs it
  // (α0.4.1a: dragged down under the deck, the target could be seen through the glass but never picked up again)
  // On a word in the deck (apply, cancel…) a tap stays the word's; only a press that then moves becomes the drag.
  // Sliders, dials and the picks keep every press: they are drags themselves.
  let grabbed = false,
    pending = null; // a press on a word right on the centre, waiting to see if it moves
  const TAP_SLOP = 8; // stage px a finger may wander and still be a tap

  // A dial, the picks and the strip turn sideways: over the centre, a press there that goes up or down instead is
  // the centre's (his report, 20 Dec 2026: the target stuck behind a deck element). A slider is never shared: it
  // takes its value the moment it is pressed.
  function grabUnderDeck(e) {
    pending = null;
    if (!P.state.plates.length || !e.target.closest('#beam')) return;
    const ctl = e.target.closest(CONTROLS),
      sideways = !!ctl && !!ctl.closest('.dial, .picks, .strip'),
      word = !!ctl && ctl.tagName === 'BUTTON' && !sideways;
    if (ctl && !word && !sideways) return;
    const at = grabPoint(),
      k = Li.L.s;
    if (!at || Math.hypot(e.clientX / k - at[0], e.clientY / k - at[1]) > REACH) return;
    if (ctl) pending = Object.assign(e, { upDown: sideways });
    else take(e);
  }

  // the press becomes his hold on the centre: the photo's layer takes the finger from where it first came down
  let taken = null, // a finger taken from a deck control: its moves and its lift no longer reach that control
    swallowUntil = 0; // and the click the browser may still send after its lift is not that control's either
  function take(e, fromControl) {
    grabbed = true;
    taken = fromControl ? e.pointerId : null;
    down(e);
  }

  function pendingMove(e) {
    if (!pending || e.pointerId !== pending.pointerId) return;
    const k = Li.L.s,
      dx = Math.abs(e.clientX - pending.clientX) / k,
      dy = Math.abs(e.clientY - pending.clientY) / k;
    if (Math.hypot(dx, dy) <= TAP_SLOP) return;
    const first = pending;
    pending = null;
    if (first.upDown && dx >= dy) return; // sideways on a dial or the picks: the control's turn, as ever
    take(first, true);
    e.stopPropagation();
  }

  // a double tap on the photo (not while painting or framing) brings the whole picture back (α0.5)
  let lastTap = null;
  function doubleTap(e) {
    const t = performance.now(),
      was = lastTap;
    lastTap = { t, x: e.clientX, y: e.clientY };
    if (!was || t - was.t > 320 || Math.hypot(e.clientX - was.x, e.clientY - was.y) > 30 * Li.L.s) return false;
    if (painting() || HXA.Frame.framing() || HXA.Frame.zoomNow() <= 1) return false;
    lastTap = null;
    fitWhole();
    return true;
  }

  function fitWhole() {
    HXA.Frame.setZoom(1, 0.5, 0.5);
    HXA.App.changed('picture');
  }

  function down(e) {
    if (!P.state.plates.length) return;
    // the first finger of a new touch: nothing else can be down, so any finger still listed was lost on the way (on
    // the iPhone a grab begun on the deck could leave one behind, and the next one-finger drag read as a pinch: his
    // report 20 Dec 2026)
    if (e.isPrimary) pts.clear();
    try {
      document.getElementById('touch').setPointerCapture(e.pointerId);
    } catch {
      /* this browser keeps the finger where it came down; the document hears it lift either way */
    }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start = snapshot();
    if (pts.size > 1) endStroke(); // a pinch, not a stroke (α0.6)
    if (pts.size > 1) lastPaint = ring = null; // a second finger ends the stroke (review, α0.5): no line across the photo
    if (pts.size === 1 && doubleTap(e)) return;
    if (P.state.mode !== 'adjust') return;
    if (HXA.Frame.framing()) {
      const [u, v] = shownAt(e);
      start.grab = pts.size === 1 ? cropGrab(u, v) : null;
      start.cropAt = { ...P.state.frame.crop };
    } else if (painting() && pts.size === 1) (HXA.Brush.open() ? retouch : paint)(e, true);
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
    // two fingers zoom and move the view (α0.5), except on an upper layer, where a pinch sizes the layer
    if (pts.size > 1 && start.pts.length > 1 && !(mode === 'layers' && st.sel > 0) && !HXA.Frame.framing() && mode !== 'save')
      return pinchZoom(k);
    const a = start.pts[0],
      now = [...pts.values()][0],
      z = HXA.Frame.zoomNow(),
      p0 = Li.L.plate;
    const du = (now.x - a.x) / pw / z,
      dv = (now.y - a.y) / ph / z,
      whole = HXA.Frame.framing(),
      from = HXA.Frame.screenToShown((a.x / k - p0.x) / p0.w, (a.y / k - p0.y) / p0.h),
      [dx, dy] = HXA.Frame.deltaToStack(du, dv, whole, from); // the photo's own units, through crop, turn and tip
    if (mode === 'adjust') {
      if (whole && start.grab) moveCrop(start, du, dv);
      else if (painting() && pts.size === 1) return HXA.Brush.open() ? HXA.Brush.busy() && retouch(e, false) : paint(e, false);
      return;
    }
    if ((mode === 'mask' && start.shutter) || (mode === 'effects' && start.centre)) dragging(true);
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

  // while a target (an effect's centre, a mask's oval) moves under the finger, the deck fades out of its way, and comes
  // back when the finger lifts; nothing is closed or thrown away (his pick, 20 Dec 2026)
  function dragging(on) {
    document.getElementById('stage').classList.toggle('placing', !!on && pts.size === 1);
  }

  // the pinch: the zoom follows the fingers' spread, and the spot under their middle stays under it
  function pinchZoom(k) {
    const p = Li.L.plate,
      v0 = start.view,
      [a, b] = start.pts,
      [c, d] = [...pts.values()],
      frac = (q, r) => [((q.x + r.x) / 2 / k - p.x) / p.w, ((q.y + r.y) / 2 / k - p.y) / p.h],
      [s0x, s0y] = frac(a, b),
      [s1x, s1y] = frac(c, d),
      z0 = Math.max(1, v0.z),
      z1 = (z0 * spread()) / spread(start.pts),
      // the shown spot under the fingers' middle when they came down, through the window as it was then
      qx = v0.cx - 0.5 / z0 + s0x / z0,
      qy = v0.cy - 0.5 / z0 + s0y / z0,
      zc = Math.max(1, Math.min(HXA.DB.adjust.zoom.max, z1));
    HXA.Frame.setZoom(zc, qx - s1x / zc + 0.5 / zc, qy - s1y / zc + 0.5 / zc);
    HXA.App.changed('picture');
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
    if (pts.has(e.pointerId) && pts.size > 1) lastPaint = null; // a finger lifting mid-pinch starts a fresh stroke
    pts.delete(e.pointerId);
    dragging(false);
    if (!pts.size) grabbed = false;
    start = pts.size ? snapshot() : null;
    if (!pts.size && HXA.Brush.busy() && HXA.Brush.up()) return HXA.App.changed('picture');
    if (!pts.size && (ring || lastPaint)) {
      if (P.state.brush.mode === 'erase') HXA.Adjust.rubbedOut(); // everything rubbed out is nothing waiting (α0.5.1)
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
    t.addEventListener('lostpointercapture', up); // a finger the layer lost never stays behind as a stale point
    document.addEventListener('pointerdown', grabUnderDeck, true);
    document.addEventListener(
      'click',
      e => {
        if (performance.now() > swallowUntil) return;
        e.stopPropagation();
        e.preventDefault();
      },
      true
    );
    document.addEventListener('pointermove', pendingMove, true);
    // a finger the photo's layer could not take to itself (the iPhone keeps a finger on the element it came down on)
    // still moves what it holds: its moves are heard on the document
    document.addEventListener(
      'pointermove',
      e => {
        if (e.target === document.getElementById('touch') || !pts.has(e.pointerId)) return;
        if (taken === e.pointerId) e.stopPropagation(); // the dial under it never turns while it holds the centre
        moved(e);
      },
      true
    );
    // a finger lifting anywhere is let go, wherever the browser sent it (the deck, a word, the photo)
    document.addEventListener(
      'pointerup',
      e => {
        pending = null;
        if (taken === e.pointerId) {
          taken = null;
          swallowUntil = performance.now() + 80; // the browser's own click follows the lift at once; a real tap after it is a tap
          e.stopPropagation(); // a lift after moving the centre is never a tap on the word or the dial's name
        }
        if (pts.has(e.pointerId)) up(e);
      },
      true
    );
    // a finger the browser took back (a cancel sent to another element) is let go here too, never left holding
    // (a stroke of retouch it interrupted is judged like one a second finger interrupts, α0.6)
    document.addEventListener(
      'pointercancel',
      e => {
        pending = null;
        if (!pts.has(e.pointerId)) return;
        endStroke();
        up(e);
      },
      true
    );
  }

  HXA.Touch = { init, drawOver, placeTouch, fitWhole, CONTROLS, grabbing: () => grabbed };
})();
