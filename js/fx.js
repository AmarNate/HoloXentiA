/* HXA · fx
 * Contents:
 *   1. the shared shader parts: the picture in, the mask, the finish (effect mixed in only where the mask lets it)
 *   2. the effects, one shader each (glow has three passes: pick the colour, blur it small, add it back)
 *   3. running the stack of effects on the finished layers, in the order the light passes through
 * Every pixel size is set at a 1080 px short side and scaled to the render, so the screen and the save match.
 * Every effect is texture-agnostic and carries u_time, so video frames can feed it later (Phase 2).
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB;
  let progs = null,
    smallA = null,
    smallB = null;

  // ── 1. the shared shader parts ──────────────────────────────────

  const HEAD = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;      // the stack so far
uniform vec2 u_frame;         // render size in pixels
uniform float u_k;            // render pixels per pixel at 1080
uniform vec4 u_a;             // the effect's options, in its own order
uniform vec4 u_b;
uniform float u_time;         // reserved for video (Phase 2)
uniform int u_maskOn;
uniform vec4 u_mask;          // centre xy (uv), radius x/y (pixels)
uniform float u_feather;
uniform int u_invert;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 pic(vec2 uv) { return texture(u_src, uv).rgb; }
float maskAt(vec2 uv) {
  vec2 p = (uv - u_mask.xy) * u_frame;
  float r = min(u_mask.z, u_mask.w);
  float m = 1.0 - smoothstep(-u_feather, u_feather, (length(p / u_mask.zw) - 1.0) * r);
  return u_invert == 1 ? 1.0 - m : m;
}
void finish(vec3 fx) {
  float m = u_maskOn == 1 ? maskAt(v_uv) : 1.0;
  o = vec4(mix(pic(v_uv), clamp(fx, 0.0, 1.0), m) + u_time * 0.0, 1.0);
}
`;

  // ── 2. the effects ──────────────────────────────────────────────

  const FS = {
    // his split (the 3 Dec 2022 portrait): red one way, cyan (green and blue together) the other
    rgbsplit: `
void main() {
  float a = radians(u_a.y);
  vec2 off = u_a.x * u_k * vec2(cos(a), sin(a)) / u_frame;
  finish(vec3(pic(v_uv + off).r, pic(v_uv - off).gb));
}`,

    // streaks toward the centre; a clear core stays sharp; jittered so the streaks never band
    zoom: `
void main() {
  vec2 c = u_b.xy, d = v_uv - c;
  float asp = u_frame.x / u_frame.y;
  float far = smoothstep(u_a.y, u_a.y + 0.25, length(d * vec2(asp, 1.0)));
  float len = u_a.x * 0.45 * far;
  vec3 sum = vec3(0.0);
  float j = hash(v_uv * u_frame);
  for (int i = 0; i < 40; i++) {
    float t = (float(i) + j) / 40.0;
    sum += pic(c + d * (1.0 - len * t));
  }
  finish(sum / 40.0);
}`,

    // a blur along the angle, then echoes: copies trailing behind, each one fainter, kept where they are lighter
    motion: `
void main() {
  float a = radians(u_a.y);
  vec2 dir = u_a.x * u_k * vec2(cos(a), sin(a)) / u_frame;
  vec3 sum = vec3(0.0);
  float j = hash(v_uv * u_frame);
  for (int i = 0; i < 32; i++) sum += pic(v_uv + dir * ((float(i) + j) / 32.0 - 0.5));
  vec3 c = sum / 32.0;
  int n = int(u_a.z + 0.5);
  float w = 1.0;
  for (int e = 1; e <= 6; e++) {
    if (e > n) break;
    w *= 1.0 - u_a.w;
    vec3 g = pic(v_uv - dir * float(e));
    c = max(c, g * w);   // an echo shows where it is lighter, so the trail never washes the picture out
  }
  finish(c);
}`,

    // the dark lifted into a grey, some colour taken out (his reference: grey 0.26/0.25/0.24 at 22%, 12% less colour)
    fade: `
void main() {
  vec3 c = pic(v_uv);
  c = mix(c, vec3(luma(c)), u_a.w);
  vec3 grey = vec3(u_a.y) + u_a.z * vec3(0.001, 0.0, -0.001);   // warmth 10: 0.26 / 0.25 / 0.24
  finish(mix(c, grey, u_a.x));
}`,

    // more colour where there is little, less where there is plenty
    vibrance: `
void main() {
  vec3 c = pic(v_uv);
  float s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  float k = 1.0 + u_a.x * (u_a.x > 0.0 ? (1.0 - s) : 1.0);
  finish(mix(vec3(luma(c)), c, k));
}`,

    // unsharp mask, held inside the neighbourhood's own darkest and lightest: an edge can never overshoot, so no halo
    sharpen: `
void main() {
  vec2 px = u_a.y * u_k / u_frame;
  vec3 c = pic(v_uv), mn = c, mx = c, blur = c * 4.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    if (x == 0 && y == 0) continue;
    vec3 n = pic(v_uv + vec2(x, y) * px);
    mn = min(mn, n);
    mx = max(mx, n);
    blur += n * ((x == 0 || y == 0) ? 2.0 : 1.0);
  }
  blur /= 16.0;
  finish(clamp(c + (c - blur) * u_a.x, mn, mx));
}`,

    // glow, pass 1: only the chosen colours, only where they are bright
    glowPick: `
vec3 hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
}
void main() {
  vec3 c = pic(v_uv), h = hsv(c);
  float bright = smoothstep(0.25, 0.85, h.z);
  float w = 1.0;
  if (u_a.y < 359.0) {
    float dh = abs(h.x * 360.0 - u_a.x);
    dh = min(dh, 360.0 - dh);
    w = (1.0 - smoothstep(u_a.y * 0.5, u_a.y * 0.5 + 15.0, dh)) * smoothstep(0.12, 0.3, h.y);
  }
  o = vec4(c * w * bright, 1.0);
}`,

    // glow, pass 2: a gaussian along one direction (run twice: across, then down)
    blur: `
void main() {
  vec2 step1 = u_b.xy * u_a.x / u_frame;
  vec3 s = vec3(0.0);
  float wt = 0.0;
  for (int i = -6; i <= 6; i++) {
    float w = exp(-0.125 * float(i * i));
    s += pic(v_uv + step1 * float(i) * 0.5) * w;
    wt += w;
  }
  o = vec4(s / wt, 1.0);
}`,

    // glow, pass 3: the shine screened back onto the picture
    glowAdd: `
uniform sampler2D u_glow;
void main() {
  vec3 g = texture(u_glow, v_uv).rgb * u_a.z;
  finish(1.0 - (1.0 - pic(v_uv)) * (1.0 - g));
}`
  };

  // all or nothing: a shader that fails leaves no half-made set behind to break the next draw
  function compile(ctx) {
    const made = {};
    for (const k in FS) made[k] = HXA.GL.program(ctx.gl, HEAD + FS[k]);
    progs = made;
  }

  // ── 3. running the stack ────────────────────────────────────────

  // the options of one effect as the shader wants them (the order in the db)
  function values(e) {
    const ps = DB.effects[e.id].p,
      v = ps.map(([id]) => e.v[id]);
    const at = i => v[i] || 0;
    if (e.id === 'glow') return [at(0), at(1), at(2) / 100, at(3)];
    if (e.id === 'zoom') return [at(0) / 100, at(1) / 100, 0, 0];
    if (e.id === 'fade') return [at(0) / 100, at(1) / 100, at(2), at(3) / 100];
    if (e.id === 'vibrance') return [at(0) / 100, 0, 0, 0];
    if (e.id === 'motion') return [at(0), at(1), at(2), at(3) / 100];
    if (e.id === 'sharpen') return [at(0) / 100, at(1) / 10, 0, 0];
    return [at(0), at(1), 0, 0];
  }

  function bind(ctx, pr, src, to, a, b, mask) {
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
    gl.uniform4fv(u.u_a, a);
    if (u.u_b) gl.uniform4fv(u.u_b, b || [0, 0, 0, 0]);
    if (u.u_time) gl.uniform1f(u.u_time, 0);
    if (u.u_maskOn) gl.uniform1i(u.u_maskOn, mask ? 1 : 0);
    if (mask) {
      const m = HXA.Compositor.maskUniforms(mask, to.w, to.h);
      gl.uniform4fv(u.u_mask, m.c);
      gl.uniform1f(u.u_feather, m.feather);
      gl.uniform1i(u.u_invert, mask.invert ? 1 : 0);
    }
  }

  function small(ctx, w, h) {
    const sw = Math.max(1, Math.round(w / 4)),
      sh = Math.max(1, Math.round(h / 4));
    if (smallA && smallA.w === sw && smallA.h === sh) return;
    [smallA, smallB].forEach(t => HXA.GL.free(ctx, t));
    smallA = smallB = null; // if the chip refuses a new one, nothing points at the freed pair
    const a = HXA.GL.target(ctx, sw, sh),
      b = HXA.GL.target(ctx, sw, sh);
    smallA = a;
    smallB = b;
  }

  // one effect from 'from' into 'to'
  function one(ctx, e, from, to) {
    const gl = ctx.gl,
      a = values(e),
      mask = e.mask && e.mask.on ? e.mask : null;
    if (e.id !== 'glow') {
      const b = e.id === 'zoom' ? [e.centre.x, 1 - e.centre.y, 0, 0] : null;
      bind(ctx, progs[e.id], from, to, a, b, mask);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }
    small(ctx, to.w, to.h);
    bind(ctx, progs.glowPick, from, smallA, a);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const r = (a[3] * Math.min(to.w, to.h)) / 1080 / 4; // the shine's radius at the quarter size
    bind(ctx, progs.blur, smallA, smallB, [r, 0, 0, 0], [1, 0, 0, 0]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    bind(ctx, progs.blur, smallB, smallA, [r, 0, 0, 0], [0, 1, 0, 0]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    bind(ctx, progs.glowAdd, from, to, a, null, mask);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, smallA.tex);
    gl.uniform1i(progs.glowAdd.u.u_glow, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }

  // every visible effect, first to last; from and to are swapped after each; returns [result, spare]
  function run(ctx, effects, from, to) {
    if (!progs) compile(ctx);
    for (const e of effects) {
      if (e.hidden) continue;
      one(ctx, e, from, to);
      [from, to] = [to, from];
    }
    return [from, to];
  }

  // the graphics chip was rebuilt: everything made on the old one is gone
  function reset() {
    progs = null;
    smallA = smallB = null;
  }

  // a new effect with the db's defaults
  function make(id) {
    const v = {};
    DB.effects[id].p.forEach(([k, , , d]) => (v[k] = d));
    return { id, v, hidden: false, mask: null, param: DB.effects[id].p[0][0], centre: { x: 0.5, y: 0.45 } };
  }

  HXA.FX = { run, reset, make, values };
})();
