/* HXA · light
 * Contents:
 *   1. the layout: the stage scaled to the phone, the X, the plate and the rows, all measured from the X
 *   2. the colour: the photo's light into the lamps (CSS variables)
 *   3. the light layer: the beam (two lines, shine outside only), the plate's backlight and seam, the spark
 *   4. the X (the squint-frame emitter) and the plates glyph
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates,
    NS = 'http://www.w3.org/2000/svg';
  const L = {}; // the current layout, in stage units (402 wide)

  // ── 1. the layout ───────────────────────────────────────────────

  function layout() {
    const s = window.innerWidth / DB.stage.width;
    const probe = document.getElementById('probe').getBoundingClientRect();
    const H = window.innerHeight / s;
    const safeTop = probe.top / s,
      safeBottom = (window.innerHeight - probe.bottom) / s;
    L.s = s;
    L.H = H;
    L.xC = 201;
    L.xY = H - Math.max(DB.x.fromBottom, safeBottom + 24);
    L.topY = Math.max(safeTop, 6);
    L.plateBottom = L.xY - DB.plateGap;
    L.plateTop = L.topY + 44;
    plateRect();
    const st = document.getElementById('stage');
    st.style.height = H + 'px';
    st.style.transform = 'scale(' + s + ')';
    return L;
  }

  // the photo, whole, as large as it fits, standing on the plate's bottom edge
  function plateRect() {
    const base = P.state.plates[0];
    const aw = DB.stage.width - 2 * DB.plateSide,
      ah = L.plateBottom - L.plateTop;
    const ar = base ? base.W / base.H : 3 / 4;
    let w = aw,
      h = aw / ar;
    if (h > ah) {
      h = ah;
      w = ah * ar;
    }
    L.plate = { x: (DB.stage.width - w) / 2, y: L.plateBottom - h, w, h };
  }

  // a point on the left or right beam edge at height y
  function edgeX(side, y) {
    const ax = side < 0 ? L.xC - 4 : L.xC + 4,
      ay = L.xY - 16;
    const bx = side < 0 ? L.plate.x : L.plate.x + L.plate.w;
    return ax + ((bx - ax) * (ay - y)) / (ay - L.plateBottom);
  }

  // ── 2. the colour ───────────────────────────────────────────────

  function applyColour() {
    const c = P.state.colour || HXA.Plates.lamps(DB.beamCool);
    const r = document.documentElement.style;
    r.setProperty('--beam', c.beam.join(', '));
    r.setProperty('--core', 'rgb(' + c.core.join(',') + ')');
    r.setProperty('--off', 'rgb(' + c.off.join(',') + ')');
  }

  // ── 3. the light layer ──────────────────────────────────────────

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function drawLight(open) {
    const svg = document.getElementById('light');
    svg.setAttribute('width', 402);
    svg.setAttribute('height', L.H);
    svg.innerHTML = '';
    const B = 'rgb(' + (P.state.colour || HXA.Plates.lamps(DB.beamCool)).beam.join(',') + ')';
    defs(svg, B);
    if (open && P.state.plates.length) beam(svg, B);
    socket(svg, B);
  }

  function defs(svg, B) {
    const d = el('defs', {}, svg),
      p = L.plate,
      ax = L.xC,
      ay = L.xY - 16;
    const cp = el('clipPath', { id: 'outside' }, d);
    el(
      'path',
      {
        'clip-rule': 'evenodd',
        d: `M0 0H402V${L.H}H0Z M${ax - 4} ${ay}L${p.x} ${L.plateBottom}L${p.x + p.w} ${L.plateBottom}L${ax + 4} ${ay}Z`
      },
      cp
    );
    const f1 = el('filter', { id: 'soft', x: '-50%', y: '-50%', width: '200%', height: '200%' }, d);
    el('feGaussianBlur', { stdDeviation: 7 }, f1);
    const f2 = el('filter', { id: 'soft2', x: '-50%', y: '-50%', width: '200%', height: '200%' }, d);
    el('feGaussianBlur', { stdDeviation: 2.2 }, f2);
    gradient(d, 'edgeL', ax - 4, ay, p.x, L.plateBottom, B);
    gradient(d, 'edgeR', ax + 4, ay, p.x + p.w, L.plateBottom, B);
    const lip = el('linearGradient', { id: 'lip', x1: p.x, y1: 0, x2: p.x + p.w, y2: 0, gradientUnits: 'userSpaceOnUse' }, d);
    el('stop', { offset: 0, 'stop-color': B, 'stop-opacity': 0.15 }, lip);
    el('stop', { offset: 0.5, 'stop-color': 'var(--core)', 'stop-opacity': 0.95 }, lip);
    el('stop', { offset: 1, 'stop-color': B, 'stop-opacity': 0.15 }, lip);
  }

  // brightest at the X, fading as it climbs, bright again where it meets the plate
  function gradient(d, id, x1, y1, x2, y2, B) {
    const g = el('linearGradient', { id, x1, y1, x2, y2, gradientUnits: 'userSpaceOnUse' }, d);
    [
      [0, 0.95],
      [0.55, 0.45],
      [1, 0.8]
    ].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': B, 'stop-opacity': a }, g));
  }

  function beam(svg, B) {
    const p = L.plate,
      ax = L.xC,
      ay = L.xY - 16,
      by = L.plateBottom;
    const edges = `M${ax - 4} ${ay}L${p.x} ${by}M${ax + 4} ${ay}L${p.x + p.w} ${by}`;
    const out = el('g', { 'clip-path': 'url(#outside)' }, svg);
    el(
      'rect',
      { x: p.x, y: p.y, width: p.w, height: p.h, fill: 'none', stroke: B, 'stroke-opacity': 0.3, 'stroke-width': 30, filter: 'url(#soft)' },
      out
    );
    el(
      'rect',
      {
        x: p.x,
        y: p.y,
        width: p.w,
        height: p.h,
        fill: 'none',
        stroke: B,
        'stroke-opacity': 0.35,
        'stroke-width': 6,
        filter: 'url(#soft2)'
      },
      out
    );
    el('path', { d: edges, stroke: B, 'stroke-opacity': 0.32, 'stroke-width': 22, fill: 'none', filter: 'url(#soft)' }, out);
    el('path', { d: edges, stroke: B, 'stroke-opacity': 0.45, 'stroke-width': 5, fill: 'none', filter: 'url(#soft2)' }, out);
    el('path', { d: `M${ax - 4} ${ay}L${p.x} ${by}`, stroke: 'url(#edgeL)', 'stroke-width': 0.8, fill: 'none' }, svg);
    el('path', { d: `M${ax + 4} ${ay}L${p.x + p.w} ${by}`, stroke: 'url(#edgeR)', 'stroke-width': 0.8, fill: 'none' }, svg);
    el('path', { d: `M${p.x} ${by - 0.5}L${p.x + p.w} ${by - 0.5}`, stroke: B, 'stroke-opacity': 0.22, 'stroke-width': 3 }, svg);
    el('path', { d: `M${p.x} ${by - 0.5}L${p.x + p.w} ${by - 0.5}`, stroke: 'url(#lip)', 'stroke-width': 1 }, svg);
    el(
      'path',
      {
        class: 'spark',
        d: `M${ax - 4} ${ay}L${p.x} ${by}`,
        stroke: 'var(--core)',
        'stroke-width': 1,
        'stroke-linecap': 'round',
        fill: 'none',
        pathLength: 100,
        'stroke-dasharray': '7 300',
        style: 'animation: spark 3.6s linear infinite'
      },
      svg
    );
    nodes(svg, B);
  }

  // the lit points where each row meets the beam
  function nodes(svg, B) {
    (L.nodes || []).forEach(n => {
      const x = edgeX(n.side, n.y);
      if (n.on) {
        el('circle', { cx: x, cy: n.y, r: 6, fill: B, 'fill-opacity': 0.18 }, svg);
        el('circle', { cx: x, cy: n.y, r: 4.2, fill: 'none', stroke: 'var(--core)', 'stroke-width': 1.2 }, svg);
        el('circle', { cx: x, cy: n.y, r: 1.5, fill: 'var(--core)' }, svg);
      } else el('circle', { cx: x, cy: n.y, r: 2, fill: B, 'fill-opacity': 0.7 }, svg);
    });
  }

  // the bench under the X catches the emitter
  function socket(svg, B) {
    el('ellipse', { cx: L.xC, cy: L.xY + 22, rx: 46, ry: 7, fill: B, 'fill-opacity': 0.1, filter: 'url(#soft2)' }, svg);
    el('ellipse', { cx: L.xC, cy: L.xY + 20, rx: 21, ry: 4, fill: 'none', stroke: B, 'stroke-opacity': 0.35, 'stroke-width': 0.8 }, svg);
    el('ellipse', { cx: L.xC, cy: L.xY + 20.6, rx: 15, ry: 2.6, fill: '#000', 'fill-opacity': 0.6 }, svg);
  }

  // ── 4. the X and the plates glyph ───────────────────────────────

  // four tapered funnels of light from one white root, strings bending between the arms
  function xGlyph(B) {
    let arms = '',
      strings = '';
    [45, 135, 225, 315].forEach(ang => {
      const a = (ang * Math.PI) / 180,
        ex = 22 + 9.5 * Math.cos(a),
        ey = 22 + 9.5 * Math.sin(a);
      const px = -Math.sin(a),
        py = Math.cos(a),
        f = n => n.toFixed(2);
      arms +=
        `<path d="M${f(22 + 1.6 * px)} ${f(22 + 1.6 * py)}L${f(ex + 0.35 * px)} ${f(ey + 0.35 * py)}` +
        `L${f(ex - 0.35 * px)} ${f(ey - 0.35 * py)}L${f(22 - 1.6 * px)} ${f(22 - 1.6 * py)}Z" fill="url(#arm)"/>`;
    });
    [0, 90, 180, 270].forEach(q =>
      [5.5, 7.5, 9.2].forEach((r, k) => {
        const a0 = ((q + 53 + k * 3) * Math.PI) / 180,
          a1 = ((q + 127 - k * 3) * Math.PI) / 180;
        strings +=
          `<path d="M${(22 + r * Math.cos(a0)).toFixed(2)} ${(22 + r * Math.sin(a0)).toFixed(2)}Q22 22 ` +
          `${(22 + r * Math.cos(a1)).toFixed(2)} ${(22 + r * Math.sin(a1)).toFixed(2)}" fill="none" stroke="${B}" ` +
          `stroke-opacity="${(0.55 - k * 0.12).toFixed(2)}" stroke-width="0.45"/>`;
      })
    );
    return (
      `<svg width="44" height="44" viewBox="0 0 44 44"><defs><radialGradient id="arm" cx="22" cy="22" r="10" ` +
      `gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="0.45" stop-color="var(--core)"/>` +
      `<stop offset="1" stop-color="${B}" stop-opacity="0.35"/></radialGradient></defs>` +
      `<circle cx="22" cy="22" r="12" fill="${B}" fill-opacity="0.1"/>${strings}` +
      `<g style="filter: drop-shadow(0 0 3px ${B})">${arms}</g><circle cx="22" cy="22" r="1.5" fill="#fff"/></svg>`
    );
  }

  // glass slivers, one per plate; the top one lit when the plates are open
  function platesGlyph(B, n, lit) {
    let s = '<svg width="44" height="44" viewBox="0 0 44 44">';
    for (let i = 0; i < Math.max(1, Math.min(n, 3)); i++) {
      const y = 14 + i * 6,
        top = i === 0;
      s +=
        `<path d="M12 ${y}L32 ${y}L29.5 ${y + 4}L14.5 ${y + 4}Z" fill="${B}" fill-opacity="${top && lit ? 0.22 : 0.05}" ` +
        `stroke="${B}" stroke-opacity="${top && lit ? 1 : 0.5}" stroke-width="0.9"/>`;
      if (top && lit)
        s += `<path d="M12.5 ${y}L31.5 ${y}" stroke="#fff" stroke-width="1" stroke-linecap="round" style="filter: drop-shadow(0 0 3px ${B})"/>`;
    }
    return s + '</svg>';
  }

  HXA.Light = { L, layout, plateRect, edgeX, applyColour, drawLight, xGlyph, platesGlyph };
})();
