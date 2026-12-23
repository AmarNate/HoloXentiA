/* HXA · gl
 * Contents:
 *   1. the shaders: how one plate lands on the plates under it (blend, opacity, shutter)
 *   2. setup: the WebGL2 context, compiling, the full-screen triangle
 *   3. textures and frame buffers: where photos live on the graphics chip
 * Every effect is texture-agnostic and carries a reserved u_time, so video frames can feed it later (Phase 2).
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';

  // ── 1. the shaders ──────────────────────────────────────────────

  const VS = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

  // one plate onto the stack: blend in display space (as his phone apps do), then the shutter decides where it lands
  const FS_PLATE = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_dst;      // the plates under this one, already stacked
uniform sampler2D u_src;      // this plate's picture
uniform int u_mode;           // the blend, numbered as HXA.DB.blends
uniform float u_opacity;
uniform vec4 u_place;         // where the plate sits on the frame: scale xy, offset xy (frame units)
uniform vec2 u_frame;         // frame size in pixels at this render
uniform int u_shutterOn;
uniform int u_srcFlip;        // 1 when the picture arrived upside down (an ImageBitmap: the browser skips the flip)
uniform vec4 u_shutter;       // centre xy (frame units), radius x/y (pixels at this render)
uniform float u_feather;      // pixels at this render
uniform int u_invert;
uniform float u_time;         // reserved for video (Phase 2)
uniform int u_base;           // the base plate has nothing under it

// the blends (W3C compositing formulas, in display space as his phone apps do)
float burn(float d, float s) { return d >= 1.0 ? 1.0 : s <= 0.0 ? 0.0 : 1.0 - min(1.0, (1.0 - d) / s); }
float dodge(float d, float s) { return d <= 0.0 ? 0.0 : s >= 1.0 ? 1.0 : min(1.0, d / (1.0 - s)); }
float hard(float d, float s) { return s <= 0.5 ? d * 2.0 * s : 1.0 - (1.0 - d) * (1.0 - (2.0 * s - 1.0)); }
float soft(float d, float s) {
  float D = d <= 0.25 ? ((16.0 * d - 12.0) * d + 4.0) * d : sqrt(d);
  return s <= 0.5 ? d - (1.0 - 2.0 * s) * d * (1.0 - d) : d + (2.0 * s - 1.0) * (D - d);
}
float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
vec3 clipColour(vec3 c) {
  float l = lum(c), n = min(c.r, min(c.g, c.b)), x = max(c.r, max(c.g, c.b));
  if (n < 0.0) c = l + (c - l) * l / (l - n);
  if (x > 1.0) c = l + (c - l) * (1.0 - l) / (x - l);
  return c;
}
vec3 setLum(vec3 c, float l) { return clipColour(c + (l - lum(c))); }
float sat(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }
vec3 setSat(vec3 c, float s) {
  float x = max(c.r, max(c.g, c.b)), n = min(c.r, min(c.g, c.b));
  return x > n ? (c - n) * s / (x - n) : vec3(0.0);
}

vec3 blend(int m, vec3 d, vec3 s) {
  if (m == 1) return min(d, s);                                                   // darken
  if (m == 2) return d * s;                                                       // multiply
  if (m == 3) return vec3(burn(d.r, s.r), burn(d.g, s.g), burn(d.b, s.b));        // colour burn
  if (m == 4) return max(d, s);                                                   // lighten
  if (m == 5) return 1.0 - (1.0 - d) * (1.0 - s);                                 // screen
  if (m == 6) return vec3(dodge(d.r, s.r), dodge(d.g, s.g), dodge(d.b, s.b));     // colour dodge
  if (m == 7) return min(vec3(1.0), d + s);                                       // add
  if (m == 8) return vec3(hard(s.r, d.r), hard(s.g, d.g), hard(s.b, d.b));        // overlay
  if (m == 9) return vec3(soft(d.r, s.r), soft(d.g, s.g), soft(d.b, s.b));        // soft light
  if (m == 10) return vec3(hard(d.r, s.r), hard(d.g, s.g), hard(d.b, s.b));       // hard light
  if (m == 11) return abs(d - s);                                                 // difference
  if (m == 12) return d + s - 2.0 * d * s;                                        // exclusion
  if (m == 13) return setLum(setSat(s, sat(d)), lum(d));                          // hue
  if (m == 14) return setLum(setSat(d, sat(s)), lum(d));                          // saturation
  if (m == 15) return setLum(s, lum(d));                                          // colour
  if (m == 16) return setLum(d, lum(s));                                          // luminosity
  return s;                                                                       // normal
}

float shutterMask(vec2 uv) {
  vec2 p = (uv - u_shutter.xy) * u_frame;
  float r = min(u_shutter.z, u_shutter.w);
  float d = (length(p / u_shutter.zw) - 1.0) * r;   // signed distance in pixels, near enough for an ellipse
  float m = 1.0 - smoothstep(-u_feather, u_feather, d);
  return u_invert == 1 ? 1.0 - m : m;
}

void main() {
  vec4 dst = u_base == 1 ? vec4(0.0, 0.0, 0.0, 1.0) : texture(u_dst, v_uv);
  vec2 suv = (v_uv - u_place.zw) / u_place.xy;
  bool inside = all(greaterThanEqual(suv, vec2(0.0))) && all(lessThanEqual(suv, vec2(1.0)));
  vec4 src = inside ? texture(u_src, vec2(suv.x, u_srcFlip == 1 ? 1.0 - suv.y : suv.y)) : vec4(0.0);
  vec3 b = blend(u_mode, dst.rgb, src.rgb);
  float a = u_opacity * src.a * (u_shutterOn == 1 ? shutterMask(v_uv) : 1.0) + u_time * 0.0;
  o = vec4(mix(dst.rgb, b, a), 1.0);
}`;

  // the finished stack onto the screen (or into the save buffer)
  const FS_COPY = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;
uniform int u_flip;
uniform vec4 u_crop;  // x, y, w, h of the frame to show (frame units)
void main() {
  vec2 uv = u_crop.xy + v_uv * u_crop.zw;
  if (u_flip == 1) uv.y = 1.0 - uv.y;
  o = vec4(texture(u_src, uv).rgb, 1.0);
}`;

  // ── 2. setup ────────────────────────────────────────────────────

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  // vs: its own corners, for what is not drawn over the whole picture (a brush stroke, α0.6)
  function program(gl, fs, vs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs || VS));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'a_pos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  // sets up the graphics chip on a canvas; returns null when the phone refuses WebGL2
  function create(canvas) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
    if (!gl) return null;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return {
      gl,
      plate: program(gl, FS_PLATE),
      copy: program(gl, FS_COPY),
      maxSize: gl.getParameter(gl.MAX_TEXTURE_SIZE)
    };
  }

  // ── 3. textures and frame buffers ───────────────────────────────

  // a picture (ImageBitmap or canvas) onto the graphics chip
  function texture(ctx, source, kind) {
    const gl = ctx.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const k = kind || gl.RGBA; // ALPHA keeps one byte a point (the strokes)
    gl.texImage2D(gl.TEXTURE_2D, 0, k, k, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    setFilter(gl);
    healthy(ctx, t, null);
    return t;
  }

  function setFilter(gl) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  // an empty picture the stack is drawn into; kind (α0.6): 'mask' keeps one number a point (a brush stroke), 'fine' has
  // 1024 levels a colour instead of 256 (a small difference that is added back)
  function target(ctx, w, h, kind) {
    const gl = ctx.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (kind === 'mask') gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, null);
    else if (kind === 'fine') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, w, h, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    setFilter(gl);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) throw new Error('frame buffer refused at ' + w + 'x' + h);
    healthy(ctx, tex, fb);
    return { tex, fb, w, h };
  }

  function free(ctx, t) {
    if (!t) return;
    ctx.gl.deleteTexture(t.tex);
    ctx.gl.deleteFramebuffer(t.fb);
  }

  // the graphics chip does not throw when it runs out of memory; it sets a flag or drops the context, so ask it
  function healthy(ctx, tex, fb) {
    const gl = ctx.gl;
    if (gl.getError() !== gl.OUT_OF_MEMORY && !gl.isContextLost()) return;
    if (tex) gl.deleteTexture(tex);
    if (fb) gl.deleteFramebuffer(fb);
    throw new Error('graphics memory');
  }

  // whether this browser flips an ImageBitmap on upload (the spec says it must not; asked once, not assumed):
  // a 1x2 picture, red on top, uploaded with the flip on, read back from the chip's bottom row
  let flipsBitmaps = null;
  async function bitmapFlips(ctx) {
    if (flipsBitmaps !== null) return flipsBitmaps;
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 2;
    const g = c.getContext('2d');
    g.fillStyle = '#f00';
    g.fillRect(0, 0, 1, 1);
    g.fillStyle = '#00f';
    g.fillRect(0, 1, 1, 1);
    const bmp = await createImageBitmap(c),
      gl = ctx.gl,
      t = texture(ctx, bmp),
      fb = gl.createFramebuffer(),
      px = new Uint8Array(4);
    bmp.close();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(t);
    flipsBitmaps = px[2] > px[0]; // flipped: the bottom row is the blue one
    return flipsBitmaps;
  }

  HXA.GL = { create, texture, target, free, healthy, program, bitmapFlips };
})();
