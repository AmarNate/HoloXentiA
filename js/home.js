/* HXA · home
 * The bench before a photo: a spotlight from above onto a static hologram of the X, his split laid over it
 * (red against cyan, a violet core, a magenta seam, a few slices shifted, scanlines). Approved 5 Dec 2026.
 * Drawn once per layout on its own canvas; gone the moment a photo lands.
 * H · X · A (his ask, 5 Dec 2026): an H and an A stand either side of the X in the same split hologram, so the
 * emitter reads HXA everywhere it appears: here, on the icon, and faint beside the small X under the deck.
 * The icon is drawn by the same code, the X exactly in the middle of its square (tools/make_icon.js).
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const SPLIT = [
    ['rgb(255,30,80)', -1, 1],
    ['rgb(0,240,235)', 1, 1],
    ['rgb(140,60,255)', 0, 0.45]
  ];

  // one pass of the hologram: four tapered funnels from one root, strings bending between the arms
  function emitter(g, cx, cy, size, col, alpha) {
    g.save();
    g.fillStyle = col;
    g.strokeStyle = col;
    g.globalAlpha = alpha;
    [45, 135, 225, 315].forEach(deg => {
      const r = (deg * Math.PI) / 180,
        ex = cx + size * Math.cos(r),
        ey = cy + size * Math.sin(r),
        px = -Math.sin(r),
        py = Math.cos(r);
      g.beginPath();
      g.moveTo(cx + 10 * px, cy + 10 * py);
      g.lineTo(ex + 2.5 * px, ey + 2.5 * py);
      g.lineTo(ex - 2.5 * px, ey - 2.5 * py);
      g.lineTo(cx - 10 * px, cy - 10 * py);
      g.closePath();
      // a hologram is light you can see through: a thin body, bright edges, a glow round them
      g.globalAlpha = alpha * 0.3;
      g.fill();
      g.shadowColor = col;
      g.globalAlpha = alpha * 0.55; // a wide soft glow first, then the crisp lit edge on it
      g.shadowBlur = 22;
      g.lineWidth = 2.4;
      g.stroke();
      g.globalAlpha = alpha;
      g.shadowBlur = 8;
      g.lineWidth = 1.1;
      g.stroke();
      g.shadowBlur = 0;
    });
    g.globalAlpha = alpha;
    g.lineWidth = 0.8;
    [0, 90, 180, 270].forEach(q =>
      [0.55, 0.75, 0.92].forEach((rr, k) => {
        const a0 = ((q + 53 + k * 3) * Math.PI) / 180,
          a1 = ((q + 127 - k * 3) * Math.PI) / 180;
        g.globalAlpha = alpha * (0.6 - k * 0.14);
        g.beginPath();
        g.moveTo(cx + size * rr * Math.cos(a0), cy + size * rr * Math.sin(a0));
        g.quadraticCurveTo(cx, cy, cx + size * rr * Math.cos(a1), cy + size * rr * Math.sin(a1));
        g.stroke();
      })
    );
    g.restore();
  }

  // the spotlight: a focused cone from above with a hot point at its source and a pool on the floor
  function spotlight(g, cx, top, floor, size) {
    const cone = g.createLinearGradient(0, top, 0, floor);
    cone.addColorStop(0, 'rgba(255,255,255,0.2)');
    cone.addColorStop(1, 'rgba(255,255,255,0.04)');
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(cx - 14, top);
    g.lineTo(cx + 14, top);
    g.lineTo(cx + size * 1.45, floor);
    g.lineTo(cx - size * 1.45, floor);
    g.closePath();
    g.fill();
    g.save();
    g.translate(cx, floor);
    g.scale(1, 0.16);
    const pool = g.createRadialGradient(0, 0, 0, 0, 0, size * 1.5);
    pool.addColorStop(0, 'rgba(255,255,255,0.22)');
    pool.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = pool;
    g.beginPath();
    g.arc(0, 0, size * 1.5, 0, Math.PI * 2);
    g.fill();
    g.restore();
    const lamp = g.createRadialGradient(cx, top + 4, 0, cx, top + 4, 26);
    lamp.addColorStop(0, 'rgba(255,255,255,1)');
    lamp.addColorStop(0.25, 'rgba(255,255,255,0.5)');
    lamp.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lamp;
    g.fillRect(cx - 30, top - 26, 60, 60);
  }

  // the hologram three times, split, on its own layer, then laid down with a few slices shifted
  // o.name: the HoloXentiA line under it (the bench, not the icon)
  function hologram(g, W, H, k, cx, cy, size, o) {
    o = Object.assign({ name: true, mark: 0.5, gap: 1.12 }, o);
    const layer = document.createElement('canvas');
    layer.width = W * k;
    layer.height = H * k;
    const L = layer.getContext('2d');
    L.scale(k, k);
    L.globalCompositeOperation = 'lighter';
    SPLIT.forEach(([col, dir, a]) => emitter(L, cx + dir * 7, cy + dir * 0.5, size, col, a));
    // H and A either side of the X, split like it, their middles on the X's middle
    L.font = '900 ' + Math.round(size * o.mark) + 'px "HXA Doto", monospace';
    L.textAlign = 'center';
    L.textBaseline = 'middle';
    SPLIT.forEach(([col, dir, a]) => {
      L.fillStyle = col;
      L.shadowColor = col;
      L.shadowBlur = 18;
      L.globalAlpha = a * 0.5;
      L.fillText('H', cx - size * o.gap + dir * 3, cy + dir * 0.5);
      L.fillText('A', cx + size * o.gap + dir * 3, cy + dir * 0.5);
      L.shadowBlur = 0;
    });
    L.globalAlpha = 1;
    L.textBaseline = 'alphabetic';
    if (o.name) {
      L.font = '900 30px "HXA Doto", monospace';
      SPLIT.forEach(([col, dir]) => {
        L.fillStyle = col;
        L.fillText('HoloXentiA', cx + dir * 2, cy + size + 64);
      });
    }
    g.drawImage(layer, 0, 0, W, H);
    [
      [cy - 4, 10, -14],
      [cy + 24, 5, 18],
      [cy + 50, 3, -8]
    ].forEach(([y, h, dx]) => g.drawImage(layer, 0, y * k, W * k, h * k, dx, y, W, h));
    g.fillStyle = 'rgba(255,0,170,0.55)';
    g.fillRect(cx - size * 1.45, cy + 18, size * 2.9, 1.2);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(0,0,0,0.5)';
    for (let y = cy - size - 10; y < cy + size + 90; y += 3) g.fillRect(cx - size * 1.7, y, size * 3.4, 1);
    g.globalCompositeOperation = 'source-over';
    glints(g, cx, cy, size, o);
  }

  // the shine: where the projection catches the spotlight, a point of light with a short cross flare
  function glints(g, cx, cy, size, o) {
    const pts = [
      [cx + size * 0.71, cy - size * 0.71, 1],
      [cx - size * 0.71, cy + size * 0.71, 0.8],
      [cx - size * 0.18, cy - size * 0.1, 0.7],
      [cx - size * o.gap - size * o.mark * 0.28, cy - size * o.mark * 0.32, 0.6],
      [cx + size * o.gap, cy - size * o.mark * 0.42, 0.7]
    ];
    g.save();
    g.globalCompositeOperation = 'lighter';
    pts.forEach(([x, y, k]) => {
      const r = size * 0.14 * k,
        core = g.createRadialGradient(x, y, 0, x, y, r);
      core.addColorStop(0, 'rgba(255,255,255,0.95)');
      core.addColorStop(0.2, 'rgba(200,250,255,0.55)');
      core.addColorStop(1, 'rgba(120,60,255,0)');
      g.fillStyle = core;
      g.fillRect(x - r, y - r, r * 2, r * 2);
      [
        [r * 2.4, 0.9],
        [r * 1.4, 0.9]
      ].forEach(([len, w], i) => {
        const lg = i ? g.createLinearGradient(x, y - len, x, y + len) : g.createLinearGradient(x - len, y, x + len, y);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(0.5, 'rgba(255,255,255,0.75)');
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = lg;
        if (i) g.fillRect(x - w / 2, y - len, w, len * 2);
        else g.fillRect(x - len, y - w / 2, len * 2, w);
      });
    });
    g.restore();
  }

  function draw(show) {
    const cv = document.getElementById('home'),
      Li = HXA.Light.L;
    cv.hidden = !show;
    if (!show) return;
    const W = 402,
      H = Li.H,
      k = Math.min(window.devicePixelRatio || 1, 3),
      cx = 201,
      size = 120,
      cy = Li.topY + (Li.xY - Li.topY) * 0.42;
    cv.width = Math.round(W * k);
    cv.height = Math.round(H * k);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    const g = cv.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    spotlight(g, cx, Li.topY - 10, cy + size + 30, size);
    hologram(g, W, H, k, cx, cy, size);
  }

  // the dot letters must have arrived before the name is drawn
  function show(on) {
    if (!on) return draw(false);
    document.fonts.load('900 30px "HXA Doto"').then(
      () => draw(true),
      () => draw(true)
    );
  }

  // the app icon: the same scene on a square, the X exactly in its middle, no name (the phone writes HXA under it)
  function icon(px) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d'),
      u = px / 402; // drawn on a 402 square, scaled to the icon
    g.fillStyle = '#000';
    g.fillRect(0, 0, px, px);
    g.setTransform(u, 0, 0, u, 0, 0);
    const cx = 201,
      cy = 201,
      size = 104;
    spotlight(g, cx, 8, cy + size + 40, size);
    hologram(g, 402, 402, u, cx, cy, size, { name: false, mark: 0.72, gap: 1.08 });
    return c;
  }

  HXA.Home = { show, icon };
})();
