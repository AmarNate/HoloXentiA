/* HXA · retouch (α0.6)
 * Contents:
 *   1. the shaders: the brush, stamp, blemish fix (its rim, then the fill), smooth (soft copy, even copy, mix), reshape
 *   2. the buffers: one for the brush, small ones for smooth and the rim; the pass kept between two strokes
 *   3. one stroke on the picture, only inside its own box
 *   4. running a pass: the painted strokes in order, then the reshape of the whole pass
 *   5. where a blemish is filled from: the picture round it is read once, when the finger lifts
 * A stroke is numbers only: { t: tool, r: radius, a: strength, p: [x, y, x, y …] } and what its tool needs (stamp and
 * blemish: dx, dy, where they read from; reshape: m, what it does). It is worked out again at any size, so the save is
 * what the screen shows. x and y are 0..1 of the photo from the top left, a radius is a share of its short side.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates,
    R = DB.retouch;

  // ── 1. the shaders ──────────────────────────────────────────────

  // the brush: every piece of the finger's path as a box round it; where boxes meet the stronger one counts, so a
  // stroke never beads and never doubles where it crosses itself
  const VS_BRUSH = `#version 300 es
in vec4 a_seg;                // from x, y to x, y (stack units, top left)
uniform vec2 u_frame;
uniform float u_r;            // the radius in pixels at this render
out vec2 v_p;
flat out vec4 v_ab;
void main() {
  vec2 a = vec2(a_seg.x, 1.0 - a_seg.y) * u_frame, b = vec2(a_seg.z, 1.0 - a_seg.w) * u_frame;
  float l = length(b - a);
  vec2 d = l > 0.001 ? (b - a) / l : vec2(1.0, 0.0), n = vec2(-d.y, d.x);
  float s = float(gl_VertexID & 1), t = float(gl_VertexID >> 1);
  v_p = mix(a - d * u_r, b + d * u_r, s) + n * u_r * (t * 2.0 - 1.0);
  v_ab = vec4(a, b);
  gl_Position = vec4(v_p / u_frame * 2.0 - 1.0, 0.0, 1.0);
}`;

  const FS_BRUSH = `#version 300 es
precision highp float;
in vec2 v_p;
flat in vec4 v_ab;
uniform float u_r;
uniform float u_hard;         // the share of the radius that is full; from there it fades to the edge
out vec4 o;
void main() {
  vec2 d = v_ab.zw - v_ab.xy;
  float t = clamp(dot(v_p - v_ab.xy, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
  o = vec4(1.0 - smoothstep(u_hard, 1.0, length(v_p - v_ab.xy - d * t) / u_r), 0.0, 0.0, 1.0);
}`;

  const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;     // else a phone may read the reshape's grid and the fine buffers at half their worth
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;      // the picture so far
uniform vec2 u_frame;         // its size in pixels
uniform sampler2D u_mask;     // the brush
uniform float u_a;            // strength, 0..1
uniform vec2 u_off;           // where it reads from: that far away (0..1, y up)
uniform vec3 u_disc;          // a blemish: its middle (0..1, y up) and its radius in pixels
vec3 pic(vec2 uv) { return texture(u_src, uv).rgb; }
float inside(vec2 uv) { return all(greaterThanEqual(uv, vec2(0.0))) && all(lessThanEqual(uv, vec2(1.0))) ? 1.0 : 0.0; }
`;
  const RIM = 32; // spots read round a blemish

  const FS = {
    stamp: `
void main() {
  vec3 c = pic(v_uv);
  vec2 from = v_uv + u_off;
  o = vec4(mix(c, pic(from), texture(u_mask, v_uv).r * u_a * inside(from)), 1.0);
}`,

    // the rim of a blemish: how the skin round it differs from the skin round the place it is filled from
    rim: `
void main() {
  float tau = 6.2831853;
  vec3 s = vec3(0.0);
  for (int a = -2; a <= 2; a++) for (int b = 0; b < 5; b++) {
    float th = (gl_FragCoord.x + float(a) * 0.4) / ${RIM}.0 * tau;
    vec2 q = u_disc.xy + vec2(cos(th), sin(th)) * u_disc.z * (0.94 + 0.08 * float(b)) / u_frame;
    s += pic(q) - (u_off == vec2(0.0) ? vec3(0.0) : pic(q + u_off));
  }
  o = vec4(clamp(s / 25.0, -1.0, 1.0) * 0.5 + 0.5, 1.0);
}`,

    // the same rim with what does not belong to the skin (a hair, a lip, the beard touching it) held back, so it never
    // bleeds into the fill
    calm: `
void main() {
  vec3 m = vec3(0.0);
  float reach = 1.0;
  for (int k = 0; k < 5; k++) {
    vec3 s = vec3(0.0);
    float wt = 0.0;
    for (int i = 0; i < ${RIM}; i++) {
      vec3 d = texelFetch(u_src, ivec2(i, 0), 0).rgb * 2.0 - 1.0, e = d - m;
      float w = k == 0 ? 1.0 : exp(-dot(e, e) / (2.0 * reach * reach));
      s += d * w;
      wt += w;
    }
    m = s / max(wt, 1e-4);
    reach = k == 0 ? 0.16 : max(0.05, reach * 0.6);
  }
  vec3 d = texelFetch(u_src, ivec2(gl_FragCoord.xy), 0).rgb * 2.0 - 1.0, e = d - m;
  o = vec4(mix(m, d, exp(-dot(e, e) / (2.0 * 0.07 * 0.07))) * 0.5 + 0.5, 1.0);
}`,

    // the fill: the texture of the place it reads from, with the light and colour of the rim flowing in from every side
    // (the exact answer for a disc: Poisson's formula)
    blemish: `
uniform sampler2D u_rim;
void main() {
  vec3 c = pic(v_uv);
  vec2 q = (v_uv - u_disc.xy) * u_frame / u_disc.z;
  float p = min(length(q), 0.86), th = atan(q.y, q.x), wt = 0.0;
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${RIM}; i++) {
    float w = (1.0 - p * p) / (1.0 - 2.0 * p * cos(th - (float(i) + 0.5) / ${RIM}.0 * 6.2831853) + p * p);
    s += (texelFetch(u_rim, ivec2(i, 0), 0).rgb * 2.0 - 1.0) * w;
    wt += w;
  }
  vec3 fill = s / wt + (u_off == vec2(0.0) ? vec3(0.0) : pic(v_uv + u_off));
  o = vec4(mix(c, clamp(fill, 0.0, 1.0), texture(u_mask, v_uv).r * u_a), 1.0);
}`,

    // a small soft copy of a part of the picture (u_win: its corner and size, 0..1, y up), the same at every render size
    soft: `
uniform vec4 u_win;
void main() {
  vec2 at = u_win.xy + v_uv * u_win.zw, st = u_win.zw / u_frame * 0.45;
  vec3 s = vec3(0.0);
  float wt = 0.0;
  for (int y = -5; y <= 5; y++) for (int x = -5; x <= 5; x++) {
    float w = exp(-0.125 * float(x * x + y * y));
    s += pic(at + st * vec2(x, y)) * w;
    wt += w;
  }
  o = vec4(s / wt, 1.0);
}`,

    // the soft copy evened out: every point becomes the mean of what is near it and like it (an edge is not like it, so
    // it stays); kept as the difference it makes
    even: `
uniform vec2 u_like;          // how alike in light, how alike in colour
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(u_src, 0) - 1;
  vec3 c = texelFetch(u_src, p, 0).rgb, s = vec3(0.0);
  float wt = 0.0;
  for (int y = -${R.reach}; y <= ${R.reach}; y++) for (int x = -${R.reach}; x <= ${R.reach}; x++) {
    int r2 = x * x + y * y;
    if (r2 > ${R.reach * R.reach}) continue;
    vec3 n = texelFetch(u_src, clamp(p + ivec2(x, y), ivec2(0), top), 0).rgb, d = n - c;
    float l = dot(d, vec3(0.2126, 0.7152, 0.0722));
    vec3 h = d - l;
    float w = exp(-l * l * u_like.x - dot(h, h) * u_like.y - float(r2) * ${(2 / (R.reach * R.reach)).toFixed(5)});
    s += n * w;
    wt += w;
  }
  o = vec4((s / wt - c) * 2.0 + 0.5, 1.0);
}`,

    // everything finer than the soft copy (pores, hairs, the sharpness of an edge) is still in the picture: only the
    // unevenness under it is taken out
    smooth: `
uniform sampler2D u_even;
void main() {
  vec3 c = pic(v_uv);
  o = vec4(clamp(c + (texture(u_even, v_uv).rgb - 0.5) * 0.5 * texture(u_mask, v_uv).r * u_a, 0.0, 1.0), 1.0);
}`,

    // the picture read where the grid says; a point nothing moved is copied as it is, every other one through a sharp
    // reading (Catmull-Rom), so a reshape does not soften the skin
    reshape: `
uniform sampler2D u_grid;
vec2 moved(vec2 q) {
  vec2 g = q * vec2(textureSize(u_grid, 0) - 1);
  ivec2 i = min(ivec2(g), textureSize(u_grid, 0) - 2);
  vec2 f = g - vec2(i);
  vec2 a = mix(texelFetch(u_grid, i, 0).rg, texelFetch(u_grid, i + ivec2(1, 0), 0).rg, f.x);
  vec2 b = mix(texelFetch(u_grid, i + ivec2(0, 1), 0).rg, texelFetch(u_grid, i + ivec2(1, 1), 0).rg, f.x);
  return mix(a, b, f.y);
}
vec3 sharp(vec2 uv) {
  vec2 p = uv * u_frame, m = floor(p - 0.5) + 0.5, f = p - m;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2;
  vec2 t0 = (m - 1.0) / u_frame, t3 = (m + 2.0) / u_frame, t12 = (m + w2 / w12) / u_frame;
  vec3 s = pic(vec2(t12.x, t0.y)) * w12.x * w0.y + pic(vec2(t0.x, t12.y)) * w0.x * w12.y + pic(t12) * w12.x * w12.y
    + pic(vec2(t3.x, t12.y)) * w3.x * w12.y + pic(vec2(t12.x, t3.y)) * w12.x * w3.y;
  return s / (w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y);
}
void main() {
  vec2 d = moved(vec2(v_uv.x, 1.0 - v_uv.y));
  o = vec4(d == vec2(0.0) ? pic(v_uv) : clamp(sharp(clamp(v_uv + vec2(d.x, -d.y), 0.0, 1.0)), 0.0, 1.0), 1.0);
}`
  };

  let progs = null;
  function compile(ctx) {
    const made = { brush: HXA.GL.program(ctx.gl, FS_BRUSH, VS_BRUSH) };
    for (const k in FS) made[k] = HXA.GL.program(ctx.gl, HEAD + FS[k]);
    progs = made;
  }

  // ── 2. the buffers ──────────────────────────────────────────────

  let mask = null, // the brush, at the picture's size
    small = null, // smooth's two small copies
    rims = null, // a blemish's rim, read and calmed
    view = null, // what is read back round a blemish
    segs = null, // the pieces of a stroke, on the chip
    grid = null, // the reshape's grid, on the chip: { tex, F, rev }
    evened = null, // how much of the stroke under the finger smooth has evened out already: { o, on, n }
    pass = null; // the picture with every finished stroke of the waiting pass: { t, key, ops }

  // buffers made again only when their size is another one; kind as in gl.js
  function sized(ctx, had, n, w, h, kinds) {
    if (had && had[0].w === w && had[0].h === h) return had;
    if (had) had.forEach(t => HXA.GL.free(ctx, t));
    const made = [];
    try {
      for (let i = 0; i < n; i++) made.push(HXA.GL.target(ctx, w, h, kinds[i]));
    } catch (e) {
      made.forEach(t => HXA.GL.free(ctx, t));
      throw e;
    }
    return made;
  }

  function brushBuffer(ctx, w, h) {
    const had = mask;
    mask = null; // if the chip refuses, nothing points at a freed one
    mask = sized(ctx, had, 1, w, h, ['mask']);
    return mask[0];
  }

  // smooth works on a copy of one size (its short side, in the db) whatever the render, so screen and save agree
  function smallBuffers(ctx) {
    const b = P.state.plates[0],
      k = R.soft / Math.min(b.W, b.H),
      had = small;
    small = null;
    small = sized(ctx, had, 2, Math.max(1, Math.round(b.W * k)), Math.max(1, Math.round(b.H * k)), ['fine', 'fine']);
    return small;
  }

  // the pieces of a stroke as the brush draws them: a tap is one piece of no length
  function pieces(ctx, p) {
    const gl = ctx.gl,
      n = Math.max(1, p.length / 2 - 1),
      d = new Float32Array(n * 4);
    for (let i = 0; i < n; i++)
      d.set([p[i * 2], p[i * 2 + 1], p[Math.min(p.length - 2, i * 2 + 2)], p[Math.min(p.length - 1, i * 2 + 3)]], i * 4);
    if (!segs) {
      segs = { vao: gl.createVertexArray(), buf: gl.createBuffer() };
      gl.bindVertexArray(segs.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, segs.buf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(0, 1);
    }
    gl.bindVertexArray(segs.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, segs.buf);
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    return n;
  }

  // the reshape's grid onto the chip, only when it is another one or has changed (two whole numbers' worth a point: 32
  // bits, so a far push still lands to a tenth of a pixel in the full-size save)
  function gridTexture(ctx, F) {
    const gl = ctx.gl;
    if (!grid) grid = { tex: gl.createTexture(), F: null, rev: -1 };
    gl.bindTexture(gl.TEXTURE_2D, grid.tex);
    if (grid.F === F && grid.rev === F.rev) return grid.tex;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, F.w, F.h, 0, gl.RG, gl.FLOAT, F.d);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    Object.assign(grid, { F, rev: F.rev });
    return grid.tex;
  }

  // ── 3. one stroke on the picture ────────────────────────────────

  // the box a stroke can touch, in whole pixels of a w x h render (y up); [x0, y0, x1, y1] in stack units
  function pixels([x0, y0, x1, y1], w, h, more) {
    const l = Math.max(0, Math.floor(x0 * w) - more),
      b = Math.max(0, Math.floor((1 - y1) * h) - more),
      r = Math.min(w, Math.ceil(x1 * w) + more),
      t = Math.min(h, Math.ceil((1 - y0) * h) + more);
    return r > l && t > b ? [l, b, r - l, t - b] : null;
  }

  function boxOf(o) {
    const b = P.state.plates[0],
      s = Math.min(b.W, b.H),
      rx = (o.r * s) / b.W,
      ry = (o.r * s) / b.H,
      box = [9, 9, -9, -9];
    for (let i = 0; i < o.p.length; i += 2) {
      box[0] = Math.min(box[0], o.p[i] - rx);
      box[1] = Math.min(box[1], o.p[i + 1] - ry);
      box[2] = Math.max(box[2], o.p[i] + rx);
      box[3] = Math.max(box[3], o.p[i + 1] + ry);
    }
    return box;
  }

  // a shader set up to read 'src' and draw into 'to', only inside a box of pixels
  function begin(ctx, name, src, to, box) {
    const gl = ctx.gl,
      pr = progs[name];
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
    gl.viewport(0, 0, to.w, to.h);
    gl.scissor(...box);
    bind(gl, 0, src, pr.u.u_src);
    gl.uniform2f(pr.u.u_frame, src.w, src.h);
    return pr.u;
  }

  function bind(gl, unit, t, at) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t.tex || t);
    gl.uniform1i(at, unit);
    gl.activeTexture(gl.TEXTURE0);
  }

  const draw = gl => gl.drawArrays(gl.TRIANGLES, 0, 3);

  // the brush of a stroke drawn into its buffer, inside the box
  function paintBrush(ctx, o, w, h, box) {
    const gl = ctx.gl,
      m = brushBuffer(ctx, w, h),
      u = progs.brush.u,
      n = pieces(ctx, o.p);
    gl.useProgram(progs.brush.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, m.fb);
    gl.viewport(0, 0, w, h);
    gl.scissor(...box);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.u_frame, w, h);
    gl.uniform1f(u.u_r, Math.max(0.75, o.r * Math.min(w, h)));
    gl.uniform1f(u.u_hard, R.tools[o.t].hard);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    return m;
  }

  // a blemish: its rim read, calmed, then the fill
  function fill(ctx, o, from, to, box) {
    const gl = ctx.gl,
      had = rims,
      disc = [o.p[0], 1 - o.p[1], Math.max(0.75, o.r * Math.min(from.w, from.h))],
      all = [0, 0, RIM, 1];
    rims = null;
    rims = sized(ctx, had, 2, RIM, 1, ['fine', 'fine']);
    let u = begin(ctx, 'rim', from, rims[0], all);
    gl.uniform3fv(u.u_disc, disc);
    gl.uniform2f(u.u_off, o.dx, -o.dy);
    draw(gl);
    begin(ctx, 'calm', rims[0], rims[1], all);
    draw(gl);
    u = begin(ctx, 'blemish', from, to, box);
    gl.uniform3fv(u.u_disc, disc);
    bind(gl, 2, rims[1], u.u_rim);
    return u;
  }

  // smooth: the soft copy and the even copy round the stroke, then the mix
  // on: the kept pass this stroke is drawn on while the finger is down. The picture under it stays the same, so only the
  // part the finger reached since the last move is evened (else one wide stroke is worked out whole at every move)
  function even(ctx, o, from, to, box, on) {
    const gl = ctx.gl,
      had = small,
      [soft, flat] = smallBuffers(ctx),
      goes = on && evened && had === small && evened.o === o && evened.on === on,
      b = boxOf(goes ? { ...o, p: o.p.slice(Math.max(0, evened.n - 2)) } : o);
    evened = on ? { o, on, n: o.p.length } : null;
    let u = begin(ctx, 'soft', from, soft, pixels(b, soft.w, soft.h, R.reach + 2));
    gl.uniform2f(u.u_frame, soft.w, soft.h);
    gl.uniform4f(u.u_win, 0, 0, 1, 1);
    draw(gl);
    u = begin(ctx, 'even', soft, flat, pixels(b, flat.w, flat.h, 2));
    gl.uniform2f(u.u_like, ...R.like.map(v => 1 / (2 * v * v)));
    draw(gl);
    u = begin(ctx, 'smooth', from, to, box);
    bind(gl, 2, flat, u.u_even);
    return u;
  }

  // a painted stroke on 'from', through 'to'; the finished box is copied back, so 'from' is the picture again and the
  // rest of it was never touched
  function one(ctx, o, from, to, on) {
    const gl = ctx.gl,
      box = pixels(boxOf(o), from.w, from.h, 1);
    if (!box) return;
    const m = paintBrush(ctx, o, from.w, from.h, box),
      u =
        o.t === 'blemish'
          ? fill(ctx, o, from, to, box)
          : o.t === 'smooth'
            ? even(ctx, o, from, to, box, on)
            : begin(ctx, 'stamp', from, to, box);
    bind(gl, 1, m, u.u_mask);
    gl.uniform1f(u.u_a, o.a);
    if (o.t !== 'smooth') gl.uniform2f(u.u_off, o.dx, -o.dy);
    draw(gl);
    back(gl, to, from, box);
  }

  // a box of one buffer onto the same place in another
  function back(gl, src, dst, [x, y, w, h]) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, src.fb);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dst.fb);
    gl.scissor(x, y, w, h);
    gl.blitFramebuffer(x, y, x + w, y + h, x, y, x + w, y + h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }

  function bend(ctx, F, from, to) {
    const gl = ctx.gl,
      box = F && F.box && pixels(F.box, from.w, from.h, 2);
    if (!box) return;
    const u = begin(ctx, 'reshape', from, to, box);
    gl.activeTexture(gl.TEXTURE1);
    const tex = gridTexture(ctx, F);
    bind(gl, 1, tex, u.u_grid);
    draw(gl);
    back(gl, to, from, box);
  }

  // ── 4. running a pass ───────────────────────────────────────────

  const bends = o => o.t === 'reshape';

  // the strokes on 'from'; returns [the picture, the spare] like every step. The painted ones run first, in his order,
  // and the reshape bends what they made: a stroke painted after a reshape was put where the finger was under the bend
  // (brush.js), so both read true. key: the picture under the waiting pass, when it is the one on the screen; its
  // finished strokes are then kept, and only the one under the finger is worked out at every move
  function run(ctx, ops, from, to, key) {
    if (!key && !ops.length) return [from, to];
    if (!progs) compile(ctx);
    const gl = ctx.gl,
      paint = ops.filter(o => !bends(o)),
      hand = key && HXA.Brush.hand(),
      still = hand && paint[paint.length - 1] === hand ? paint.length - 1 : paint.length;
    gl.enable(gl.SCISSOR_TEST);
    try {
      let at = key ? take(ctx, paint, still, from, key) : 0;
      for (; at < paint.length; at++) {
        if (key && at === still) keep(ctx, paint.slice(0, still), from, key);
        one(ctx, paint[at], from, to, paint[at] === hand && pass);
      }
      if (key && still === paint.length) keep(ctx, paint, from, key);
      bend(ctx, HXA.Reshape.field(ops.filter(bends)), from, to);
    } finally {
      gl.disable(gl.SCISSOR_TEST);
    }
    return [from, to];
  }

  // the kept pass onto 'from', when it is the beginning of these strokes on the same picture; how many it holds
  function take(ctx, paint, still, from, key) {
    const fits = pass && pass.key === key && pass.t.w === from.w && pass.t.h === from.h && pass.ops.length <= still;
    if (!fits || !pass.ops.every((o, i) => o === paint[i])) return 0;
    if (pass.ops.length) back(ctx.gl, pass.t, from, [0, 0, from.w, from.h]);
    return pass.ops.length;
  }

  function keep(ctx, ops, from, key) {
    if (pass && pass.key === key && pass.t.w === from.w && pass.ops.length === ops.length && pass.ops.every((o, i) => o === ops[i])) return;
    const had = pass && [pass.t];
    pass = null;
    const [t] = sized(ctx, had, 1, from.w, from.h, []);
    back(ctx.gl, from, t, [0, 0, from.w, from.h]);
    pass = { t, key, ops: ops.slice() };
  }

  // the buffers of a save are as big as the photo: let go once it is made
  function lighten(ctx) {
    if (mask) HXA.GL.free(ctx, mask[0]);
    mask = null;
  }

  // retouch closed: what it kept for the next stroke leaves the chip
  function rest(ctx) {
    lighten(ctx);
    [small, rims, view].forEach(l => l && l.forEach(t => HXA.GL.free(ctx, t)));
    if (pass) HXA.GL.free(ctx, pass.t);
    small = rims = view = pass = evened = null;
  }

  // the graphics chip was rebuilt: everything made on the old one is gone
  function reset() {
    progs = mask = small = rims = view = segs = grid = pass = evened = null;
  }

  // ── 5. where a blemish is filled from ───────────────────────────

  const VIEW = 128, // points read each way round a blemish
    DOT = 8; // its radius in those points

  // the picture round (x, y), small enough that the blemish's radius is DOT points: rows from the top, three numbers a
  // point, 0..1. Read from the waiting pass as it stands (what the finger was put on)
  function around(ctx, x, y, r) {
    const gl = ctx.gl,
      b = P.state.plates[0],
      s = Math.min(b.W, b.H),
      w = (r * s * VIEW) / DOT / b.W,
      h = (r * s * VIEW) / DOT / b.H,
      had = view;
    if (!pass) return null;
    view = null;
    view = sized(ctx, had, 1, VIEW, VIEW, []);
    gl.enable(gl.SCISSOR_TEST);
    const u = begin(ctx, 'soft', pass.t, view[0], [0, 0, VIEW, VIEW]);
    gl.uniform2f(u.u_frame, VIEW, VIEW);
    gl.uniform4f(u.u_win, x - w / 2, 1 - y - h / 2, w, h);
    draw(gl);
    gl.disable(gl.SCISSOR_TEST);
    const px = new Uint8Array(VIEW * VIEW * 4),
      out = new Float32Array(VIEW * VIEW * 3);
    gl.readPixels(0, 0, VIEW, VIEW, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (let j = 0; j < VIEW; j++)
      for (let i = 0; i < VIEW * 3; i++) out[j * VIEW * 3 + i] = px[(VIEW - 1 - j) * VIEW * 4 + ((i / 3) | 0) * 4 + (i % 3)] / 255;
    return { px: out, w, h };
  }

  HXA.Retouch = { run, around, lighten, rest, reset, VIEW, DOT };
})();
