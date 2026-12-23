# HXA · changelog

## α0.6 · 23 Dec 2026 · retouch

**Asked:** retouch, the fifth group in adjust: stamp, blemish fix, smooth, reshape (enlarge, reduce, move), worked like dodge & burn. No skin tone tool, no red-eye remover. Midway: the address for reports (innate.app.builds@gmail.com) and the maker's name, InNate Corporus.

**Before touching:** α0.5.1 untouched: 126 lines pass, 0 fail, 4 need his hands.

**Done:**
- **A stroke is numbers** (js/brush.js): its tool, its radius, its strength and the finger's path. It is worked out again at any size, so the save is the screen. A pass becomes one line, `{ kind: 'retouch', ops }`; forty of them keep about 20 kilobytes.
- **Only its own box** (js/retouch.js): a stroke is drawn inside the box it can touch and copied back, so the rest of the photo is the same to the pixel.
- **Stamp:** the first tap picks the source, a cross shows it and travels with the finger. Every stroke starts from the cross again.
- **Blemish fix** lands when the finger lifts. 120 places round the spot are weighed (how calm, how near in colour, same surroundings, how far); the calmest gives the texture, and the light of the rim flows in from every side. A hair, a lip or the beard on the rim is held back.
- **Smooth** evens a soft copy of the picture and gives back only the difference, so everything finer (pores, hairs, edges) never leaves the photo. Starts at 40 %.
- **Reshape** (js/reshape.js): push, enlarge, reduce, restore. The whole pass bends one grid and the picture is read once, sharply. The photo's own edges stay put.
- **undo and redo at the top** go stroke by stroke while retouch is open.
- **A pass left without apply is set aside,** not lost: redo in retouch brings it back, and a message says so. It survives a reload.
- **What was painted before a reshape moves with it** (effects, masks, painted light, also light still waiting).
- **History rests at every eighth line,** the last two kept, so undo no longer starts from the first line: at 40 retouch steps 2.3 s before, 0.2 to 0.6 s now on the test machine.
- **A waiting group's dot** stands in the gap after its word, so five groups and apply fit the deck.
- **The notes page sends** to InNate Corporus.

**Words changed in the app:** the pages adjust and history (retouch named), new pages retouch, stamp, blemish fix, smooth, reshape; the notes page ("send it to InNate Corporus, who makes HXA", "send notes"); the guide's last line names the maker.

**Checked:** see tools/functions.md. The 98 pictures of the same steps on α0.5.1 and here are the same, pixel for pixel. Retouch was read by eye at full size on his two selfies before any number. A cold reviewer read every changed line: 10 bugs and 8 risks. Fixed before the ship, each bug with its own line (`retouch_check.py nothing_is_lost, light_over_a_bend, damaged_pass`). The worst three lost strokes: a pinch emptied what waited for redo; Escape while aiming threw the pass away; an undo in the history dropped a pass set aside. It also proved two of the checks too loose; both are rewritten.

