/* HXA · guide
 * Contents:
 *   1. the guide: what each part is, how it works and the idea behind it, in plain words
 *   2. the notes spot: his feedback, kept on this phone, copied out in one tap
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const KEY = 'hxa.notes';

  // ── 1. the guide ────────────────────────────────────────────────

  const TEXT = `
<h1 class="lit">HoloXentiA</h1>
<p class="off">HXA ${'{v}'} · a hologram bench for your photos. Designed and directed by Nate. Built by Claude.</p>
<p class="off">one draw of your stack: {ms} ms · room for {fps} frames a second</p>

<h2 class="lit">the idea</h2>
<p>The X at the bottom is an emitter. It throws a beam up, and the beam lifts your photo as a plate of light. Every tool lives in the beam, between the X and the photo, so nothing ever covers or dims the picture you are working on.</p>

<h2 class="lit">the X</h2>
<p>Tap it to load your first photo. After that, tap it to open or close the beam. Hold it to open this guide.</p>

<h2 class="lit">plates</h2>
<p>A plate is one picture in the stack. Your first photo is the base plate. Tap + plate to put another picture on top, the way you stack a figure, tendrils and particles.</p>
<p>The plates are listed down the left edge of the beam, top plate first. Tap one to select it. With a plate selected, drag on the photo to move it and pinch to size it.</p>
<p>Hold a plate's name for up, down, hide and remove.</p>

<h2 class="lit">blends</h2>
<p>The blend row is a dial. The blend in use is lit in the middle; swipe to turn it, or tap a name you can see.</p>\n<p>normal covers. darken, multiply and colour burn keep the dark. lighten, screen, colour dodge and add keep the light (screen drops black out: particles and glow on black). overlay, soft light and hard light push contrast. difference and exclusion invert. hue, saturation, colour and luminosity take one part of the plate's colour.</p>
<p>The line under the blends is the plate's opacity.</p>

<h2 class="lit">the shutter</h2>
<p>A shutter decides where a plate lands. Tap shutter on a plate to open it. It shows on the photo as thin dashed lines only: the inner line is full strength, and the dotted outer line is where the feather ends. Drag on the photo to move it.</p>
<p>size, feather, invert. Invert flips it, so the plate lands everywhere except inside the shape. That's how you keep something off the figure. Hold shutter to remove it.</p>

<h2 class="lit">save</h2>
<p>Tap save. Pick original, post (4:5) or story (9:16). The frame shows as a dashed guide on your whole photo, and you can drag it.</p>
<p>camera roll saves the full size. instagram makes 1080 wide. Tap once to make the file, then tap again to open the share sheet, and choose Save Image there or Instagram. The share sheet only opens straight from a tap, so it takes two.</p>

<h2 class="lit">back</h2>
<p>Closes what is open. With everything closed, tap back twice to start over with a new photo.</p>

<h2 class="lit">the light</h2>
<p>The beam and the letters take their colour from your photo. Lit letters are what is in use. Letters switched off are lights that are off: still coloured, just dark.</p>

<h2 class="lit">your notes</h2>
<p>Anything that feels off, or anything you want. It stays on this phone until you copy it to me.</p>
<textarea id="notes" aria-label="Your notes"></textarea>
<div class="row"><button class="word off" id="copyNotes">copy notes</button><button class="word lit" id="closeGuide">close</button></div>
`;

  function open() {
    const g = document.getElementById('guide');
    const ms = HXA.Compositor.measure();
    g.innerHTML = TEXT.replace('{v}', HXA.DB.version)
      .replace('{ms}', ms.toFixed(1))
      .replace('{fps}', ms ? Math.min(120, Math.round(1000 / ms)) : '—');
    g.hidden = false;
    const n = document.getElementById('notes');
    try {
      n.value = localStorage.getItem(KEY) || '';
    } catch {
      /* storage off: notes live until the guide closes */
    }
    n.addEventListener('input', () => {
      try {
        localStorage.setItem(KEY, n.value);
      } catch {
        /* kept in the box */
      }
    });
    document.getElementById('copyNotes').addEventListener('click', copyNotes);
    document.getElementById('closeGuide').addEventListener('click', close);
  }

  function close() {
    document.getElementById('guide').hidden = true;
  }

  // ── 2. the notes spot ───────────────────────────────────────────

  async function copyNotes() {
    const b = document.getElementById('copyNotes'),
      text = document.getElementById('notes').value;
    try {
      await navigator.clipboard.writeText(text);
      b.textContent = 'copied';
    } catch {
      document.getElementById('notes').select();
      b.textContent = 'selected · copy it';
    }
    b.className = 'word lit';
  }

  HXA.Guide = { open, close };
})();
