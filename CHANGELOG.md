# HXA · changelog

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
