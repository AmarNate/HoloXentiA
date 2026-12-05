/* HXA · home
 * The bench before a photo: a spotlight from above onto a static hologram of the X, his split laid over it
 * (red against cyan, a violet core, a magenta seam, a few slices shifted, scanlines). Approved 5 Dec 2026.
 * Drawn once per layout on its own canvas; gone the moment a photo lands.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const SPLIT = [
    ['rgb(255,40,70)', -1, 0.95],
    ['rgb(0,230,220)', 1, 0.95],
    ['rgb(120,60,255)', 0, 0.35]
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
      g.fill();
    });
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
  function hologram(g, W, H, k, cx, cy, size) {
    const layer = document.createElement('canvas');
    layer.width = W * k;
    layer.height = H * k;
    const L = layer.getContext('2d');
    L.scale(k, k);
    L.globalCompositeOperation = 'lighter';
    SPLIT.forEach(([col, dir, a]) => emitter(L, cx + dir * 7, cy + dir * 0.5, size, col, a));
    L.font = '900 30px "HXA Doto", monospace';
    L.textAlign = 'center';
    SPLIT.forEach(([col, dir]) => {
      L.fillStyle = col;
      L.fillText('HoloXentiA', cx + dir * 2, cy + size + 64);
    });
    g.drawImage(layer, 0, 0, W, H);
    [
      [cy - 4, 10, -14],
      [cy + 24, 5, 18],
      [cy + 50, 3, -8]
    ].forEach(([y, h, dx]) => g.drawImage(layer, 0, y * k, W * k, h * k, dx, y, W, h));
    g.fillStyle = 'rgba(255,0,170,0.55)';
    g.fillRect(cx - size * 1.1, cy + 18, size * 2.2, 1.2);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(0,0,0,0.35)';
    for (let y = cy - size - 10; y < cy + size + 90; y += 3) g.fillRect(cx - size * 1.6, y, size * 3.2, 1);
    g.globalCompositeOperation = 'source-over';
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

  HXA.Home = { show };
})();
