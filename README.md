# HoloXentiA (HXA)

By InNate Corporus. Nate's own photo editor: a hologram bench, phone-first.

**Designed and directed by Nate. Built by Claude. Nate wrote no code.**

- Open it on the iPhone in Chrome, or add it to the home screen (Share → Add to Home Screen) to run it as an app.
- Your photos never leave the device: there is no server. The bench comes back as you left it after a reload.
- Tap guide at the top (or hold the X) for the manual: a page per part, and a spot for your notes.

## What HXA is (his words, carried here from memory on 5 Dec 2026)

- **The name.** HoloXentiA: holo = hologram; Xentia from sentia < sentire (something felt, sensed, alive). Said "holoksentia" (X = just "ks"; "eks" is acceptable). Holo reads drab and dystopian, the X is the uncomfortable sound and the connector, the bridge, the middle; Sentia's S collapses into the X. An uncomfortable concept that resolves in breath and relief, the capital A carrying the weight of that relief. Cased HoloXentiA for visual balance across H–X–A (28 Nov). The mark is an oversized X with H and A set in its side notches, so the sign isn't just an X.
- **Purpose.** Draw out the spirit of his perception of the world and make it come alive. Sentia here is connected to the Sentia of his essay Gravituum but stands on its own.
- **Why it exists.** Existing editors are bad: paywalls, generic effects, a low offer of options. Main jobs: quick fixes and the look/grading — glow and halation, directional light, deep colour grading, glitch, non-crunchy sharpening, good light/shadow and contrast, artsy effects, bokeh masks, his own looks; exports to Instagram, the camera roll at full size, and his other projects.
- **Who it's for.** An editor for a fixed, specific audience, not built to cover many editing styles or churn near-identical filter variants; users can learn its way. It can do simple adjustments, but that's not the point.
- **Release path.** Closed alpha (him alone now) → closed beta (hand-picked testers) → open beta / access / ? — not mass access yet. "Alpha" = early development (not every function thought of yet, testers wanted), but the aim is production quality. A big release gets full care (independent review), not every patch.
- **Versions.** The 0.x builds go on through the video options; once those are finished, 0.x ends and the full app is 1.0 (still alpha, but a full product). From 1.0 the big patches get names. At α0.4 HXA is about halfway to the full product. α0.4 is the first of his apps to reach alpha production-ready: the minimum is in it, and everything in it fully works.
- **Fallback.** The α0.4 zip (commit 6361aea) is the fallback if anything cursed happens.
- **Phase 2 (next).** Single-clip "hero shot" video effects, no timeline: a paywall-free pre-grade station before cutting in Premiere / DaVinci Resolve. The GPU code stays texture-agnostic with a reserved time input so video slots in.
- **Waiting ideas.** The "this kind of high" effect — the overlit, hazy, blinding look of his 29 Nov self-portrait edit (red/violet bokeh, bloom on the face, film border, a light line through the eye), how he sees when the want is running. The seeded glitch pinned to where the light falls on the face (colour following the lit half while the shadow half stays calm).

## Checks

From a fresh clone (Python with Playwright and Pillow, Node with Playwright, Chrome):

```
python3 tools/scripts/make_photos.py          # stand-in photos, made here; none of his are in the repo
python3 tools/scripts/found_check.py          # everything the health check of 22 Dec found
python3 tools/scripts/keep_check.py           # nothing lost: reload, full, refused, two tabs, unreadable
python3 tools/scripts/behaviour_check.py      # history, trials, looks, zoom, perspective, the save question
python3 tools/scripts/retouch_check.py        # stamp, blemish fix, smooth, reshape with real fingers; FACE=photo.jpg adds a photo
python3 tools/scripts/random_check.py 11 120  # random steps, undo to the start and redo to the end, every picture exact
node tools/check.js index.html tools/out/plates tools/out/suite
```

## The folder

| File | What it is |
|---|---|
| `index.html` | the page |
| `css/hxa.css` | the look: lamps, bench, beam rows |
| `js/db.js` | the locked numbers the build reads, the effects and their options |
| `js/terms.js` | every name in the app with its one-line hint |
| `js/gl.js` | the graphics chip: the layer shader, textures |
| `js/fx.js` | the effects: one shader each, run on the finished layers |
| `js/plates.js` | the layers and effects state, loading photos, the colour read from the photo |
| `js/keep.js` | the bench kept on the device: written after every change, back after a reload |
| `js/history.js` | the list of everything applied; undo, redo; the kept picture under what is being tried |
| `js/frame.js` | the frame: rotate, flip, straighten, the crop kept inside the picture, the maps between screen and photo |
| `js/adjust.js` | adjust: light and colour, grading, detail, dodge & burn strokes; runs after the layers, before the effects |
| `js/retouch.js` | retouch: the strokes worked out on the graphics chip, only inside their own box |
| `js/reshape.js` | reshape's grid: where every point of the picture is read from |
| `js/brush.js` | the hands of retouch: the waiting pass, a stroke under the finger, where a blemish is filled from |
| `js/compositor.js` | stacking the layers (blends, opacity, masks), then the effects; the full-size save |
| `js/export.js` | save: the frame, the file, the share sheet |
| `js/light.js` | the layout and the light: beam, backlight, the X |
| `js/beam.js` | the rows in the beam: dials, sliders, hints, lists |
| `js/touch.js` | hands on the photo; the mask, zoom centre and frame lines |
| `js/guide.js` | the manual and the notes spot |
| `js/home.js` | the home scene: the spotlight and the split hologram before a photo |
| `js/app.js` | what happens when he presses something |
| `js/vendor/jpeg-encoder.js` | saves photos bigger than the iPhone canvas limit (BSD licence) |
| `fonts/` | Doto, the dot-light letters (open licence) |
| `DESIGN.md` | the rules of the look |
| `CHANGELOG.md` | what changed in each build |
| `NEXT.md` | what waits, and for what |
| `LICENSE` | look, don't take |
| `tools/` | the checks, the settled list, the function list |
