/* HXA · export
 * Contents:
 *   1. the frame: original / post / story, where it sits on the photo, and the size each destination gets
 *   2. making the file: the full-size stack, cropped, encoded as JPEG
 *   3. handing it over: the iPhone share sheet (camera roll, Instagram), a download when there is none
 * The share sheet only opens straight from a tap, so saving is two taps: make it, then share it.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const DB = HXA.DB,
    P = HXA.Plates;
  let ready = null; // { file, label } once a file is made and waiting for its share tap

  // ── 1. the frame ────────────────────────────────────────────────

  // the crop rectangle in frame units (top-left origin) for the chosen ratio, kept inside the photo
  function cropRect() {
    const st = P.state,
      r = DB.ratios[st.ratio];
    if (!r) return { x: 0, y: 0, w: 1, h: 1 };
    const want = r[0] / r[1],
      have = HXA.Frame.aspect(false); // the picture as framed in adjust (crop, straighten, turn)
    const w = have > want ? want / have : 1,
      h = have > want ? 1 : have / want;
    const x = clamp(st.crop.x - w / 2, 0, 1 - w),
      y = clamp(st.crop.y - h / 2, 0, 1 - h);
    return { x, y, w, h };
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  // the pixel size the chosen destination asks for, before the limits
  function asked() {
    const st = P.state,
      base = HXA.Frame.size(false), // the framed picture in the photo's own pixels
      c = cropRect();
    if (st.dest === 'instagram') {
      const ig = DB.instagram[st.ratio];
      if (ig) return { w: ig[0], h: ig[1] };
      return { w: 1080, h: Math.round((1080 * (c.h * base.h)) / (c.w * base.w)) };
    }
    return { w: Math.max(1, Math.round(c.w * base.w)), h: Math.max(1, Math.round(c.h * base.h)) };
  }

  // the size the file will really have, and why when it is less than asked (α0.5.1: shown before the tap, not after)
  function limited() {
    const C = HXA.Compositor,
      c = cropRect();
    let o = asked(),
      note = '';
    const longest = Math.max(o.w / c.w, o.h / c.h);
    if (longest > C.maxSize()) {
      o = shrinkTo(o, c, C.maxSize());
      note = 'graphics limit';
    }
    const frame = (o.w / c.w) * (o.h / c.h);
    if (frame > DB.limits.saveFramePixels) {
      o = scaleBy(o, Math.sqrt(DB.limits.saveFramePixels / frame));
      note = 'saved at 25 MP';
    }
    return { o, note };
  }

  const outSize = () => limited().o;

  // ── 2. making the file ──────────────────────────────────────────

  async function make(onStep) {
    const c = cropRect(),
      cropAt = JSON.stringify(P.state.crop),
      key = HXA.History.pictureKey();
    let { o, note } = limited(),
      px;
    try {
      px = await render(o, c, onStep);
    } catch {
      o = shrinkTo(o, c, 4096);
      note = 'memory: saved at 4096';
      px = await render(o, c, onStep);
    }
    await step(onStep, 'encoding');
    const blob = await encode(px, o.w, o.h);
    const file = new File([blob], fileName(), { type: 'image/jpeg' });
    ready = { file, size: o, note, ratio: P.state.ratio, cropAt, key };
    return ready;
  }

  // shows a step on screen before the heavy work after it starts (that work blocks the screen from repainting)
  async function step(onStep, text) {
    onStep(text);
    await new Promise(r => setTimeout(r, 40));
  }

  function scaleBy(o, k) {
    return { w: Math.floor(o.w * k), h: Math.floor(o.h * k) };
  }

  function shrinkTo(o, c, longEdge) {
    const k = longEdge / Math.max(o.w / c.w, o.h / c.h);
    return { w: Math.round(o.w * k), h: Math.round(o.h * k) };
  }

  // the stack at the scale the output needs, then the crop read out pixel for pixel
  async function render(o, c, onStep) {
    const C = HXA.Compositor;
    const fw = Math.round(o.w / c.w),
      fh = Math.round(o.h / c.h);
    await step(onStep, 'stacking ' + fw + ' × ' + fh);
    const full = await C.stackFull(fw, fh);
    try {
      await step(onStep, 'reading');
      // snapped to whole pixels of the stack, so every saved pixel is one stack pixel (no blur from in-between rows)
      const x0 = Math.round(c.x * fw) / fw,
        y0 = Math.round(c.y * fh) / fh;
      const crop = [x0, 1 - y0 - o.h / fh, o.w / fw, o.h / fh]; // the graphics chip counts rows from the bottom
      return C.readOut(full, crop, o.w, o.h);
    } finally {
      C.free(full);
    }
  }

  // the phone's own encoder up to its canvas limit; past it, the bundled encoder (slower, any size)
  async function encode(px, w, h) {
    if (w * h <= DB.limits.canvasPixels) {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const g = cv.getContext('2d');
      if (g) {
        g.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0);
        const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', DB.jpegQuality));
        cv.width = cv.height = 0;
        if (blob) return blob;
      }
    }
    const out = window.HXA_JPEG.encode({ data: px, width: w, height: h }, Math.round(DB.jpegQuality * 100));
    return new Blob([out.data], { type: 'image/jpeg' });
  }

  function fileName() {
    const d = new Date(),
      z = n => String(n).padStart(2, '0');
    return (
      'HXA-' +
      d.getFullYear() +
      z(d.getMonth() + 1) +
      z(d.getDate()) +
      '-' +
      z(d.getHours()) +
      z(d.getMinutes()) +
      z(d.getSeconds()) +
      '.jpg'
    );
  }

  // ── 3. handing it over ──────────────────────────────────────────

  // must run straight from a tap
  async function share() {
    if (!ready) return 'nothing';
    const f = ready.file;
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try {
        await navigator.share({ files: [f] });
        ready = null;
        return 'shared';
      } catch (e) {
        return e.name === 'AbortError' ? 'cancelled' : 'refused';
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    ready = null;
    return 'downloaded';
  }

  HXA.Export = {
    cropRect,
    outSize,
    limitNote: () => limited().note,
    make,
    share,
    isReady: () => !!ready,
    clear: () => {
      ready = null;
    }
  };
})();
