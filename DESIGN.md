# HXA · DESIGN.md

The rules of HoloXentiA's look, born from what HXA is, not from a stock editor. Traditional techniques were used as tools to make these rules, never as the rules themselves.

## What HXA is

A hologram bench. The X at the bottom is an emitter; it throws a beam up, and the beam lifts the photo as a plate of light. Every tool lives in the beam, between the X and the photo. The wild part of the look is how the light behaves, never decoration piled round the photo.

## The photo owns the screen

- **Whole, always.** Any ratio, contained, never cropped. It stands on the plate's bottom edge.
- **Never dimmed, never covered.** No tool box, no fill, no glow sits on the photo. Overlays on it are lines only: the mask's dashes, the zoom centre's ring, the save frame's dashes.
- **The photo takes the screen**: as large as it fits between the top bar and the X row. The deck is cast over its bottom when the tools are up, and pulled back into the X when they are not.
- **Pitch black round the photo**, no glow on its edges: the finished picture is always judged against black.

## Measured from the X

Everything hangs off the X, so the layout holds on both iPhone renderings (Chrome and the home-screen app):

| What | Where |
|---|---|
| the X | 58 px up from the bottom (more if the phone's safe area asks) |
| the plate's bottom edge | 260 px above the X |
| the params row | 22 px under the plate (its centre) |
| the slider | 56 px under the plate |
| the value line | 68 px under the plate |
| the hint line | 86 px under the plate, two short lines at most, held inside the beam edges |
| the side rows | 62, 106, 150, 194 px under the plate; each row's node sits on the beam edge at its centre |
| the four sections | on the X's line: adjust 34, layers 118, effects 284, looks 368 (stage x); layers left of the X, effects right |
| guide | top centre, between back and save |

## The light

- **The beam is two thin edge lines only.** Brightest at the X, fading as it climbs, bright again where it meets the plate. Its shine falls *outside* the triangle; inside stays dark, so nothing glows behind the sliders.
- **The plate floats on its own light.** A backlight spills round its edges and a lit seam runs along its bottom, brightest where the beam lands. The photo's pixels are never touched.
- **The X is the squint-frame emitter:** four tapered funnels of light from one white root, fine strings bending between the arms, seated in a socket with a pool of light on the bench.
- **One idle spark** climbs the left edge from the X to the plate.
- **The beam flickers into place** when the tools bloom.
- The field is blue-black, with a soft lash-shadow vignette at the screen's edges (never over the photo).

## The colour follows the photo

The beam, its shine and every letter take their colour from the brightest tenth of the base photo. A colourless photo gives the cool baby-blue beam (143, 214, 255).

## Letters are lights

- **The face is Doto 900**, a dot-matrix letter made of little lamps (open licence, bundled, works offline).
- **Lit** (in use): a pale core in the photo's colour with a bloom around it.
- **Off** (not in use): the same lamps switched off. They keep the colour, just dark, with no glow. Never black, white or grey. Every off colour is lifted until it reads at 4.5:1 or more against the field (checked on every kit photo by `tools/colour_check.js`).
- Sentence case, no labels added for decoration. A layer's blend word sits under its name in smaller lamps.
- The manual's reading text is a size up (15 px) in lit lamps, with room between the lines: long reading stays easy on the eyes.

## How the beam reads

One pattern in every section, learned once:

- **The dial** right under the photo: the option in use lit in the middle, the others fading into the beam's edges. Swipe or tap a name you can see. Blends, effect options, the effect picker, mask size/feather and the save ratio are all dials, so no word is ever squeezed or cut.
- **The slider** for that option, its **value**, then the **hint**: what the thing in use does, in plain words.
- **Left edge:** the list (layers top first; effects last-applied on top, the order the light passes through from the X).
- **Right edge:** what you can do with the one selected (add, mask, hide, remove). Remove asks once more ("sure? tap").

## The deck's glass and the picks

- **Smoked glass** under the deck's light. Over a dark photo: 38 % black at its top edge, 62 % a fifth of the way down, 74 % at the X. Over a bright one it goes up to 72, 79 and 82 %, and the unlit letters are lifted with it, so every word keeps 4.5 to 1 on a white wall too (α0.5.1; it looks at the picture under the deck, at most four times a second). The picture still shows through; pulled down, the glass is gone.
- **The picks** (effects): a strip of 50 x 50 previews of your own picture with each effect, the name in small lamps under each. Lit: in your stack, with its number (the order the light passes through). Bright frame: the one you are working on.

## Try, then apply

An effect from the picks and an opened mask are trials: on the picture straight away, every control live, kept only by **apply**. **cancel**, back, or leaving the section puts the picture back exactly as it was. A tried pick wears a dashed frame and no number; applied, the frame is solid and numbered.

## Adjust (α0.3)

- **Live while you turn it, kept by apply** (18 Dec 2026). apply sits at the end of the groups row, the one place every adjust layout shares, dim while the group in use has nothing waiting. It sets that group down as one line in the history and its sliders go back to rest. Changes wait while you move between groups; leaving adjust drops them.
- **A row of groups** sits at the deck's top edge: light · colour · detail · frame. The deck grows by that row (40), as it grows by the picks strip in effects and looks.
- **A dot** after an option's name on the dial means it is away from where it started.
- **Both-ways options** (exposure, contrast…) slide from a tick in the middle; the fill runs from the tick to the knob.
- **Grading's colour** is a rainbow track; the knob wears the colour it sits on. How much is a second slider, on the row under the hint.
- **reset · hold to compare · reset all** sit one row up from the bottom, where the deck is wide enough for three words with room round them.
- **The photo stands above the deck** while framing and while painting dodge & burn: every corner has to be under a finger. Everywhere else the deck still casts over the photo's bottom.
- **The crop** is drawn as lines only, like the mask: dashed edges, a thirds grid in the beam's light, a lit corner at each corner. While framing the whole view shows (black only outside a levelled photo); leaving frame shows the crop.
- **The brush** is a dashed ring the size of the stroke, only while the finger is down.

## Retouch (α0.6)

- **The fifth group in adjust.** The photo stands whole above the deck; the dial is the tool (stamp, blemish fix, smooth, reshape), the slider its brush. Every tool keeps its own size and strength.
- **Lines only, as everywhere on the photo:** the dashed ring is the brush, only while the finger is down. Stamp's source is a small cross with an open middle, so the spot itself can be seen; while he paints it travels with the finger, with a ring of its own.
- **Blemish fix lands when the finger lifts:** the ring is an aim until then.
- **A pinch is never a stroke.**
- **undo and redo at the top** go stroke by stroke while retouch is open; the number counts strokes and lines together.
- **Hints here are one line:** the list row sits right under them.
- **A group with changes waiting** wears its dot in the gap after the word, so five groups and apply stay inside the deck.

## History (α0.5)

- **undo and redo** sit either side of guide, each with how many lines it can walk; dim at nought.
- **A line** is one apply. Order is his order. A look lies on top of the lines, the newest one counts; **none** leads the strip and takes it off.
- **save asks** when something is still being tried: apply and save (lit), save without, stay.

## Messages (α0.5.1)

One place for every message: a dark pane with a thin line of the beam's light, just above the deck (above the words on the empty bench). It says what happened and, when work could be lost, the way out. It leaves by itself. Never over other words.

## The keyboard (α0.5.1)

Where it is shows as a thin line of the core light round the control; a finger never sees it. The dial and the slider are one stop each, turned by the arrows. Escape steps back like the word back, never as far as starting over.

## Looks (α0.3)

The same picks strip as effects: your own picture with each look. Yours first, then neon, film, silver, dusk, mono, THEE, then a dashed **+ save yours**. Tapping one tries it (dashed frame); strength turns it down; apply / cancel as in effects.

## The home scene

Before a photo: a spotlight from above (a hot point at its source, a focused cone, a pool on the floor) onto the X as a static hologram, split red against cyan with a violet core, a magenta seam, a few slices shifted sideways and scanlines; HoloXentiA under it in the same split, held tight enough to read. The app icon is the same scene, square. Colours fixed (his split), not read from a photo: there is no photo yet.

**It moves (α0.4.1, 7 Dec 2026).** Every time the bench is empty (the app opens, or you start over for other pictures) the home arrives: the lamp strikes (0 to 0.4 s), the cone falls to the floor and the pool spreads (0.4 to 0.9 s), the hologram projects up from the pool slice by slice with red and cyan closing into register (0.9 to 1.6 s), and the H and A flick on after it in one sharp step. Then it waits in a quiet loop: a scan slice drifts down with the shifted slice riding it, the glints catch the spotlight in turn, and the split breathes one sharp step now and then. Every timing is in seconds, never frames. Held still (reduced motion), it is the approved still exactly. The small X under it stays the start. The homes are the only place that moves at rest (his ruling, 7 Dec 2026).

## Names

The standard editor names (layers, mask, blend names, zoom blur…), nothing invented, messages included. Every name and its hint lives in `js/terms.js`. The manual (guide) gives each part a page: what it is, how to use it, why it is here.

## Touch

- A control that looks touchable is touchable; anything not touchable is plain lamp text.
- Hold (450 ms) is the second action: hold the X for the guide, hold a layer for up/down/rename, hold an effect for up/down.
- Drag on the photo moves what is selected: a layer, the open mask, an effect's centre, the save frame. Two fingers zoom the view; on an upper layer they size the layer. Twice on the photo: the whole picture again.

## What each rule is checked by

| Rule | Check |
|---|---|
| photo never dimmed | `tools/check.js`: photo pixels identical with the tools open and closed |
| nothing covers the photo | `tools/check.js`: no control box intersects the photo |
| off lamps read | `tools/colour_check.js` on black; `tools/scripts/found_check.py bright_photo` over a white, a grey and a coloured photo: 4.5:1 or more |
| nothing is lost | `tools/scripts/keep_check.py` |
| a message covers no word | `found_check.py failed_picture` |
| every control works | `tools/check.js`: the function list, each result proven |
| no word cut, hints inside the beam | `tools/check.js`: every section, every word whole, every hint inside the edges |
| adjust and looks read whole | `tools/check.js`: every adjust and looks state, words whole, hints inside, every control inside the deck |
| the save is the screen | `tools/check.js`: the saved render against the screen, with a crop, a level, a turn, a mirror and adjust on |
| retouch: every tool, only under the brush, the save, a reload, the fit | `tools/scripts/retouch_check.py` |
| the home arrives, loops, stops behind a photo | `tools/check.js`: running after load; lit grows lamp < cone < hologram; no loop once a photo lands |
