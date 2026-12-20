/* HXA · adjust (α0.3)
 * Contents:
 *   1. the strokes: dodge & burn painted on two soft masks that follow the photo (stack units)
 *   2. the light and colour pass: exposure (and the strokes), warmth, tint, the tones, contrast, saturation, grading
 *   3. the detail pass: noise, texture, clarity, dehaze (clarity and dehaze read a small blurred copy)
 *   4. running them: after the layers, before the effects; a pass that would change nothing is skipped
 * Every pixel size is set at a 1080 px short side and scaled to the render, so the screen and the save match.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates;
  let progs = null,
    smallA = null,
    smallB = null,
    texD = null,
    texB = null,
    dirty = true;

  // ── 1. the strokes ──────────────────────────────────────────────

  const masks = { dodge: null, burn: null };
  let painted = false;

  function ensureMasks() {
    const b = P.state.plates[0];
    if (!b) return false;
    const L = DB.brush.maskLongEdge,
      k = L / Math.max(b.W, b.H),
      w = Math.max(1, Math.round(b.W * k)),
      h = Math.max(1, Math.round(b.H * k));
    ['dodge', 'burn'].forEach(n => {
      if (!masks[n] || masks[n].width !== w || masks[n].height !== h) {
        masks[n] = document.createElement('canvas');
        masks[n].width = w;
        masks[n].height = h;
        painted = false;
        dirty = true;
      }
    });
    return true;
  }

  // one soft dab at (x, y) in stack units; r in stack units of the short side; a = how much it adds (0..1)
  function dab(mode, x, y, r, a) {
    if (!ensureMasks()) return;
    const w = masks.dodge.width,
      h = masks.dodge.height,
      px = x * w,
      py = y * h,
      pr = Math.max(1, r * Math.min(w, h));
    const targets = mode === 'erase' ? [masks.dodge, masks.burn] : [masks[mode]];
    targets.forEach(cv => {
      const g = cv.getContext('2d'),
        grad = g.createRadialGradient(px, py, 0, px, py, pr);
      grad.addColorStop(0, 'rgba(255,255,255,' + a + ')');
      grad.addColorStop(0.5, 'rgba(255,255,255,' + a * 0.6 + ')');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalCompositeOperation = mode === 'erase' ? 'destination-out' : 'source-over';
      g.fillStyle = grad;
      g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    });
    if (mode !== 'erase') painted = true;
    dirty = true;
  }

  // a stroke from one point to the next, dabbed every quarter of a radius so it never beads
  function stroke(mode, x0, y0, x1, y1, r, a) {
    const b = P.state.plates[0];
    if (!b) return;
    const asp = b.W / b.H,
      dx = (x1 - x0) * Math.max(1, asp),
      dy = (y1 - y0) * Math.max(1, 1 / asp),
      n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (r * 0.25)));
    for (let i = 1; i <= n; i++) dab(mode, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, a);
  }

  function clearStrokes() {
    ['dodge', 'burn'].forEach(n => masks[n] && masks[n].getContext('2d').clearRect(0, 0, masks[n].width, masks[n].height));
    painted = false;
    dirty = true;
  }

  // the masks are dropped with the photo they belonged to
  function forgetStrokes() {
    masks.dodge = masks.burn = null;
    painted = false;
    dirty = true;
  }

  // ── 2. the light and colour pass ────────────────────────────────

  const HEAD = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;
uniform vec2 u_frame;
uniform float u_k;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 pic(vec2 uv) { return texture(u_src, uv).rgb; }
`;

  const FS = {
    tone:
      HEAD +
      `
uniform vec4 u_l1;            // exposure (stops), contrast, highlights, shadows (-1..1)
uniform vec4 u_l2;            // whites, blacks, warmth, tint
uniform vec4 u_c1;            // saturation, strokes on, the strokes' stops, 0
uniform vec3 u_g0;            // grading: the colour pushed into the shadows, midtones, highlights (amount in)
uniform vec3 u_g1;
uniform vec3 u_g2;
uniform sampler2D u_dodge;
uniform sampler2D u_burn;
void main() {
  vec3 c = pic(v_uv);
  vec3 lin = pow(c, vec3(2.2));
  float ev = u_l1.x;
  if (u_c1.y > 0.5) ev += u_c1.z * (texture(u_dodge, v_uv).a - texture(u_burn, v_uv).a);
  lin *= exp2(ev);
  lin *= vec3(1.0 + u_l2.z * 0.18, 1.0 - u_l2.w * 0.12, 1.0 - u_l2.z * 0.18);
  c = pow(max(lin, 0.0), vec3(1.0 / 2.2));
  float L = luma(c), t = L;
  t += u_l1.w * 0.32 * (1.0 - smoothstep(0.0, 0.55, L)) * smoothstep(0.0, 0.06, L);
  t += u_l1.z * 0.32 * smoothstep(0.45, 1.0, L);
  t += u_l2.x * 0.22 * smoothstep(0.6, 1.0, L);
  t += u_l2.y * 0.22 * (1.0 - smoothstep(0.0, 0.35, L));
  t = clamp(t, 0.0, 1.2);
  float tc = clamp(t, 0.0, 1.0), s = tc * tc * (3.0 - 2.0 * tc);
  t = u_l1.y >= 0.0 ? mix(t, s, u_l1.y) : mix(t, 0.5 + (t - 0.5) * 0.45, -u_l1.y);
  c = c * (t + 0.02) / (L + 0.02);
  c = mix(vec3(luma(c)), c, 1.0 + u_c1.x);
  float L2 = clamp(luma(c), 0.0, 1.0);
  float ws = 1.0 - smoothstep(0.0, 0.5, L2), wh = smoothstep(0.5, 1.0, L2), wm = clamp(1.0 - ws - wh, 0.0, 1.0);
  c += u_g0 * ws + u_g1 * wm + u_g2 * wh;
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`,

    // ── 3. the detail pass ──
    detail:
      HEAD +
      `
uniform sampler2D u_blur;     // the picture small and soft (a quarter size)
uniform vec4 u_d;             // clarity, texture, dehaze (-1..1), noise (0..1)
void main() {
  vec2 px = max(u_k, 1.0) * (1.0 + u_d.w) / u_frame;   // more smoothing reaches a little further
  vec3 c0 = pic(v_uv), c = c0;
  if (u_d.w > 0.0) {
    vec3 s = vec3(0.0);
    float wt = 0.0;
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
      vec3 n = pic(v_uv + vec2(x, y) * px);
      vec3 d = n - c0;
      float w = exp(-dot(d, d) * mix(160.0, 30.0, u_d.w) - float(x * x + y * y) * 0.2);   // close colours count, edges are kept
      s += n * w;
      wt += w;
    }
    c = mix(c0, s / wt, min(1.0, u_d.w * 1.2));
  }
  vec3 near = (pic(v_uv + vec2(px.x, 0.0)) + pic(v_uv - vec2(px.x, 0.0)) + pic(v_uv + vec2(0.0, px.y)) + pic(v_uv - vec2(0.0, px.y))) * 0.25;
  c += (c0 - near) * u_d.y * 1.6;
  vec3 bl = texture(u_blur, v_uv).rgb;
  float L = clamp(luma(c), 0.0, 1.0), mid = 1.0 - abs(L - 0.5) * 2.0;
  c += (c - bl) * u_d.x * 0.9 * (0.3 + 0.7 * mid);
  float haze = min(bl.r, min(bl.g, bl.b));
  if (u_d.z > 0.0) {
    float a = haze * u_d.z * 0.85;
    c = (c - a) / max(1.0 - a, 0.15);
    c = mix(vec3(luma(c)), c, 1.0 + u_d.z * 0.25);
  } else c = mix(c, vec3(0.78), -u_d.z * 0.4);
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`,

    // a gaussian along one direction, at the small size (run twice: across, then down)
    blur:
      HEAD +
      `
uniform vec4 u_a;             // radius in small pixels, then the direction
void main() {
  vec2 st = u_a.yz * u_a.x / u_frame;
  vec3 s = vec3(0.0);
  float wt = 0.0;
  for (int i = -6; i <= 6; i++) {
    float w = exp(-0.125 * float(i * i));
    s += pic(v_uv + st * float(i) * 0.5) * w;
    wt += w;
  }
  o = vec4(s / wt, 1.0);
}`
  };

  function compile(ctx) {
    const made = {};
    for (const k in FS) made[k] = HXA.GL.program(ctx.gl, FS[k]);
    progs = made;
  }

  // ── 4. running them ─────────────────────────────────────────────

  // the grading colour for a hue at an amount (0..100), with its own brightness taken out, so it tints, never lights
  function gradeColour(h, a) {
    const f = n => {
      const k = (n + h / 30) % 12;
      return 0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
    const rgb = [f(0), f(8), f(4)],
      l = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    return rgb.map(c => (c - l) * (a / 100) * 0.42);
  }

  // S: whose strokes count (a line's own, or the live ones while he paints)
  function toneIdle(a, S) {
    return (
      !(S ? S.painted : painted) &&
      ['exposure', 'contrast', 'highlights', 'shadows', 'whites', 'blacks', 'warmth', 'tint', 'saturation'].every(k => !a[k]) &&
      DB.adjust.tones.every(t => !a.grade[t].a)
    );
  }
  const detailIdle = a => !a.clarity && !a.texture && !a.dehaze && !a.noise;

  function idle(a, S) {
    return toneIdle(a, S) && detailIdle(a);
  }

  function upload(ctx) {
    const gl = ctx.gl;
    if (!dirty && texD) return;
    ['dodge', 'burn'].forEach(n => {
      let t = n === 'dodge' ? texD : texB;
      if (!t) {
        t = HXA.GL.texture(ctx, masks[n]);
        if (n === 'dodge') texD = t;
        else texB = t;
        return;
      }
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, masks[n]);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    });
    dirty = false;
  }

  function begin(ctx, pr, src, to) {
    const gl = ctx.gl,
      u = pr.u;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
    gl.viewport(0, 0, to.w, to.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(u.u_src, 0);
    gl.uniform2f(u.u_frame, to.w, to.h);
    gl.uniform1f(u.u_k, Math.min(to.w, to.h) / 1080);
    return u;
  }

  function small(ctx, w, h) {
    const sw = Math.max(1, Math.round(w / 4)),
      sh = Math.max(1, Math.round(h / 4));
    if (smallA && smallA.w === sw && smallA.h === sh) return;
    [smallA, smallB].forEach(t => HXA.GL.free(ctx, t));
    smallA = smallB = null;
    const a = HXA.GL.target(ctx, sw, sh),
      b = HXA.GL.target(ctx, sw, sh);
    smallA = a;
    smallB = b;
  }

  // the dodge & burn as they are now, kept with a light line when it is applied (α0.5); null when none are painted
  function snapshot() {
    if (!painted || !ensureMasks()) return null;
    const keep = n => {
      const c = document.createElement('canvas');
      c.width = masks[n].width;
      c.height = masks[n].height;
      c.getContext('2d').drawImage(masks[n], 0, 0);
      return c;
    };
    return { painted: true, dodge: keep('dodge'), burn: keep('burn'), tex: null };
  }

  // a line's own strokes on the chip, made once and kept with the line
  function lineTextures(ctx, S) {
    if (!S.tex) {
      S.tex = [HXA.GL.texture(ctx, S.dodge), HXA.GL.texture(ctx, S.burn)];
      S.gl = ctx.gl;
    }
    return S.tex;
  }

  // a line leaving the history: its stroke pictures leave the chip
  function forgetLine(S) {
    if (S.tex && S.gl) S.tex.forEach(t => S.gl.deleteTexture(t));
    S.tex = null;
  }

  // the adjust values a from 'from'; returns [result, spare]; while he holds compare, nothing runs
  // (a preview passes always, so the picks keep showing their look); S: a line's own strokes (α0.5), else the live
  function run(ctx, a, from, to, always, S) {
    if ((P.state.comparing && !always) || idle(a, S)) return [from, to];
    if (!progs) compile(ctx);
    const gl = ctx.gl,
      n = v => v / 100;
    if (!toneIdle(a, S)) {
      const strokes = S ? S.painted : painted && ensureMasks();
      let tD = texD,
        tB = texB;
      if (S && strokes) [tD, tB] = lineTextures(ctx, S);
      else if (strokes) {
        upload(ctx);
        [tD, tB] = [texD, texB];
      }
      const u = begin(ctx, progs.tone, from, to);
      gl.uniform4f(u.u_l1, a.exposure, n(a.contrast), n(a.highlights), n(a.shadows));
      gl.uniform4f(u.u_l2, n(a.whites), n(a.blacks), n(a.warmth), n(a.tint));
      gl.uniform4f(u.u_c1, n(a.saturation), strokes ? 1 : 0, DB.brush.stops, 0);
      const g = DB.adjust.tones.map(t => gradeColour(a.grade[t].h, a.grade[t].a));
      gl.uniform3fv(u.u_g0, g[0]);
      gl.uniform3fv(u.u_g1, g[1]);
      gl.uniform3fv(u.u_g2, g[2]);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, strokes ? tD : from.tex);
      gl.uniform1i(u.u_dodge, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, strokes ? tB : from.tex);
      gl.uniform1i(u.u_burn, 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
      [from, to] = [to, from];
    }
    if (!detailIdle(a)) {
      small(ctx, to.w, to.h);
      const r = (30 * Math.min(to.w, to.h)) / 1080 / 4;
      let u = begin(ctx, progs.blur, from, smallA);
      gl.uniform4f(u.u_a, r, 1, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      u = begin(ctx, progs.blur, smallA, smallB);
      gl.uniform4f(u.u_a, r, 0, 1, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      u = begin(ctx, progs.detail, from, to);
      gl.uniform4f(u.u_d, n(a.clarity), n(a.texture), n(a.dehaze), n(a.noise));
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, smallB.tex);
      gl.uniform1i(u.u_blur, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
      [from, to] = [to, from];
    }
    return [from, to];
  }

  // the graphics chip was rebuilt: everything made on the old one is gone (the strokes stay on their canvases)
  function reset() {
    progs = null;
    smallA = smallB = null;
    texD = texB = null;
    dirty = true;
  }

  HXA.Adjust = { run, reset, idle, stroke, dab, clearStrokes, forgetStrokes, snapshot, forgetLine, painted: () => painted };
})();
