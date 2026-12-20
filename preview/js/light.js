/* HXA · light
 * Contents:
 *   1. the layout: the stage scaled to the phone, the X, the plate and the rows, all measured from the X
 *   2. the colour: the photo's light into the lamps (CSS variables)
 *   3. the light: the deck (a wide, shallow hologram cast up from the X over the photo, light only), the spark;
 *      round the photo the field is pitch black, so the picture is always judged against black (his ruling, 4 Dec)
 *   4. the X (the squint-frame emitter)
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
    setDeck(P.state.mode);
    // the crop and dodge & burn need every corner of the photo under a finger: the photo stands above the deck
    if (HXA.Frame.above()) L.plateBottom = L.deckTop - 12;
    L.deckBottom = L.xY - DB.deck.bottomInset;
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
    const ar = base ? HXA.Frame.aspect(HXA.Frame.framing()) : 3 / 4; // framing: the whole view, else the crop
    let w = aw,
      h = aw / ar;
    if (h > ah) {
      h = ah;
      w = ah * ar;
    }
    // a photo that fills the height stands on its bottom edge; a wider one (a landscape, a 16:9, a wide crop) sits in
    // the middle of the room, so the deck no longer covers most of it (his phone, 5 Dec 2026: "widescreen pics clip")
    const y = h < ah - 1 ? L.plateTop + (ah - h) / 2 : L.plateBottom - h;
    L.plate = { x: (DB.stage.width - w) / 2, y, w, h };
  }

  // the deck grows by the picks strip in the effects section; the rows always hang under the strip
  // (looks wear the same strip; adjust a row of its groups)
  function setDeck(mode) {
    const picks = mode === 'effects' || mode === 'looks' ? DB.deck.picks : mode === 'adjust' ? DB.deck.groups : 0;
    L.deckTop = L.xY - DB.deck.height - picks;
    L.rowsTop = L.deckTop + picks;
  }

  // a point on the left or right edge of the deck at height y: the full width at its top, the X's width at its base
  function edgeX(side, y) {
    const d = DB.deck,
      top = side < 0 ? d.sideInset : DB.stage.width - d.sideInset,
      base = L.xC + side * d.baseHalf;
    return base + ((top - base) * (L.deckBottom - y)) / (L.deckBottom - L.deckTop);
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

  // the socket under the X on the field; the deck on its own layer above the photo, light only (screen)
  function drawLight(open) {
    const svg = document.getElementById('light'),
      deck = document.getElementById('deckLight'),
      shade = document.getElementById('deckShade');
    [svg, deck, shade].forEach(v => {
      v.setAttribute('width', 402);
      v.setAttribute('height', L.H);
      v.innerHTML = '';
    });
    const B = 'rgb(' + (P.state.colour || HXA.Plates.lamps(DB.beamCool)).beam.join(',') + ')';
    defs(svg);
    socket(svg, B);
    if (open && P.state.plates.length) {
      drawShade(shade);
      drawDeck(deck, B);
    }
  }

  // the deck's smoked glass: the photo under the deck darkens while the deck is up, so the letters read on any
  // picture; it fades in from the top edge, and goes away with the deck (the picture is untouched underneath)
  function drawShade(svg) {
    const T = L.deckTop,
      D = L.deckBottom,
      d = el('defs', {}, svg),
      g = el('linearGradient', { id: 'shadeFill', x1: 0, y1: 0, x2: 0, y2: 1 }, d);
    el('stop', { offset: 0, 'stop-color': '#000', 'stop-opacity': 0.38 }, g);
    el('stop', { offset: 0.18, 'stop-color': '#000', 'stop-opacity': 0.62 }, g);
    el('stop', { offset: 1, 'stop-color': '#000', 'stop-opacity': 0.74 }, g);
    const l = edgeX(-1, T),
      r = edgeX(1, T);
    el('path', { d: `M${l} ${T}L${r} ${T}L${edgeX(1, D)} ${D}L${edgeX(-1, D)} ${D}Z`, fill: 'url(#shadeFill)' }, svg);
  }

  function defs(svg) {
    const d = el('defs', {}, svg);
    const f2 = el('filter', { id: 'soft2', x: '-50%', y: '-50%', width: '200%', height: '200%' }, d);
    el('feGaussianBlur', { stdDeviation: 2.2 }, f2);
  }

  // the deck: a faint sheet of light, two edges brightest at the X, a lit top lip with a handle to pull it down
  function drawDeck(svg, B) {
    const T = L.deckTop,
      D = L.deckBottom,
      l = edgeX(-1, T),
      r = edgeX(1, T),
      bl = edgeX(-1, D),
      br = edgeX(1, D);
    const d = el('defs', {}, svg);
    const f = el('filter', { id: 'deckSoft', x: '-50%', y: '-50%', width: '200%', height: '200%' }, d);
    el('feGaussianBlur', { stdDeviation: 6 }, f);
    const g = el('linearGradient', { id: 'deckFill', x1: 0, y1: 0, x2: 0, y2: 1 }, d);
    el('stop', { offset: 0, 'stop-color': B, 'stop-opacity': 0.16 }, g);
    el('stop', { offset: 0.55, 'stop-color': B, 'stop-opacity': 0.05 }, g);
    el('stop', { offset: 1, 'stop-color': B, 'stop-opacity': 0.12 }, g);
    const edges = `M${bl} ${D}L${l} ${T}M${br} ${D}L${r} ${T}`;
    el('path', { d: `M${l} ${T}L${r} ${T}L${br} ${D}L${bl} ${D}Z`, fill: 'url(#deckFill)' }, svg);
    el('path', { d: edges, stroke: B, 'stroke-opacity': 0.35, 'stroke-width': 14, fill: 'none', filter: 'url(#deckSoft)' }, svg);
    el('path', { d: edges, stroke: B, 'stroke-width': 0.9, fill: 'none' }, svg);
    el('path', { d: `M${l} ${T + 0.5}H${r}`, stroke: 'var(--core)', 'stroke-opacity': 0.55, 'stroke-width': 1 }, svg);
    el('path', { d: `M${l + 4} ${T + 2}H${r - 4}`, stroke: B, 'stroke-opacity': 0.3, 'stroke-width': 3, filter: 'url(#deckSoft)' }, svg);
    el(
      'path',
      {
        d: `M${L.xC - 22} ${T + 6}H${L.xC + 22}`,
        stroke: 'var(--core)',
        'stroke-opacity': 0.55,
        'stroke-width': 2,
        'stroke-linecap': 'round'
      },
      svg
    );
    el(
      'path',
      {
        class: 'spark',
        d: `M${bl} ${D}L${l} ${T}`,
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
  }

  // the bench under the X catches the emitter
  function socket(svg, B) {
    el('ellipse', { cx: L.xC, cy: L.xY + 22, rx: 46, ry: 7, fill: B, 'fill-opacity': 0.1, filter: 'url(#soft2)' }, svg);
    el('ellipse', { cx: L.xC, cy: L.xY + 20, rx: 21, ry: 4, fill: 'none', stroke: B, 'stroke-opacity': 0.35, 'stroke-width': 0.8 }, svg);
    el('ellipse', { cx: L.xC, cy: L.xY + 20.6, rx: 15, ry: 2.6, fill: '#000', 'fill-opacity': 0.6 }, svg);
  }

  // ── 4. the X ───────────────────────────────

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

  HXA.Light = { L, layout, setDeck, plateRect, edgeX, applyColour, drawLight, xGlyph };
})();
