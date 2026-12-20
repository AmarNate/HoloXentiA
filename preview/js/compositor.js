/* HXA · compositor
 * Contents:
 *   1. placing a plate on the frame (cover fit, then his move and scale)
 *   2. the stack: every visible layer onto the one under it, bottom first, then the effects on the result
 *   3. the screen: draw the stack onto the plate on screen, only when something changed
 *   4. the full-size stack for saving, one plate's original at a time
 * α0.3: the stack runs adjust (light, colour, detail, the strokes) before the effects, and the frame (crop,
 * straighten, rotate, flip) is the last copy, so every layer, mask and stroke stays in the photo's own units.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates;
  let ctx = null,
    canvas = null,
    pingA = null,
    pingB = null,
    frameProg = null,
    queued = false;

  // the last copy, framed: every shown pixel is read from the stack through the frame's affine; outside the
  // levelled picture it is black (only ever seen while framing, never in a save: the crop holds only picture)
  const FS_FRAME = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;
uniform vec3 u_mx;
uniform vec3 u_my;
uniform vec4 u_view; // α0.5: the zoom's window on the shown picture (x0, y0, w, h); the whole picture is 0, 0, 1, 1
uniform vec4 u_tip;  // α0.5: perspective: kh, kv, and the photo's sides over its long side
void main() {
  vec2 t = u_view.xy + vec2(v_uv.x, 1.0 - v_uv.y) * u_view.zw;
  vec2 s = vec2(dot(u_mx, vec3(t, 1.0)), dot(u_my, vec3(t, 1.0)));
  if (u_tip.x != 0.0 || u_tip.y != 0.0) {
    vec2 q = (s - 0.5) * u_tip.zw;
    float d = 1.0 - u_tip.x * q.x - u_tip.y * q.y;
    if (d <= 0.001) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
    s = q / d / u_tip.zw + 0.5;
  }
  if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  o = vec4(texture(u_src, vec2(s.x, 1.0 - s.y)).rgb, 1.0);
}`;

  function init(cv) {
    canvas = cv;
    ctx = HXA.GL.create(cv);
    return !!ctx;
  }

  function texFor(p) {
    if (!p.tex) p.tex = HXA.GL.texture(ctx, p.work);
    return p.tex;
  }

  function forget(p) {
    if (p.tex) ctx.gl.deleteTexture(p.tex);
    p.tex = null;
  }

  // ── 1. placing a plate ──────────────────────────────────────────

  // the frame is the base photo; any other plate covers it, then moves and scales as he set it
  function place(p, base) {
    const fa = base.W / base.H,
      pa = p.W / p.H;
    let sx = 1,
      sy = 1;
    if (pa > fa) sx = pa / fa;
    else sy = fa / pa;
    sx *= p.scale;
    sy *= p.scale;
    return [sx, sy, 0.5 - sx / 2 + p.move.x, 0.5 - sy / 2 - p.move.y];
  }

  // a mask in the units the shaders want at a render of w x h pixels
  function maskUniforms(s, w, h) {
    const rx = (s.size * Math.min(w, h)) / 2;
    return {
      c: [s.cx, 1 - s.cy, rx, rx * DB.shutter.aspect],
      feather: Math.max(0.5, (s.feather * Math.min(w, h)) / 1080)
    };
  }

  // ── 2. the stack ────────────────────────────────────────────────

  function ensureTargets(w, h) {
    if (pingA && pingA.w === w && pingA.h === h) return;
    HXA.GL.free(ctx, pingA);
    HXA.GL.free(ctx, pingB);
    pingA = pingB = null; // if the chip refuses a new one, nothing points at the freed pair
    const a = HXA.GL.target(ctx, w, h);
    let b;
    try {
      b = HXA.GL.target(ctx, w, h);
    } catch (e) {
      HXA.GL.free(ctx, a);
      throw e;
    }
    pingA = a;
    pingB = b;
  }

  // draws one plate onto 'from' into 'to'; texture is the plate's picture at this render's size
  function drawPlate(p, i, tex, from, to, base, srcFlip) {
    const gl = ctx.gl,
      pr = ctx.plate,
      u = pr.u;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
    gl.viewport(0, 0, to.w, to.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.tex);
    gl.uniform1i(u.u_dst, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(u.u_src, 1);
    gl.uniform1i(u.u_base, i === 0 ? 1 : 0);
    gl.uniform1i(u.u_mode, i === 0 ? 0 : DB.blends.indexOf(p.blend));
    gl.uniform1f(u.u_opacity, i === 0 ? 1 : p.opacity);
    gl.uniform4fv(u.u_place, i === 0 ? [1, 1, 0, 0] : place(p, base));
    gl.uniform2f(u.u_frame, to.w, to.h);
    gl.uniform1f(u.u_time, 0);
    const s = p.mask;
    gl.uniform1i(u.u_shutterOn, s && s.on ? 1 : 0);
    gl.uniform1i(u.u_srcFlip, srcFlip ? 1 : 0);
    if (s && s.on) {
      const su = maskUniforms(s, to.w, to.h);
      gl.uniform4fv(u.u_shutter, su.c);
      gl.uniform1f(u.u_feather, su.feather);
      gl.uniform1i(u.u_invert, s.invert ? 1 : 0);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // every visible layer, bottom first; returns [the target holding the finished stack, the spare one]
  function stack(w, h) {
    ensureTargets(w, h);
    return stackInto(pingB, pingA);
  }

  function stackInto(a, b) {
    const plates = P.state.plates,
      base = plates[0];
    let from = a,
      to = b;
    plates.forEach((p, i) => {
      if (p.hidden && i > 0) return;
      drawPlate(p, i, texFor(p), from, to, base);
      [from, to] = [to, from];
    });
    return [from, to];
  }

  // ── 3. the screen ───────────────────────────────────────────────

  function copyOut(src, toFb, w, h, flip, crop) {
    const gl = ctx.gl,
      c = ctx.copy;
    gl.useProgram(c.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, toFb);
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(c.u.u_src, 0);
    gl.uniform1i(c.u.u_flip, flip ? 1 : 0);
    gl.uniform4fv(c.u.u_crop, crop || [0, 0, 1, 1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // asks for one redraw on the next frame; many changes in one frame cost one draw
  function request() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      draw();
    });
  }

  // the framed copy of src into toFb at w x h; view: the zoom's window (the screen only, never a save)
  function frameOut(src, toFb, w, h, whole, view) {
    const gl = ctx.gl;
    if (!frameProg) frameProg = HXA.GL.program(gl, FS_FRAME);
    const A = HXA.Frame.affine(whole),
      t = HXA.Frame.tips();
    gl.useProgram(frameProg.p);
    gl.uniform4fv(frameProg.u.u_view, view || [0, 0, 1, 1]);
    gl.uniform4f(frameProg.u.u_tip, t.kh, t.kv, t.nx, t.ny);
    gl.bindFramebuffer(gl.FRAMEBUFFER, toFb);
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(frameProg.u.u_src, 0);
    gl.uniform3fv(frameProg.u.u_mx, A.mx);
    gl.uniform3fv(frameProg.u.u_my, A.my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // the stack's size for a shown picture of w x h: the photo at the scale that puts one stack pixel on one screen
  // pixel, never past the working copy's own detail (2048 on its long edge)
  function stackSize(w, h, whole) {
    const F = HXA.Frame,
      z = zoomStep();
    w *= z;
    h *= z;
    if (F.isIdentity() && !whole && z === 1) return [w, h];
    const base = P.state.plates[0],
      k = Math.min(w / F.size(whole).w, DB.limits.workLongEdge / Math.max(base.W, base.H));
    return [Math.max(1, Math.round(base.W * k)), Math.max(1, Math.round(base.H * k))];
  }

  // the layers, then every step on the list (α0.5: the list lives in history.js): [the finished picture, the spare]
  function picture(from, to) {
    return HXA.History.run(ctx, HXA.History.now(), from, to);
  }

  // one buffer copied into another of the same size (the history keeps its baked picture this way)
  function copyInto(src, dst) {
    copyOut(src, dst.fb, dst.w, dst.h, false);
  }

  function draw() {
    if (!P.state.plates.length) return;
    const t0 = performance.now();
    const w = canvas.width,
      h = canvas.height,
      whole = HXA.Frame.framing();
    const [sw, sh] = stackSize(w, h, whole);
    const [layers, spare] = stack(sw, sh);
    const [out] = HXA.History.screen(ctx, layers, spare); // the done lines from the bake, the live steps on top
    const view = HXA.Frame.zoomWindow();
    if (sw === w && sh === h && HXA.Frame.isIdentity() && !whole && view[2] === 1) copyOut(out, null, w, h, false);
    else frameOut(out, null, w, h, whole, view);
    HXA.Compositor.lastMs = performance.now() - t0;
  }

  // the zoom the picture is worked out at: the next step up from the view's zoom, so a pinch re-works it only when it
  // passes a step (and the bake is kept between steps)
  function zoomStep() {
    const z = HXA.Frame.zoomNow();
    return DB.adjust.zoom.steps.find(k => k >= z - 1e-6) || DB.adjust.zoom.max;
  }

  // a true draw time: each draw waits for the graphics chip to finish (one pixel read back), median of ten
  function measure() {
    if (!P.state.plates.length) return 0;
    const gl = ctx.gl,
      px = new Uint8Array(4),
      t = [];
    for (let i = 0; i < 10; i++) {
      const t0 = performance.now();
      draw();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      t.push(performance.now() - t0);
    }
    t.sort((a, b) => a - b);
    return t[5];
  }

  // the picks: your layers with one effect each, small, as pictures the effects strip can show;
  // made when the effects open, never while a slider moves
  function previews(effects, w, h) {
    if (!P.state.plates.length) return [];
    const gl = ctx.gl,
      a = HXA.GL.target(ctx, w, h),
      b = HXA.GL.target(ctx, w, h),
      out = [];
    try {
      for (const e of effects) {
        const [layers, spare] = stackInto(a, b);
        // your picture as the list has it, with this effect on top (α0.5)
        const [res] = HXA.History.run(ctx, HXA.History.doneSteps().concat([{ kind: 'effect', e }]), layers, spare);
        const px = new Uint8ClampedArray(w * h * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, res.fb);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        flipRows(px, w, h);
        out.push(new ImageData(px, w, h));
      }
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      HXA.GL.free(ctx, a);
      HXA.GL.free(ctx, b);
    }
    request();
    return out;
  }

  // the looks: your layers with each recipe (adjust, then its effects), small; recipes are { adj, effects }
  function lookPreviews(recipes, w, h) {
    if (!P.state.plates.length) return [];
    const gl = ctx.gl,
      a = HXA.GL.target(ctx, w, h),
      b = HXA.GL.target(ctx, w, h),
      out = [];
    try {
      for (const r of recipes) {
        const [layers, spare] = stackInto(a, b);
        const steps = r ? HXA.History.ofRecipe(r, true) : []; // null: no look (the 'none' at the front)
        const [res] = HXA.History.run(ctx, HXA.History.doneSteps().concat(steps), layers, spare);
        const px = new Uint8ClampedArray(w * h * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, res.fb);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        flipRows(px, w, h);
        out.push(new ImageData(px, w, h));
      }
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      HXA.GL.free(ctx, a);
      HXA.GL.free(ctx, b);
    }
    request();
    return out;
  }

  // ── 4. the full-size stack for saving ───────────────────────────

  // decodes a plate's original at the size it is needed; the screen copy is never used for a save
  async function fullTexture(p, w) {
    const across = place(p, P.state.plates[0])[0]; // how many frame-widths this plate spans
    const tw = Math.max(1, Math.min(p.W, ctx.maxSize, Math.ceil(w * across)));
    let bmp = await P.decode(p.file);
    if (bmp.width > tw) bmp = await shrink(bmp, tw);
    // a canvas uploads upright; an ImageBitmap may arrive upside down (the browser is asked once, see gl.js)
    const flip = typeof ImageBitmap !== 'undefined' && bmp instanceof ImageBitmap && !(await HXA.GL.bitmapFlips(ctx));
    const t = HXA.GL.texture(ctx, bmp);
    if (bmp.close) bmp.close();
    return { t, flip };
  }

  // a decoded original down to tw wide; the phone's own resizer when it has one, else a canvas
  async function shrink(bmp, tw) {
    const th = Math.round((bmp.height * tw) / bmp.width);
    try {
      const r = await createImageBitmap(bmp, { resizeWidth: tw, resizeHeight: th, resizeQuality: 'high' });
      if (r.width === tw) {
        bmp.close();
        return r;
      }
      r.close();
    } catch {
      /* this phone has no resizer: the canvas does it */
    }
    const c = document.createElement('canvas');
    c.width = tw;
    c.height = th;
    const g = c.getContext('2d');
    if (!g) throw new Error('graphics memory');
    g.imageSmoothingQuality = 'high';
    g.drawImage(bmp, 0, 0, tw, th);
    bmp.close();
    return c;
  }

  // the framed picture at fw x fh: the stack drawn at the scale that gives the frame those pixels, each plate's
  // original loaded, used and freed in turn; on any failure every buffer it made is freed, so a retry starts clean
  async function stackFull(fw, fh) {
    const plates = P.state.plates,
      base = plates[0],
      F = HXA.Frame,
      ident = F.isIdentity();
    let w = fw,
      h = fh;
    if (!ident) {
      // never past the photo's own pixels (there is no more detail there; the frame copy scales up if it must)
      const k = Math.min(fw / F.size(false).w, 1, ctx.maxSize / Math.max(base.W, base.H));
      w = Math.max(1, Math.round(base.W * k));
      h = Math.max(1, Math.round(base.H * k));
    }
    let from = HXA.GL.target(ctx, w, h),
      to = null;
    try {
      to = HXA.GL.target(ctx, w, h);
      for (let i = 0; i < plates.length; i++) {
        const p = plates[i];
        if (p.hidden && i > 0) continue;
        const { t: tex, flip } = await fullTexture(p, w);
        drawPlate(p, i, tex, from, to, base, flip);
        ctx.gl.deleteTexture(tex);
        HXA.GL.healthy(ctx, null, null);
        [from, to] = [to, from];
      }
    } catch (e) {
      HXA.GL.free(ctx, from);
      HXA.GL.free(ctx, to);
      throw e;
    }
    // adjust and the effects run on the full-size stack too; the buffer they finish in is kept, the other freed
    let spare;
    try {
      [from, spare] = picture(from, to);
      HXA.GL.healthy(ctx, null, null);
    } catch (e) {
      HXA.GL.free(ctx, from);
      HXA.GL.free(ctx, to);
      throw e;
    }
    if (ident) {
      HXA.GL.free(ctx, spare);
      return from;
    }
    // the frame, last: the crop, levelled, turned and mirrored, at the size the save asked for
    HXA.GL.free(ctx, spare);
    let framed = null;
    try {
      framed = HXA.GL.target(ctx, fw, fh);
      frameOut(from, framed.fb, fw, fh, false);
      HXA.GL.healthy(ctx, null, null);
    } catch (e) {
      HXA.GL.free(ctx, framed);
      throw e;
    } finally {
      HXA.GL.free(ctx, from);
    }
    return framed;
  }

  // reads w x h pixels of the stack, cropped to the frame he chose, top row first;
  // when the crop is pixel for pixel the whole stack, it reads the stack itself and saves one full-size buffer
  function readOut(src, crop, w, h) {
    const gl = ctx.gl,
      whole = w === src.w && h === src.h && crop[0] === 0 && crop[1] === 0 && crop[2] === 1 && crop[3] === 1;
    let t = src;
    if (!whole) {
      t = HXA.GL.target(ctx, w, h);
      copyOut(src, t.fb, w, h, false, crop);
    }
    const px = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!whole) HXA.GL.free(ctx, t);
    HXA.GL.healthy(ctx, null, null);
    flipRows(px, w, h);
    return px;
  }

  // after iOS drops the graphics chip (memory pressure, a trip to the share sheet), build it again from the
  // screen copies that are still in memory, so no plate is lost
  function restore() {
    ctx = HXA.GL.create(canvas);
    HXA.FX.reset();
    HXA.Adjust.reset();
    HXA.History.reset();
    frameProg = null;
    P.state.plates.forEach(p => (p.tex = null));
    pingA = pingB = null;
    request();
  }

  function flipRows(px, w, h) {
    const row = w * 4,
      tmp = new Uint8Array(row);
    for (let y = 0; y < h >> 1; y++) {
      const a = y * row,
        b = (h - 1 - y) * row;
      tmp.set(px.subarray(a, a + row));
      px.copyWithin(a, b, b + row);
      px.set(tmp, b);
    }
  }

  HXA.Compositor = {
    init,
    request,
    draw,
    measure,
    forget,
    stackFull,
    readOut,
    restore,
    maskUniforms,
    previews,
    lookPreviews,
    copyInto,
    placeOf: i => (i === 0 ? [1, 1, 0, 0] : place(P.state.plates[i], P.state.plates[0])),
    free: t => HXA.GL.free(ctx, t),
    maxSize: () => ctx.maxSize,
    lastMs: 0
  };
})();