**Known, and left:** applying detail or light while a retouch pass still waits under it can shift the retouched spots by a shade (at most 21 of 255 in the reviewer's worst case), because their order changes. Undo inside a pass works its strokes out again. A light slider moved under a waiting pass does too.

**Web guides checked:** toolbar (what is on or off is said to a screen reader). None found for painting with a finger on a WebGL canvas.

**Not touched:** every effect, blend, look and adjust number.

**Needs his hands:** the speed of the brush on the iPhone; whether far pushes stay smooth there; how it feels.

## α0.5.1 · 23 Dec 2026 · your work stays

**Asked:** the 20 findings of the health check of 22 December, before retouch (α0.6) starts. Rulings: reports go to a new email just for the apps (the button is ready, `tell` in js/db.js; it shows once the address is in); the diagonal split compare is retired, hold to compare stays; the licence is all rights reserved; chat lines leave the public repo.

**Done:**
- **The bench survives.** A reload, a killed app, a locked phone: the photos (as the files they came as), every step, the undone ones too, the layers' settings, and what was being tried come back (js/keep.js, IndexedDB; the last moment before the page goes also in localStorage). Each tab has its own bench. No room, or a browser that keeps nothing: said above the deck, with the way out. A kept photo that cannot be read is set aside, never written over. Start over takes the photo off the device.
- **Dodge & burn keeps the path of each stroke**, not two whole pictures: a step went from 12 MB to a few kilobytes. The strokes of the last sixteen painted steps stay on the graphics chip (1.5 MB each), never more.
- **An apply runs alone** on the picture kept under it; before, every step under it ran again each time. The strips of effects and looks work the list out once, not once a pick.
- **Turning the phone** sideways and back leaves everything the size it was.
- **Words over a bright photo** read at 4.5 to 1 or more: the glass answers the photo behind it and the unlit letters are lifted with it. On a dark photo nothing changed.
- **The keyboard** reaches the dials and sliders (arrows; Shift for ten), holds (Shift and Enter), hold to compare (Space), Escape steps back; the place is kept when the rows are rebuilt. A screen reader hears the value as shown. The guide takes the keyboard while it is open.
- **rotate** turns the crop with the photo; a chosen shape stays that shape.
- **Save** shows the real size before the tap, and throws away a file made for an older picture (every change counts now, not only the frame's).
- **Loading:** each file on its own; the ones that cannot be opened are named, the others land; the message has its own place and leaves by itself. A see-through picture at the bottom says that its empty places are black.
- **Yours:** says so when a look could not be kept; two tabs add to each other's list; a damaged look is skipped; with nothing done there is nothing to save.
- **reset all** takes the painted light away too. Everything rubbed out counts as nothing waiting.
- **A browser without WebGL2** says so (the message was cut off on a black screen, in a retired word). **A computer** is told to make the window tall and narrow.
- **The first screen** says that photos never leave the device. **The guide:** new pages for zoom, where the photo is kept, and what changed; mask, frame, save and dodge & burn brought up to the app.
- **Every file is asked for by its version**, so a phone never mixes parts of two builds after an update.
- The sixth layer's word is brought into view when it is chosen.

**Words changed in the app:** the guide pages named above; the notes page ("stays on this device until you copy it to Nate, who makes HXA"); save's hint on original ("the whole picture, as you framed it") and on a photo over the limit; "nothing to save yet"; "yours 1 · not kept, no room"; every loading and storage message; the two messages for a browser without WebGL2 and a wide window.

**Checked:** `tools/functions.md`: 240 lines pass, four need his hands. 98 pictures made by the same steps on α0.5 and on this build are the same, pixel for pixel. A cold reviewer read every changed line: 7 bugs, 8 risks and 9 small ones, fixed before the ship (the worst: a browser that refuses storage left the X dead; a 4:5 or 9:16 crop shrank when turned and never grew back; four painted steps made the picks slow). A bench that closes HXA twice in a row while opening is set aside, so a photo too heavy for the phone cannot lock him out.

**Web guides checked:** dialog and accessibility (the guide's focus and what lies behind it). None found for full storage, IndexedDB or turning the phone.

**Not touched:** every effect, blend, look and adjust number: the same steps give the same picture as α0.5.

**Still open:** opening with no network (a helper file, NEXT); undo does not cover layers; the mask's and the effects' centres move by finger only.

**Records:** brought up from α0.4.1 in this build, with the entry for α0.5 below. The health check's scripts live in `tools/scripts/`.

## α0.5 · 22 Dec 2026 · one history

**Asked:** undo and redo; apply for adjust, group by group; looks on top of everything, never wiping effects, with a none; no limit on layers and effects; hiding the deck keeps what is being tried; zoom and perspective; save asks when something is still being tried; a dragged centre that ends under the deck can be picked up again.

**Done:**
- **History:** every apply is a line, in his order; undo and redo walk it, with how many are left on each word. The applied lines are worked out once and kept.
- **adjust** is applied per group; changes wait while he moves between groups; leaving adjust drops them.
- **Looks** lie on top of the list; the newest one counts; none takes it off. Yours keep the history's steps.
- **An effect tried again** starts with the settings it was last applied with. A mask on an effect is made while trying it and goes into its line.
- **Zoom** to 800 % with two fingers, a readout, a double tap for the whole picture. **Perspective:** vertical and horizontal, the crop fitted so no empty corner shows.
- **Save asks:** apply and save, save without, stay.
- **Centres under the deck** can be grabbed through it; the deck fades while a centre or an oval is dragged.
- **No cap** on layers or effects.

**Retired:** earlier / later / hide on an applied effect (the order is the history's).

## α0.4.1 · 7 Dec 2026 · the home moves

**Asked:** app icons and homes for the apps, moving, neither big nor long, for the idle home screen; HXA's X serves as home screen and as start. Storyboard approved (board 2); idle: a quiet loop on the homes only.

**Done:**
- **The home arrives:** the lamp strikes, the cone falls and the pool spreads, the hologram projects up from the pool slice by slice with red and cyan closing into register, then H and A flick on.
- **It waits in a quiet loop:** a scan slice drifts down with the shifted slice riding it, the glints catch the light in turn, the split breathes one sharp step now and then. It plays every time the bench is empty (opening, or starting over for other pictures); a relayout carries on where it was.
- **Calm everywhere else:** the loop stops the moment a photo lands, and when the tab is hidden. Reduced motion shows the approved still, nothing moving.

**Beyond the ask:** none. **Not touched:** the icon (still the approved scene), the bench, every section.

**Notes:** the moving home draws its layers at 2x on a 3x phone (memory and frames); held at rest it matches the approved still. Frames on this machine (no graphics card): 60 fps in the loop.

## α0.4 · 5 Dec 2026 · eight effects, H · X · A everywhere, the hologram that shines

**Asked:** the rest of the effects (halation, grain, light leak, bokeh, vignette, mono, directional light, seeded glitch). Card: bokeh keeps the oval mask sharp; glitch = sliced shifted bands + colour tears + scanlines with a reroll; light as rays through the bright parts from a point you drag. Boards approved. Then, from his phone: the landing page and the icon still stood without the H and A, and the X was off centre; a white X does not read as a hologram; more vibrancy and shine.

**Done:**
- Eight new effects on the picks strip (15 in all), each tried first like the rest: **halation** (red glow round bright edges), **grain** (soft, strongest in the middle tones, grey or colour), **light leak** (drawn by the app: colour, edge, spread, strength), **bokeh** (lens blur with round light discs; opens with its oval mask on and inverted so the oval stays sharp), **vignette** (darker or lighter edges round a centre you drag), **mono** (black and white with amount, contrast, a tint and its tone), **light rays** (from a point you drag, through whatever is bright, starting on your photo's own light), **glitch** (bands, shift, tears, scanlines, and reroll for a new random one; the roll is kept, so the save is what you saw).
- **H · X · A** on the landing page and the icon: an H and an A either side of the X, in the same split hologram.
- **The hologram reads as light now:** a see-through body you can see the spotlight through, lit red and cyan edges with a soft wide glow, scanlines running through it, and five glints where it catches the spotlight.
- **The icon** is drawn by the app's own code (tools/make_icon.js), the X dead centre of its square.
- The manual: a page per new effect; the effects page describes the picks.

**Review fixes:** a look's strength now turns mono and glitch fully off at 0 % (mono got an amount; glitch scales shift, tears and scanlines); grain stays in proportion at every render size (the save matches the screen on any phone); the vignette starts on the middle.

## α0.3 · 5 Dec 2026 · adjust, dodge & burn, looks, H · X · A

**Asked:** the α0.3 drop (adjust: light, colour with grading, detail, frame/crop; dodge & burn; looks). Card answers: dodge & burn inside adjust; a look holds everything (adjust + effects), built-in plus his own; frame/crop in adjust with save's guide on top. Curves left out (he has never used them). Boards approved, all four. Then: a small faint capital H and A either side of the X.

**Done:**
- **adjust** opens on a row of light · colour · detail · frame. Every slider is live, no apply. A dot on the dial marks what you changed. reset · hold to compare · reset all (asks once more).
- **light:** exposure (stops), contrast, highlights, shadows, whites, blacks, and **dodge & burn**: the photo stands whole above the deck, you paint with your finger (dodge / burn / erase / clear), the slider switches between size and strength, and a dashed ring shows the brush. Strokes follow the photo through any crop.
- **colour:** warmth, tint, saturation, **grading** (shadows / midtones / highlights, each with its own colour on a rainbow slider and its own amount).
- **detail:** clarity, texture, dehaze, noise.
- **frame:** crop (drag the corners or the middle; free, original, 1:1, 4:5, 9:16), straighten (the crop zooms in so no black corner shows, and grows back when level), rotate ↻, flip ⇋, reset frame. While framing, the whole photo shows above the deck with the crop dashed and a thirds grid on it; leave frame and you see the crop. Save starts from the framed picture.
- **looks:** picks of your own picture with each look: neon, film, silver, dusk, mono, THEE (your red/cyan split), plus yours. Tap one to try it, set its strength, then apply or cancel (leaving throws it away). + save yours keeps what you have as a look of your own on this phone; hold one of yours to rename or remove it.
- **H · X · A:** a faint capital H and A either side of the X, never lit, not a control.
- The manual has pages for adjust, light, dodge & burn, colour and grading, detail, frame, looks.

**Independent review (before the sheets) found and fixed:** straighten didn't grow the crop back at level; flip didn't mirror the level; rotate went the wrong way once flipped; leaving looks mid-try didn't redraw (the screen kept the look); a crop pushed into a corner could collapse to nothing; moving the photo off the bottom kept the old frame and strokes; a save from a small crop could ask for a huge buffer; hold to compare could stick; the colour and saturation blend hints were overwritten by adjust's.

**Not touched:** layers, masks, effects and save behave as in α0.2c (save now starts from the framed picture).

## α0.2c · 5 Dec 2026 · try, then apply

**Asked:** the mask was unclear: where it goes, and whether it is on, with no apply button to say so. Apply for effects too, to test without keeping. Ruled: leaving without apply throws the trial away, like PicsArt.

**Done:**
- Effects: tapping a pick tries it on your picture (dashed frame, no number), every slider live. apply keeps it (solid frame, its number); cancel puts the picture back exactly; tapping another pick swaps the trial; leaving the effects throws it away.
- Masks: opening one is a trial too. apply keeps it as it is now; cancel (or back, or leaving) puts it back exactly as it was. The line under the slider says what it is doing: "glow shows only inside the oval" / "…outside" / "mask off: glow shows everywhere". on / off switch it without losing the oval; invert sits with them; hold "hold to compare" to see the picture without it. The word on the layer or effect says mask · on, mask · inv or mask · off.
- The manual's mask page says all of this.

## α0.2b · 5 Dec 2026 · picks, glass, his split, the home scene

**Asked:** the options blended with the background; the effects as picks in a strip (his PicsArt screenshot as the idea, not the look); a little fade when the deck pops up; THEE rgb split (his 3 Dec 2022 portrait); the home screen and icon as a spotlight from above onto a static hologram with a glitch over it, magenta-red meeting blue meeting teal. All approved on the sheets.

**Done:**
- Effects open on the picks: a strip of small previews of your own picture with each effect. Tap one to add it; the ones in your stack are lit and numbered in the order the light passes through them; the one you work on carries the bright frame. Hold a lit pick for earlier / later. The old picker dial is gone.
- Smoked glass under the deck (38 % at its top edge to 74 % low down): the words read on any picture, you still see the picture through it, and it leaves with the deck.
- The deck fades up out of the X when it opens.
- rgb split is his split: red one way, cyan (green and blue) the other; starts at 16 px.
- The home scene: a spotlight from above onto the X as a static hologram, split red / cyan with a violet core, a magenta seam, shifted slices and scanlines, HoloXentiA under it. The app icon is the same scene, square.

## α0.2a · 4 Dec 2026 · the photo takes the screen

**Asked:** the tools took half the screen; his PicsArt mock-up: the tools as a wide, shallow hologram over the bottom of the full-size photo, everything inside the triangle, retractable; the photo against pitch black.

**Done:**
- The photo takes the screen: as big as it fits between the top bar and the X row (about 76 % of the screen on a 9:16 photo, was about 44 %).
- The deck: a wide, shallow sheet of light cast up from the X over the bottom of the photo. The dial, slider, value, hint, your list and the actions all live inside it. It is drawn as light only (screen): it can add light over the picture, never dim it. Letters over the photo carry a thin dark rim so they read on any picture.
- Pull it back: swipe the deck down, or tap the X; the whole picture is there with nothing over it. Bring it back: swipe up from the X row, tap the X, or tap a section word.
- Pitch black field; no glow round the photo.
- Effects: hold one for earlier / later (was up / down).

**Not touched:** the effects, masks, save, the manual's structure (its pages now describe the deck).

## α0.2 · 4 Dec 2026 · effects, and a bench that says what everything is

**Asked:** after α0.1 on his phone: it was unclear what is what, there were no effects, and nobody working with photos calls a layer a plate. Then: build the whole app, standard names (no renaming), lights and depth, friendly for vision and understanding; the user manual as agreed on 28 Nov.

**Done:**
- The four sections stay around the X as lit lamps: adjust, layers, effects, looks (layers left of the X, effects right, as ruled). guide sits at the top between back and save.
- Plain names: plates are layers, the shutter is the mask, the first photo is "photo", new ones "layer 2", "layer 3".
- A hint line under every slider says what the thing in use does.
- Effects, on the whole stack, in the order the light passes through: rgb split, glow on chosen colours (starts on your photo's own light), zoom blur with a centre you drag, motion blur with echoes, fade with a custom grey (your reference: 0.26/0.25/0.24 at 22 %, 12 % less colour), vibrance, sharpen without halos. Each has its own options on a dial with a slider, and can carry its own mask. Up to four at once.
- The picker: + effect turns the dial into every effect with its hint; add or cancel.
- Masks work on effects too. invert and remove sit on the right; remove asks once more ("sure? tap").
- Hide, show and remove are on the right edge for layers and effects; hold a name for up, down (and rename for layers).
- The first pick takes several photos: the first is the photo, the rest go on top as screen layers.
- The guide is a manual: a page per part (what it is, how to use it, why it is here), next and back, your notes, the draw time.
- The saved file carries the effects at full size.

**Fixed from α0.1:** the saved file came out upside down (the full-size original arrives as an ImageBitmap, which the browser uploads without the flip; found by the independent review, the screen was always right). The browser is now asked once which way it uploads, and a check line proves the saved render matches the screen (mean difference 0.93 of 255; turned over it would be 39). "feath…" was cut off (option rows are dials now; a check line proves no word is cut, anywhere); the left-edge "tick" is the idle spark climbing the beam (kept, settled 4 Dec).

**Review fixes:** a hold menu on an effect could get stuck at the end of the list; a failed shader could leave the effects half-made; glow buffers could point at freed memory after a refused save; "sure? tap" was armed by position, so it could carry over to the next item. All fixed, each with a check line where a check can see it.

**Defaults taken (not asked):** glow starts on the photo's own hue; zoom centre starts on the upper middle; four effects for now; adjust and looks open with "next drop" until α0.3.

**Not touched:** adjust, looks, dodge and burn (α0.3); halation, grain, light leak, bokeh, vignette, mono, directional light, glitch (α0.4).

## α0.1 · 4 Dec 2026 · the first build

**Asked:** layers, Screen and Lighten blends, a feathered mask and export, working on the iPhone; then on down the building blocks. The look in its own hologram style; letters as lights in the photo's colour.

**Before touching:** there was no build and no repo. The 26 Nov db and settled list were restored from that chat; the test kit was resupplied (40 pictures).

**Done:**
- The bench: the photo whole on its plate, the X emitter, the beam with shine outside it, the backlight, the idle spark, letters as lights in the photo's colour.
- Plates: up to four; + plate (several at once); select; drag to move, pinch to size; hold for up, down, hide/show, remove; rename.
- Blends: all 17 (normal, darken, multiply, colour burn, lighten, screen, colour dodge, add, overlay, soft light, hard light, difference, exclusion, hue, saturation, colour, luminosity) on a dial, with opacity. The blend in use is lit in the middle; swipe to turn, tap a name you can see.
- The shutter on any plate: size, feather, invert; drag to move; hold to remove.
- Save: original, post 4:5, story 9:16 with a draggable guide; camera roll at full size (past 16.7 MP through the bundled encoder); instagram at 1080 wide; through the share sheet.
- The guide with the notes spot and a draw-time readout.

**Review fixes:** a hold menu on an effect could get stuck at the end of the list; a failed shader could leave the effects half-made; glow buffers could point at freed memory after a refused save; "sure? tap" was armed by position, so it could carry over to the next item. All fixed, each with a check line where a check can see it.

**Defaults taken (not asked):** new plates start as screen; plates are named plate 1, plate 2 (rename by holding); the camera roll readout shows the real file size; four plates for α0.1.

**Not touched:** effects (RGB split and on), Adjust, Looks, compare; they need the effect picker and round 2 boards.

**The independent review** (an agent that did not build it) found seven things that would break on the phone and seven smaller ones. All fixed before shipping, each with its own line in the function check:
- the phone's out-of-memory errors are now caught, so a save that runs out of memory retries smaller instead of saving black; failed saves free their memory first;
- if iOS drops the graphics chip (memory pressure, the share sheet), the plates come back by themselves, no reload;
- a plate that passes through the base keeps its own move, size and blend; the base itself is always drawn as the frame;
- hide is no longer offered on the base (it did nothing);
- changing the ratio or the frame while a save is being made is refused, so the file is always the frame on screen;
- the release of a hold can no longer tap the button that appears under the finger;
- saved crops are pixel for pixel (no soft rows); the slow save steps show on screen; the save encoder uses about 8x less memory;
- turned sideways, HXA asks to be turned upright; pinching outside the photo no longer zooms the page; the save frame has no dead zone at the edges; a 48 MP photo saves at 24 MP (a 24 MP photo saves whole).
