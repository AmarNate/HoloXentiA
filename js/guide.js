/* HXA · guide (the manual)
 * Contents:
 *   1. the pages: what each part is, how to use it, and why it is there, in plain words
 *   2. the manual: the list of pages, one page at a time, next and back
 *   3. the notes spot: feedback, kept on this device, sent or copied out in one tap
 *   4. (α0.5.1) what changed: this version and the ones before it, newest first
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const KEY = 'hxa.notes';
  let at = -1,
    from = null; // where the keyboard was before the guide opened

  // ── 1. the pages ────────────────────────────────────────────────
  // [title, what it is, how to use it, why it is there]

  const PAGES = [
    [
      'the bench',
      'HXA is a hologram bench. Your photo takes the screen, on pitch black. The X at the bottom is an emitter: it casts the deck, a wide sheet of light, up over the bottom of the photo.',
      'Tap the X, or a section word, to cast the deck up: adjust, layers, effects, looks. Swipe the deck down on its bare glass (or tap the X) and it goes back into the X, so the whole picture is there; anything you are trying stays on, and the deck comes back to it. Swipe up from the X row to bring it back. back closes what is open, save makes the file, guide opens this manual.',
      'When the deck is down nothing is over your picture at all. While it is up, smoked glass sits behind its letters, smokier over a bright photo, so they can always be read; the picture itself is untouched. The field is pitch black so the finished picture is always judged against black. The letters are lights: lit when in use, switched off when not, in your photo\u2019s colour.'
    ],
    [
      'how the deck reads',
      'Every section reads the same way, top to bottom.',
      'The top row is a dial: the option in use is lit in the middle. Swipe it, or tap a name you can see. Under it is the slider for that option, then its value, then a short hint saying what it does. Then your list (layers or effects), and under that what you can do with the one selected.',
      'One pattern everywhere, so you learn it once.'
    ],
    [
      'zoom',
      'Your photo closer, up to 800 %, to work on a small part of it.',
      'Two fingers apart on the photo zoom in, two fingers together zoom out; the spot under them stays under them. The word zoom takes guide\u2019s place at the top while you are in. Tap it, or tap the photo twice, and the whole picture is back. On an upper layer two fingers size the layer instead. Zoomed in, the brush is finer on the photo.',
      'It is only a view: the save is always the whole picture. Frame and save show the photo whole, because there you place the whole of it.'
    ],
    [
      'where your photo is kept',
      'On this device, in this browser, and nowhere else. HXA has no server: nothing you open is ever sent away.',
      'Close HXA, reload it or let the phone put it away: your photo, its layers and every step come back as you left them, also what you were trying. back twice (start over?) throws the bench away. Each tab has a bench of its own. If the device has no room left, HXA says so: save the photo before you close it.',
      'Your work is where you are. The kept bench is a net, not a gallery: save what is finished to your photos.'
    ],
    [
      'layers',
      'A layer is a picture stacked on your photo: particles, tendrils, a texture, a second shot. Your first photo is the bottom layer, the frame everything sits on.',
      'Tap + layer and pick one or more pictures (you can also pick the photo and its layers together at the start). Your layers are listed in a row, the photo first, each next one stacked on top; tap one to select it. With a layer selected, drag on the photo to move it and pinch to size it. hide and remove sit under the list (remove asks once more). Hold a layer for up, down and rename.',
      'Your phone apps make you flatten and re-import. Here the stack stays live, and every layer keeps its own blend, opacity and mask.'
    ],
    [
      'blend',
      'How a layer mixes into what is under it. New layers start on screen.',
      'Turn the dial under the photo. The slider is opacity. The hint names what the blend does. normal covers. darken, multiply and colour burn keep the dark. lighten, screen, colour dodge and add keep the light; screen makes black disappear, so particles and glow on black drop straight in. overlay, soft light and hard light push contrast. difference and exclusion invert. hue, saturation, colour and luminosity take one part of the layer’s colour.',
      'All seventeen, because the right one depends on the picture.'
    ],
    [
      'mask',
      'An oval on the photo. The layer or effect it sits on shows only inside it, fading out across the feather.',
      'Tap mask on a layer, or on an effect while you are trying it. The line under the slider says what it is doing (glow shows only inside the oval). The oval shows as thin dashed lines; drag on the photo to move it. size and feather are on the dial. invert flips it, so it shows everywhere except inside the oval: that is how you keep an effect off a face. on and off switch it without losing the oval; hold to compare shows the picture without it. apply keeps the mask as it is now and takes you back; cancel puts it back as it was. The word mask then says mask · on, mask · inv or mask · off. remove mask asks once more.',
      'So an effect can live where you want it and nowhere else.'
    ],
    [
      'effects',
      'What the light does to the whole stack: rgb split, glow, zoom blur, motion blur, fade, vibrance, sharpen, halation, grain, light leak, bokeh, vignette, mono, light rays and glitch.',
      'Tap effects: every effect is a small picture of your photo with it, in a strip across the top of the deck. Tap one to try it and set its options on the dial and slider; mask puts a mask on it while you try. apply keeps it as a line in your history; cancel, back or another section throws it away. The ones you kept are lit, numbered with their line. Tap a kept one to try it again with the settings it had. As many as you like.',
      'Effects run on the finished layers, so a glow lights the particles and the figure together, the way real light would.'
    ],
    [
      'history',
      'Everything you apply is a line in your history, in the order you did it: an effect with its settings and mask, a group of adjust, a pass of retouch, a look, the frame.',
      'undo (top, left of guide) takes back the last line; redo (right of guide) brings it back. While retouch is open they take your strokes back and forth first, one at a time. Each says how many it can go. Apply something new after an undo and the lines waiting for redo are gone. What you are trying stays on top while you undo.',
      'Your order is the order: what you did later happens later. The lines you applied are worked out once and kept, so the tenth effect costs what the first did.'
    ],
    [
      'glow',
      'Makes the colour you pick shine.',
      'hue picks the colour (the value names it). range widens it to nearby colours; full range makes every bright part shine. strength is how bright, radius how far it spreads.',
      'Glow on everything flattens a picture. Glow on one colour keeps the rest dark, so the light has an edge.'
    ],
    [
      'rgb split',
      'Red slides one way, cyan (green and blue together) the other: your split from the 3 Dec 2022 portrait.',
      'distance is how far, angle which way.',
      'The colour fringe of a lens pushed too far, set exactly.'
    ],
    [
      'zoom blur',
      'Streaks rush out from a centre.',
      'Drag the ring on the photo to move the centre. amount is how long the streaks are; clear keeps the area around the centre sharp.',
      'Put the centre on the face and the world rushes at it.'
    ],
    [
      'motion blur',
      'A blur along one direction, with echoes trailing behind.',
      'length is how far it runs, angle which way. echoes are the copies trailing behind; decay is how fast they fade.',
      'Speed with a trail, the way your phone apps never quite give it.'
    ],
    [
      'fade',
      'Lifts the dark into a grey, like old film.',
      'amount is how strong. tone is how light the grey is, warmth makes it warm or cool, desat takes some colour out. It starts at your reference: a warm grey at 22 %, 12 % less colour.',
      'A custom grey, not the app’s idea of one.'
    ],
    [
      'vibrance',
      'Lifts dull colours, leaves vivid ones alone.',
      'amount, more or less. Below zero it calms colours down.',
      'Colour without burning the skin or the neon.'
    ],
    [
      'sharpen',
      'Sharper edges, without halos.',
      'amount is how crisp; radius picks fine detail or bigger edges.',
      'Every edge is held inside its own darkest and lightest neighbours, so it can never overshoot into a bright rim. That rim is the halo other apps leave.'
    ],
    [
      'halation',
      'The red glow film gets round bright edges: light that went through the film, bounced off its back and came back warm.',
      'amount is how strong; size is how far it spreads; threshold is how bright an edge has to be before it glows.',
      'It is the light behaving like film, not a filter laid over it.'
    ],
    [
      'grain',
      'Film grain over the whole picture.',
      'amount is how much; size goes from fine to coarse; colour turns grey grain into coloured grain. It sits mostly in the middle tones, where film shows it.',
      'Grain gives a clean phone picture some texture to hold the eye.'
    ],
    [
      'light leak',
      'Light spilling in from an edge, as if the camera back opened a crack.',
      'colour is the colour of the burn; edge picks where round the frame it comes in; spread is how far it reaches; strength is how bright it burns. It is drawn by the app, so it fits any photo.',
      'A warm accident you can place.'
    ],
    [
      'bokeh',
      'A lens blur: the picture goes out of focus and bright points bloom into round discs.',
      'It opens with its mask on and inverted, so whatever sits inside the oval stays sharp: put the oval on your subject (mask in the row under the slider). blur is how far out of focus; discs is how much the lights bloom.',
      'A phone photo knows nothing about depth, so you tell it what stays sharp.'
    ],
    [
      'vignette',
      'The edges fall darker, round a centre you drag.',
      'Drag the ring on the photo to move the centre. amount darkens the edges (below zero it lightens them); size is how big the clear middle is; soft is a hard edge or a long fade.',
      'It pulls the eye to where you put the centre.'
    ],
    [
      'mono',
      'Black and white, with its own contrast and a colour you can wash through it.',
      'contrast makes the grey flatter or punchier; tint picks a colour; tone is how much of it sits in the middle tones.',
      'For when the colour is in the way of the shape.'
    ],
    [
      'light rays',
      'Light streaming out from a point you drag, through whatever is bright.',
      'Drag the ring on the photo to put the source. length is how far the rays run; strength is how bright; threshold is how bright a part must be to shine; colour tints the light (it starts on your photo\u2019s own light).',
      'The light finds its way through the bright parts of your picture, so every photo throws its own rays.'
    ],
    [
      'glitch',
      'Sliced bands pushed sideways, red and cyan tearing along them, scanlines over all.',
      'bands is how many slices break; shift is how far they slide; tears is how far red and cyan rip apart; scanlines lays fine screen lines over it. reroll gives a new random glitch with the same settings; keep the one you like.',
      'Random, but yours: the roll is kept, so the save is exactly what you saw.'
    ],
    [
      'save',
      'Makes the finished file at full size.',
      'Tap save. Pick original, 4:5 post or 9:16 story on the dial; the frame shows dashed on your photo, and you drag it. camera roll saves full size (up to 25 megapixels; the size you see is the size you get); instagram makes 1080 wide. Tap once to make the file, then tap again for the share sheet, and choose Save Image there or Instagram. If something is still being tried, save asks first: apply and save, save without, or stay.',
      'The share sheet only opens straight from a tap, so it takes two.'
    ],
    [
      'adjust',
      'The general settings, under one umbrella: light, colour, detail, frame and retouch. They work on the finished picture (every layer).',
      'Tap adjust, then pick a group on the top row of the deck. The dial under it is that group\u2019s options; the slider moves the one in use, live. An option you have changed wears a dot on the dial, and a group with changes waiting wears one on its word. apply, at the end of the groups row, sets the group in use down as one line in your history, and its sliders rest at their start for the next round. Changes wait while you move between groups; leaving adjust throws away what you did not apply (a pass of retouch is set aside, not thrown away). reset puts the option in use back; hold to compare shows the picture without the waiting changes while you hold it; reset all puts light, colour and detail back (it asks once more).',
      'The sliders move as you move, so you see it while you look; apply makes it a step you can undo, like everything else.'
    ],
    [
      'light',
      'exposure, contrast, highlights, shadows, whites, blacks, and dodge & burn.',
      'exposure brightens or darkens everything, in stops. contrast pushes darks and lights apart (or flatter, below zero). highlights and shadows reach only the bright or the dark parts; whites and blacks move the very ends.',
      'The usual editor names, so nothing has to be learned twice.'
    ],
    [
      'dodge & burn',
      'Light painted by hand: dodge paints light on, burn paints it off, erase rubs it out.',
      'On the light dial, turn to dodge & burn. The photo stands whole above the deck so every corner is under your finger. Pick dodge, burn or erase, then paint on the photo; the dashed ring is the brush. size and strength switch what the slider moves. clear takes every stroke away (it asks once more); so does reset all. The strokes follow the photo through any crop.',
      'The way a darkroom printer shaped light: on a face, an eye, the edge of a glow.'
    ],
    [
      'colour and grading',
      'warmth, tint, saturation, and grading: colour pushed into the darks, the middle tones or the lights.',
      'For grading, pick shadows, midtones or highlights on the bottom row. The rainbow slider picks the colour; the slider under the hint is how much. Each tone keeps its own colour, so cold shadows and warm lights can sit together.',
      'Grading is how a film look is made: colour into the tones, not over the whole picture.'
    ],
    [
      'detail',
      'clarity, texture, dehaze and noise.',
      'clarity is punch in the middle tones; texture is the fine detail (skin, fabric, grain); dehaze cuts through haze, or adds it below zero; noise smooths grain while keeping edges.',
      'Sharpen stays in effects; these shape detail more gently.'
    ],
    [
      'frame',
      'crop, straighten, rotate, flip, vertical and horizontal.',
      'While frame is open the whole photo shows above the deck with the crop dashed on it. Drag a corner to size the crop, or the middle to move it. Pick free, original, 1:1, 4:5 or 9:16 for its shape. straighten levels the photo on the slider, and the crop zooms in so no black corner ever shows. rotate turns a quarter at a time, and the crop turns with the photo; flip mirrors it. vertical tips the picture forward or back (a building that leans away stands up straight); horizontal turns its left or right side towards you. Leave frame and you see the crop. apply makes the frame a line; undo puts the frame back. Save still puts its post or story guide on top of it.',
      'Layers, masks and strokes all stay where you put them on the photo; only the finished picture is framed.'
    ],
    [
      'retouch',
      'Work on a small part of the photo with your finger: stamp, blemish fix, smooth and reshape.',
      'Tap adjust, then retouch. The photo stands whole above the deck and the dial picks the tool. Work on the photo; the dashed ring is the brush, size and strength switch what the slider moves, and every tool keeps its own. Zoom in with two fingers for a small spot: the brush gets finer with it, and a pinch leaves no mark. undo at the top takes back one stroke, redo brings it back, clear takes all of them (one redo brings them back too). apply keeps the pass as one line in your history. Leave adjust without apply and the pass is set aside: open retouch again and tap redo.',
      'Only what is under the brush changes; the rest of the photo is the same to the pixel. The save works every stroke out again at full size, so the file is what you see. What you did before a pass (effects, masks, painted light) moves with a reshape; masks and rings you place after it sit where you put them. The oval of a layer\u2019s mask is drawn where it was, also over a part you pushed.'
    ],
    [
      'stamp',
      'Copies one small area onto another.',
      'Tap the spot to copy from: a cross marks it. Then paint where you want it. While you paint, the cross travels with your finger, so you see what is being copied. Every stroke starts from the cross again. Tap source to pick another spot. A lower strength lets what was there show through.',
      'For what blemish fix cannot guess: a stray hair, a thing in the background, a patch you want exactly.'
    ],
    [
      'blemish fix',
      'Fills a spot in from the skin round it.',
      'Make the ring a little bigger than the spot, put it on the spot and lift your finger: that is when it lands, so you can aim first. It looks for the calmest skin nearby, takes its texture, and lets the light and colour of the edge flow in. Beside an eyebrow, a lip or the beard, keep the ring small.',
      'Skin breaks out. The photo does not have to remember it.'
    ],
    [
      'smooth',
      'Evens skin out: redness, bumps, uneven light.',
      'Paint over the skin. It starts at 40 %; paint again for more. Pores, hairs and edges stay as sharp as they are, because only what is under them is evened.',
      'Skin should still look like skin.'
    ],
    [
      'reshape',
      'Moves the picture itself under your finger, like something soft.',
      'push drags a part where you want it. enlarge and reduce make what is under the ring bigger or smaller: hold, or paint. restore paints a part back to how it was. The whole pass is one bend, so it stays sharp however many strokes you make. The edges of the photo stay where they are.',
      'Everything under the brush bends, the background too: next to a door, a window or a horizon use a smaller ring and look at the line.'
    ],
    [
      'looks',
      'What the whole picture is like, laid on top of everything you did. neon, film, silver, dusk, mono, THEE, and the ones you save. none, first on the strip, takes the look off.',
      'Tap looks; every look is a picture of your photo, as you made it, with that look on top. Tap one to try it: the strength slider turns it down, apply keeps it as a line in your history, cancel or another section throws it away. One look at a time: a new one takes the old one\u2019s place, and nothing you did under it changes. + save yours turns what you have now into a look of your own; hold one of yours to rename or remove it. Yours stay on this phone.',
      'Your own way of finishing a picture, kept, so the next photo is one tap from it.'
    ]
  ];

  // ── 2. the manual ───────────────────────────────────────────────

  function list() {
    let ms = 0;
    try {
      ms = HXA.Compositor.measure();
    } catch {
      /* the graphics chip is busy or gone: the guide opens without the number */
    }
    return (
      `<h1 class="lit">the guide</h1>` +
      `<p class="off">what each part is, how to use it, and why it is there</p>` +
      `<nav>${PAGES.map((p, i) => `<button class="word page off" data-i="${i}">${p[0]}</button>`).join('')}` +
      `<button class="word page off" data-i="changes">what changed</button>` +
      `<button class="word page off" data-i="notes">your notes</button></nav>` +
      `<p class="off small">HXA ${HXA.DB.version} by ${HXA.DB.maker} · designed and directed by Nate, built by Claude` +
      (ms ? ` · one draw ${ms.toFixed(1)} ms` : '') +
      `</p><div class="row"><button class="word lit" data-act="close">close</button></div>`
    );
  }

  function page(i) {
    const [title, what, how, why] = PAGES[i];
    return (
      `<h1 class="lit">${title}</h1>` +
      `<h2 class="lit">what it is</h2><p>${what}</p>` +
      `<h2 class="lit">how to use it</h2><p>${how}</p>` +
      `<h2 class="lit">why it is here</h2><p>${why}</p>` +
      `<div class="row"><button class="word off" data-act="list">‹ pages</button>` +
      (i < PAGES.length - 1 ? `<button class="word lit" data-act="next">${PAGES[i + 1][0]} ›</button>` : '') +
      `</div>`
    );
  }

  // ── 4. what changed ─────────────────────────────────────────────

  function changes() {
    return (
      `<h1 class="lit">what changed</h1>` +
      HXA.DB.patches
        .map(
          ([v, day, list]) =>
            `<h2 class="lit">HXA ${v}</h2><p class="off small">${day}</p><ul>${list.map(t => `<li>${t}</li>`).join('')}</ul>`
        )
        .join('') +
      `<div class="row"><button class="word off" data-act="list">‹ pages</button></div>`
    );
  }

  function notes() {
    const to = HXA.DB.tell;
    return (
      `<h1 class="lit">your notes</h1>` +
      `<p>Anything that feels off, or anything you want. It stays on this device until you ${to ? 'send it' : 'copy it'} to ${HXA.DB.maker}, who makes HXA.</p>` +
      `<textarea id="notes" aria-label="Your notes"></textarea>` +
      `<div class="row"><button class="word off" data-act="list">‹ pages</button>` +
      (to ? `<button class="word lit" id="sendNotes">send notes</button>` : '') +
      `<button class="word ${to ? 'off' : 'lit'}" id="copyNotes">copy notes</button></div>`
    );
  }

  function show(where) {
    const g = document.getElementById('guide');
    at = where;
    g.innerHTML = where === -1 ? list() : where === 'notes' ? notes() : where === 'changes' ? changes() : page(where);
    g.scrollTop = 0;
    g.focus({ preventScroll: true });
    if (where === 'notes') wireNotes();
  }

  function open() {
    const g = document.getElementById('guide');
    if (g.hidden) from = document.activeElement;
    g.hidden = false;
    if (!g.dataset.wired) {
      g.dataset.wired = '1';
      g.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.i !== undefined) show(/^\d+$/.test(b.dataset.i) ? Number(b.dataset.i) : b.dataset.i);
        else if (b.dataset.act === 'list') show(-1);
        else if (b.dataset.act === 'next') show(at + 1);
        else if (b.dataset.act === 'close') close();
        else if (b.id === 'copyNotes') copyNotes();
        else if (b.id === 'sendNotes') sendNotes();
      });
    }
    document.getElementById('stage').inert = true; // nothing behind the guide can be reached while it is open
    show(-1);
  }

  function close() {
    document.getElementById('guide').hidden = true;
    document.getElementById('stage').inert = false;
    if (from && from.focus) from.focus({ preventScroll: true });
  }

  // ── 3. the notes spot ───────────────────────────────────────────

  function wireNotes() {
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
  }

  // the notes as a mail, with the version in its subject; a mail link carries about two thousand characters safely
  function sendNotes() {
    const text = document.getElementById('notes').value,
      body = text.length > 1700 ? text.slice(0, 1700) + '\n(cut here: copy the rest)' : text;
    location.href =
      'mailto:' + HXA.DB.tell + '?subject=' + encodeURIComponent('HXA ' + HXA.DB.version + ': notes') + '&body=' + encodeURIComponent(body);
  }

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
  }

  HXA.Guide = { open, close, pages: PAGES };
})();
