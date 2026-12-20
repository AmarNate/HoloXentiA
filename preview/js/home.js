/* HXA · home
 * The bench before a photo: a spotlight from above onto a static hologram of the X, his split laid over it
 * (red against cyan, a violet core, a magenta seam, a few slices shifted, scanlines). Approved 5 Dec 2026.
 * Drawn once per layout on its own canvas; gone the moment a photo lands.
 * H · X · A (his ask, 5 Dec 2026): an H and an A stand either side of the X in the same split hologram, so the
 * emitter reads HXA everywhere it appears: here, on the icon, and faint beside the small X under the deck.
 * The icon is drawn by the same code, the X exactly in the middle of its square (tools/make_icon.js).
 * α0.4.1 (7 Dec 2026): the home moves. It arrives (lamp, cone, projection) and then idles in a quiet loop; the
 * still above stays as the icon and as the reduced-motion home.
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
  // amp: how strongly each point catches the light right now (the home's idle loop lets them catch in turn)
  function glints(g, cx, cy, size, o, amp) {
    const pts = [
      [cx + size * 0.71, cy - size * 0.71, 1],
      [cx - size * 0.71, cy + size * 0.71, 0.8],
      [cx - size * 0.18, cy - size * 0.1, 0.7],
      [cx - size * o.gap - size * o.mark * 0.28, cy - size * o.mark * 0.32, 0.6],
      [cx + size * o.gap, cy - size * o.mark * 0.42, 0.7]
    ];
    g.save();
    g.globalCompositeOperation = 'lighter';
    pts.forEach(([x, y, k], i) => {
      const r = size * 0.14 * k * (amp ? amp[i] : 1),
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

  // ── the animated home (7 Dec 2026; his yes on the storyboard and on a quiet loop for the homes only) ──
  // arrival: the lamp strikes (0 to 0.4 s), the cone falls to the floor (0.4 to 0.9 s), the hologram projects up
  // from the pool slice by slice with red and cyan closing into register (0.9 to 1.6 s), H and A flick on after it.
  // Then a quiet loop: a scan slice drifts down with the shifted slice following it, the glints catch in turn,
  // the split breathes one sharp step now and then. Every timing is in seconds, never in frames.
  const T = { lamp: 0.4, cone: 0.9, holo: 1.6, marks: 1.75, scanEvery: 3.6, scanFor: 2.4, glintEvery: 1.3, breathEvery: 2.9 };
  const anim = { raf: 0, t0: 0, sc: null, still: false };

  // an offscreen layer the size of a band of the stage, drawn once
  function layer(sc, y0, h, paint) {
    const c = document.createElement('canvas');
    c.width = Math.round(sc.W * sc.k);
    c.height = Math.round(h * sc.k);
    const g = c.getContext('2d');
    g.setTransform(sc.k, 0, 0, sc.k, 0, -y0 * sc.k);
    paint(g);
    return c;
  }

  // one colour of the hologram: the X and the name on one layer, the H and A on another (they flick on later)
  function channel(sc, col, dir, a) {
    const { cx, cy, size } = sc;
    const body = layer(sc, sc.top, sc.bot - sc.top, g => {
      g.globalCompositeOperation = 'lighter';
      emitter(g, cx + dir * 7, cy + dir * 0.5, size, col, a);
      g.font = '900 30px "HXA Doto", monospace';
      g.textAlign = 'center';
      g.fillStyle = col;
      g.fillText('HoloXentiA', cx + dir * 2, cy + size + 64);
    });
    const marks = layer(sc, sc.top, sc.bot - sc.top, g => {
      g.font = '900 ' + Math.round(size * 0.5) + 'px "HXA Doto", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = col;
      g.shadowColor = col;
      g.shadowBlur = 18;
      g.globalAlpha = a * 0.5;
      g.fillText('H', cx - size * 1.12 + dir * 3, cy + dir * 0.5);
      g.fillText('A', cx + size * 1.12 + dir * 3, cy + dir * 0.5);
    });
    return { body, marks, dir };
  }

  // the scene, laid out once per show: the spotlight on its own layer, each colour of the hologram on its own
  function build() {
    const Li = HXA.Light.L,
      size = 120,
      cy = Li.topY + (Li.xY - Li.topY) * 0.42;
    const sc = { W: 402, H: Li.H, k: Math.min(window.devicePixelRatio || 1, 2), cx: 201, cy, size };
    sc.top = cy - size - 40;
    sc.bot = cy + size + 96;
    sc.lampY = Li.topY - 10;
    sc.floor = cy + size + 30;
    sc.spot = layer(sc, 0, sc.H, g => spotlight(g, sc.cx, sc.lampY, sc.floor, size));
    sc.ch = SPLIT.map(([col, dir, a]) => channel(sc, col, dir, a));
    sc.comp = layer(sc, sc.top, sc.bot - sc.top, () => {});
    return sc;
  }

  // where every moving part is at time t (seconds since the home appeared)
  function at(t) {
    const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    const idle = Math.max(0, t - T.holo),
      scanT = idle % T.scanEvery;
    const flick = t >= T.marks + 0.15 || (t >= T.marks && t < T.marks + 0.07);
    const breath = idle > 0 && idle % T.breathEvery < 0.18 ? 1.5 : 0;
    return {
      lamp: ease(t / T.lamp),
      cone: ease((t - T.lamp) / (T.cone - T.lamp)),
      holo: ease((t - T.cone) / (T.holo - T.cone)),
      split: 10 * (1 - ease((t - T.cone) / (T.holo - T.cone))) + breath,
      marks: flick ? 1 : 0,
      scan: idle > 0 && scanT < T.scanFor ? scanT / T.scanFor : -1,
      glint: idle > 0 ? Math.floor(idle / T.glintEvery) % 5 : -1
    };
  }

  // the hologram's colours laid together, each shifted by the split
  function compose(sc, s) {
    const c = sc.comp.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, sc.comp.width, sc.comp.height);
    c.globalCompositeOperation = 'lighter';
    sc.ch.forEach(ch => {
      const dx = ch.dir * s.split * sc.k;
      c.drawImage(ch.body, dx, 0);
      if (s.marks) c.drawImage(ch.marks, dx, 0);
    });
    c.globalCompositeOperation = 'source-over';
  }

  // the slices of the hologram shifted sideways; the first one rides the scan as it drifts down
  function slices(g, sc, s) {
    const { cy, size, k } = sc;
    const ride = s.scan >= 0 ? sc.top + (sc.bot - sc.top) * s.scan : cy - 4;
    const rows = [
      [ride, 10, -14],
      [cy + 24, 5, 18],
      [cy + 50, 3, -8]
    ];
    rows.forEach(([y, h, dx]) => g.drawImage(sc.comp, 0, (y - sc.top) * k, sc.W * k, h * k, dx, y, sc.W, h));
    if (s.scan >= 0) {
      // the scan itself: a faint cyan line, as wide as the seam and fading out at its ends
      const w = size * 1.45,
        line = g.createLinearGradient(sc.cx - w, 0, sc.cx + w, 0);
      line.addColorStop(0, 'rgba(0,240,235,0)');
      line.addColorStop(0.5, 'rgba(0,240,235,0.22)');
      line.addColorStop(1, 'rgba(0,240,235,0)');
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = line;
      g.fillRect(sc.cx - w, ride + 4, w * 2, 2);
      g.globalCompositeOperation = 'source-over';
    }
  }

  // the magenta seam and the scanlines, as on the approved still
  function seamAndLines(g, sc) {
    const { cx, cy, size } = sc;
    g.fillStyle = 'rgba(255,0,170,0.55)';
    g.fillRect(cx - size * 1.45, cy + 18, size * 2.9, 1.2);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(0,0,0,0.5)';
    for (let y = cy - size - 10; y < cy + size + 90; y += 3) g.fillRect(cx - size * 1.7, y, size * 3.4, 1);
    g.globalCompositeOperation = 'source-over';
  }

  // the spotlight as far as it has come: the lamp first, then the cone growing down to the floor
  function spotIn(g, sc, s) {
    if (s.lamp <= 0) return;
    const k = sc.k,
      reach = sc.lampY + 34 + (sc.floor + 40 - sc.lampY - 34) * s.cone;
    g.save();
    g.globalAlpha = s.lamp;
    g.beginPath();
    g.rect(0, 0, sc.W * k, reach * k);
    g.clip();
    g.drawImage(sc.spot, 0, 0);
    g.restore();
  }

  // one frame of the home at time t; once it has arrived, only the hologram's band is drawn again
  function paint(cv, sc, s, full) {
    const g = cv.getContext('2d'),
      k = sc.k,
      y0 = sc.top * k,
      bh = (sc.bot - sc.top) * k;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (full) {
      g.clearRect(0, 0, cv.width, cv.height);
      spotIn(g, sc, s);
    } else {
      g.clearRect(0, y0, cv.width, bh);
      g.drawImage(sc.spot, 0, y0, cv.width, bh, 0, y0, cv.width, bh);
    }
    if (s.holo <= 0) return;
    compose(sc, s);
    g.save();
    const edge = sc.bot - (sc.bot - sc.top) * s.holo; // the projection builds up from the pool
    g.beginPath();
    g.rect(0, edge * k, cv.width, (sc.bot - edge) * k);
    g.clip();
    g.drawImage(sc.comp, 0, y0);
    g.setTransform(k, 0, 0, k, 0, 0);
    slices(g, sc, s);
    seamAndLines(g, sc);
    // the glints catch in turn; the two on H and A only once the letters are there
    const amp = [0, 1, 2, 3, 4].map(i => (i > 2 && !s.marks ? 0 : s.glint < 0 ? 1 : i === s.glint ? 1.35 : 0.75));
    glints(g, sc.cx, sc.cy, sc.size, { mark: 0.5, gap: 1.12 }, amp);
    g.restore();
  }

  const REST = { lamp: 1, cone: 1, holo: 1, split: 0, marks: 1, scan: -1, glint: -1 };
  const still = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tick(now) {
    const cv = document.getElementById('home'),
      t = (now - anim.t0) / 1000;
    paint(cv, anim.sc, at(t), anim.full || t < T.holo + 0.1);
    anim.full = false;
    anim.raf = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(anim.raf);
    anim.raf = 0;
  }

  // the home appears (the arrival plays) or is laid out again (the loop carries on where it was)
  function start() {
    const cv = document.getElementById('home'),
      arriving = cv.hidden || !anim.sc;
    stop();
    anim.sc = build();
    cv.width = Math.round(anim.sc.W * anim.sc.k);
    cv.height = Math.round(anim.sc.H * anim.sc.k);
    cv.style.width = anim.sc.W + 'px';
    cv.style.height = anim.sc.H + 'px';
    cv.hidden = false;
    if (arriving) anim.t0 = performance.now();
    anim.full = true;
    if (still()) return paint(cv, anim.sc, REST, true); // reduced motion: the approved still, nothing moves
    anim.raf = requestAnimationFrame(tick);
  }

  // the dot letters must have arrived before the name is drawn
  function show(on) {
    if (!on) {
      anim.ticket = (anim.ticket || 0) + 1;
      stop();
      document.getElementById('home').hidden = true;
      anim.sc = null;
      return;
    }
    // a photo landing before the letters arrive cancels this show (review fix: no loop behind a photo)
    const ticket = (anim.ticket = (anim.ticket || 0) + 1),
      go = () => ticket === anim.ticket && start();
    document.fonts.load('900 30px "HXA Doto"').then(go, go);
  }

  // a hidden tab draws nothing; back in view the loop picks up again
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return stop();
    if (anim.sc && !anim.raf && !still()) {
      anim.full = true;
      anim.raf = requestAnimationFrame(tick);
    }
  });

  // for the checks and the picture sheets: the home held at a moment (seconds), the loop stopped
  function hold(t) {
    stop();
    paint(document.getElementById('home'), anim.sc, t === 'rest' ? REST : at(t), true);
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

  HXA.Home = { show, icon, hold, timing: T, running: () => !!anim.raf };
})();
