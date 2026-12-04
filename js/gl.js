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
uniform int u_mode;           // 0 normal, 1 screen, 2 lighten
uniform float u_opacity;
uniform vec4 u_place;         // where the plate sits on the frame: scale xy, offset xy (frame units)
uniform vec2 u_frame;         // frame size in pixels at this render
uniform int u_shutterOn;
uniform vec4 u_shutter;       // centre xy (frame units), radius x/y (pixels at this render)
uniform float u_feather;      // pixels at this render
uniform int u_invert;
uniform float u_time;         // reserved for video (Phase 2)
uniform int u_base;           // the base plate has nothing under it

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
  vec4 src = inside ? texture(u_src, suv) : vec4(0.0);
  vec3 b = src.rgb;
  if (u_mode == 1) b = 1.0 - (1.0 - dst.rgb) * (1.0 - src.rgb);
  else if (u_mode == 2) b = max(dst.rgb, src.rgb);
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

  function program(gl, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VS));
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
  function texture(ctx, source) {
    const gl = ctx.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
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

  // an empty picture the stack is drawn into
  function target(ctx, w, h) {
    const gl = ctx.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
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

  HXA.GL = { create, texture, target, free, healthy };
})();
