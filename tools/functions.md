# HXA α0.6 · every function

Made by tools/list_functions.py from the last runs. Do not write in it. Stand-in photos (tools/scripts/make_photos.py), 402 x 874, touch, software graphics.

## Every control, used

| # | What he presses | What it should do | Proof | Result |
|---|---|---|---|---|
| 1 | empty bench | shows tap the X, no plate | text visible | PASS |
| 2 | the home scene | a spotlight onto the split hologram, before a photo | 25580 lit samples | PASS |
| 3 | the home arrives, then waits in a quiet loop | running after load | running true | PASS |
| 4 | the home: lamp first, then the cone, then the hologram | lit grows: 0.25 s < 0.7 s < rest | 354 < 24352 < 26700 lit samples | PASS |
| 5 | X tap, no photo: photo picker | opens the iPhone photo picker | picker is the phone's own | NEEDS HIS HANDS |
| 6 | load base photo | the photo, whole, on the plate | canvas 374x665 ratio 0.562 vs photo 0.563, mean 42.7 | PASS |
| 7 | a photo lands | the home scene goes, the photo on black | home hidden true | PASS |
| 8 | a photo lands: the home stops moving | no loop behind the photo | running false | PASS |
| 9 | + layer (two at once) | adds both on top, screen | 3 plates, picture moved 148.6, mean 42.7 -> 116.9 | PASS |
| 10 | screen drops black | black around particles vanishes: the photo shows there unchanged | corner pixel 17,20,63, on the photo alone 17,20,63 | PASS |
| 11 | frame time, 3 plates, slider moving | under 35.7 ms (28 fps) on the phone | test machine (software graphics): median 19.5 ms, worst 23.8 ms; phone reads its own in the guide | NEEDS HIS HANDS |
| 12 | back to screen | the same picture as before | diff 0.00 | PASS |
| 13 | blend dial: tap a neighbour | that blend is chosen and moves to the middle | colour dodge | PASS |
| 14 | blend dial: swipe right | turns back towards the darker blends | screen | PASS |
| 15 | blend dial: the chosen blend | lit, centred | screen | PASS |
| 16 | opacity slider | plate fades, value follows | value opacity 20 %, picture moved 71.7 | PASS |
| 17 | tap a layer name | selects it | selected index 1 | PASS |
| 18 | hold a layer name | up / down and rename | up / down | PASS |
| 19 | hide (right side) | layer disappears from the picture | moved 44.3 | PASS |
| 20 | show | layer comes back | diff to before hide 0.00 | PASS |
| 21 | up | layer moves up the stack | photo,layer 3,layer 2 | PASS |
| 22 | down | layer moves down the stack | photo,layer 2,layer 3 | PASS |
| 23 | rename | the layer takes the new name | tendrils | PASS |
| 24 | drag on photo (layer selected) | moves that layer | move 0.107,0.045, picture moved 37.1 | PASS |
| 25 | pinch on photo (layer selected) | sizes that layer | scale 3.00 | PASS |
| 26 | hold the photo (bottom layer) | up only; no hide (the frame cannot be hidden or moved down) | up, hide rows 0 | PASS |
| 27 | a moved layer moved down to the bottom | it frames the photo: drawn unmoved and unsized | {"place":[1,1,0,0]} | PASS |
| 28 | base swap and back | the picture returns to what it was | diff 0.00 | PASS |
| 29 | graphics dropped and restored | the layers come back without a reload | plates 3, diff to just before the drop 0.00 | PASS |
| 30 | mask on a layer (first time) | adds an oval mask, shows it as dashed lines | mode mask, 2 lines, picture moved 71.7 | PASS |
| 31 | invert | the layer shows outside the oval instead | moved 70.1 | PASS |
| 32 | feather slider | edge softens, value in px | 180 px, 27687 pixels changed | PASS |
| 33 | size (dial) and its slider | oval grows or shrinks, value in % | 32 %, 29236 pixels changed | PASS |
| 34 | drag on photo (mask open) | moves the oval | centre 0.50,0.47 -> 0.42,0.53 | PASS |
| 35 | mask on / off | off: the layer shows everywhere, the oval kept; on: back as it was | off changed 23242 px ("mask off: layer 3 shows everywhere"), on again differs by 0 px | PASS |
| 36 | hold to compare | held: the picture without the mask; let go: with it again | held matches mask-off true, released matches mask-on true | PASS |
| 37 | the mask says what it is on | the hint names the layer and inside / outside | "layer 3 shows only outside the oval" | PASS |
| 38 | apply (mask open) | back to the layer, the mask stays | mode layers | PASS |
| 39 | cancel (mask open) | the mask goes back exactly as it was, and so does the picture | mask same true, picture differs by 0 px, mode layers | PASS |
| 40 | remove mask | asks once more, then removes it; picture as before | asked 1, mask null, diff to before 0.00 | PASS |
| 41 | effects (none yet) | says so: pick an effect | pick an effect | PASS |
| 42 | the picks | every effect as its own preview of the picture with it | 15 picks, 15 different previews | PASS |
| 43 | tap each pick, then cancel | the effect is tried on the picture (defaults, % of pixels); cancel puts the picture back exactly | rgbsplit 83.4%, glow 46.9%, zoom 69.9%, motion 87.3%, fade 90.0%, vibrance 82.0%, sharpen 0.2%, halation 95.5%, grain 68.5%, leak 60.1%, bokeh 85.6%, vignette 71.1%, mono 93.2%, rays 96.2%, glitch 84.7%; after cancels 0 px differ, 0 in the stack | PASS |
| 44 | leave while trying | the trial is thrown away (only apply keeps it) | 0 in the stack, trial null | PASS |
| 45 | an effect option (glow range) on the dial + slider | the value and the picture follow | 353°, moved 84.0 | PASS |
| 46 | apply | the tried effect becomes a line in the history, its pick wears the number, the picture does not move | 1 line, number 1, moved 0.00 | PASS |
| 47 | undo, then redo | undo: the picture without it; redo: the same picture again | undo differs from no effects by 0.00 (at 0), redo by 0.00 | PASS |
| 48 | zoom blur: drag on the photo | moves the centre (a ring shows it) | ring 1, 0.50,0.45 -> 0.61,0.39 | PASS |
| 49 | mask on an effect being tried | the effect shows only inside the oval | mask/effect, moved 9.9 | PASS |
| 50 | apply the mask, then the effect | the line keeps its mask | glow,zoom+mask | PASS |
| 51 | effects in the saved file | the full-size render carries the effects | mean red 187.4 with / without 140.4 | PASS |
| 52 | the saved file matches the screen | same picture, same way up, effects and masks where they were | mean difference 0.46 (turned over it would be 53.2) | PASS |
| 53 | draw time with glow + zoom blur | his phone: 28 fps or more, read in the guide | test machine (software graphics) 18 ms | NEEDS HIS HANDS |
| 54 | every word whole, every hint inside the beam | no word cut off, no hint past the beam edges | layers #0, effects #0, trying #0, mask #0, save #0 | PASS |
| 55 | X tap (photo loaded) | closes the beam; the photo does not change | 0 rows left, photo diff 0.00 | PASS |
| 56 | the four sections around the X | each opens its section, its word lit | adjust: adjust/adjust, looks: looks/looks, effects: effects/effects, layers: layers/layers | PASS |
| 57 | swipe the deck down, then up from the X | down: the deck, its glass and its light go back into the X, nothing over the photo; up: it comes back | down closed/0 controls, up layers | PASS |
| 58 | the deck holds every control | nothing above the deck: the rest of the photo stays clear | 0 above the deck | PASS |
| 59 | the deck is light only | drawn as screen over the photo: it can add light, never dim | screen | PASS |
| 60 | photo never dimmed | photo pixels identical with tools open and closed | diff 0.000 (canvas at 14,86,374,665) | PASS |
| 61 | H · X · A | a faint H and A either side of the X, in the gaps with room, never lit, not a control | HA, room H 20/19 px, A 19/16 px, touch none/none | PASS |
| 62 | the icon | its hologram (H · X · A) in the middle of the square | centre 49.6 %, 49.9 % (13461 lit pixels) | PASS |
| 63 | save | opens save in the beam, post guide on the photo | 1 guide, readout "1080 × 1350 · jpeg" | PASS |
| 64 | story / original | story 9:16, original the photo's own ratio, no guide on original | story "1080 × 1920 · jpeg", original "1080 × 1920 · jpeg", guide 0 | PASS |
| 65 | drag the frame guide | moves where the post frame sits | y 0.148 -> 0.239 (x 0.000 -> 0.000) | PASS |
| 66 | change the ratio while a save is being made | refused until the file is made | ratio stayed post | PASS |
| 67 | save: camera roll | a JPEG 1080 x 1350 with the stack in it | file 1080 x 1350, 288 KB | PASS |
| 68 | save: instagram | a JPEG 1080 x 1350 with the stack in it | file 1080 x 1350, 288 KB | PASS |
| 69 | share sheet | opens the iPhone share sheet (Save Image, Instagram) | the test browser has no share sheet; it downloads instead | NEEDS HIS HANDS |
| 70 | adjust | opens on a row of light · colour · detail · frame · retouch, light lit, its dial under it | light · colour · detail · frame · retouch · apply (lit light) | PASS |
| 71 | blend hints and adjust hints apart | colour and saturation keep their blend hints in layers; adjust has its own | takes this layer's colour | takes how vivid this layer is | more or less colour everywhere | PASS |
| 72 | every adjust slider (light, colour, detail) | each changes the picture, live, nothing to apply | exposure 99.6%, contrast 36.7%, highlights 23.0%, shadows 9.9%, whites 1.7%, blacks 3.6%, warmth 37.2%, tint 27.2%, saturation 30.5%, clarity 9.8%, texture 21.7%, dehaze 29.6%, noise 26.8% | PASS |
| 73 | a dot on what was changed | every option moved wears a dot on the dial | 6 dotted on light (6 moved) | PASS |
| 74 | reset | puts the option in use back | exposure 2.7 -> 0 | PASS |
| 75 | hold to compare | the picture without adjust while held, back when let go | held vs no adjust 0.00, released matches true | PASS |
| 76 | grading: shadows / midtones / highlights, colour, how much | each tone takes its own colour; both sliders change the picture | shadows: amount 23.0%, colour 27.7%; midtones: amount 55.6%, colour 45.3%; highlights: amount 2.7%, colour 0.4% | PASS |
| 77 | reset all | asks once more, then puts light, colour and detail back | asked 1, idle true, picture vs start 0.00 | PASS |
| 78 | dodge & burn: the photo above the deck | the whole photo stands above the deck, every corner reachable | photo bottom 558, deck top 580 | PASS |
| 79 | dodge: paint on the photo | paints light on where the finger goes; the dashed ring is the brush | there 174.8 -> 212.9, ring shown 1 | PASS |
| 80 | burn | paints light off where the finger goes | there 167.3 -> 138.7 | PASS |
| 81 | erase | rubs out what was painted | there 212.9 -> 190.1 (unpainted 174.8) | PASS |
| 82 | size / strength | switch what the slider moves | strength 30 % -> strength 90 %; size 64 px -> size 38 px | PASS |
| 83 | clear | asks once more, then every stroke is gone | no strokes true, picture vs unpainted 0.00 | PASS |
| 84 | frame | the whole photo above the deck, the crop dashed on it with a thirds grid | photo bottom 558 / deck 580, crop lines 1, shape 0.749 vs 0.750 | PASS |
| 85 | crop shape: 1:1 | the crop becomes square | 1200 × 1200 | PASS |
| 86 | crop shape: free / original / 4:5 / 9:16 | each sets its shape (free and original start as the photo) | free 0.750, original 0.750, 4:5 0.800, 9:16 0.563 | PASS |
| 87 | drag a crop corner, then its middle | the corner sizes the crop from the opposite corner; the middle moves it | w 1.00 -> 0.89, x 0.107 -> 0.053 | PASS |
| 88 | straighten | levels the photo; the crop zooms in so no black corner shows | angle 10.8°, crop holds only picture true, crop width 0.812, 85% of pixels moved | PASS |
| 89 | straighten back to level | the crop grows back to the whole photo | angle 0°, crop 1.000 × 1.000 | PASS |
| 90 | rotate ↻ | a quarter turn: the photo stands on its side | shape 0.750 -> 1.333, turn 1 | PASS |
| 91 | flip a levelled photo | the mirror keeps it level: the level turns the other way | 10.8° -> -10.8° | PASS |
| 92 | flip ⇋ | mirrors it left to right | mirrored true, 92% of pixels moved | PASS |
| 93 | leave the frame | the crop is what shows | shown 1.331, crop 1.333 | PASS |
| 94 | the saved file matches the screen (frame + adjust) | cropped, levelled, turned, mirrored and adjusted the same, same way up | mean difference 1.31 (turned over 61.4) | PASS |
| 95 | save with changes waiting | asks: apply and save, save without, stay; apply and save opens the save | apply and save · save without · stay; save | PASS |
| 96 | save after framing | the save starts from the framed picture (its post / story guide sits on the crop) | post 779 × 974 from a 1299 × 974 crop | PASS |
| 97 | reset frame | asks once more, then the photo as it came | as it came true | PASS |
| 98 | adjust reads whole | every word whole, every hint inside the beam, every control inside the deck, in every adjust state | 20 states clean | PASS |
| 99 | looks | a pick for every look (your photo with it), + save yours at the end | none, neon, film, silver, dusk, mono, THEE, + save yours; 7 distinct previews | PASS |
| 100 | tap a look | tried on the picture; apply and cancel right there | picture moved 28.9; apply neon · cancel | PASS |
| 101 | strength | turns the look down to nothing and back up | 0 % vs before 0.06, 100 % vs before 28.6 | PASS |
| 102 | tap another look | the trial swaps to it | apply mono, picture moved 42.1 | PASS |
| 103 | cancel | everything back exactly as it was | picture same true, settings same true | PASS |
| 104 | leave while trying | the look is thrown away | trial null, picture same true | PASS |
| 105 | apply | the look is a line in the history: its adjust and its effects | effects rgbsplit, contrast 12, trial null | PASS |
| 106 | + save yours | what you have now becomes a look of your own, first on the strip, kept on this phone | yours 1 (kept), first pick yours 1, "saved as yours 1" | PASS |
| 107 | rename one of yours | names it | mine | PASS |
| 108 | yours stay on this phone | saved in this browser, read back when HXA opens | stored: mine | PASS |
| 109 | hold one of yours: remove | hold shows rename and remove; remove asks once more | rename · remove; 0 left | PASS |
| 110 | looks reads whole | every word whole, every hint inside, every control inside the deck | 3 states clean | PASS |
| 111 | a wide photo (16:9) | sits in the middle of the room, whole, with the deck clear of it (or nearly) | layers 0% under the deck, effects 0% under the deck, adjust 0% under the deck, looks 0% under the deck | PASS |
| 112 | every option of the eight new effects | each slider changes the picture (share of pixels changed between its low and high end) | halation.amount 45.1%, halation.size 27.9%, halation.threshold 74.8%, grain.amount 89.5%, grain.size 79.8%, grain.colour 99.8%, leak.colour 79.4%, leak.edge 91.1%, leak.spread 96.4%, leak.strength 62.8%, bokeh.blur 6.8%, bokeh.discs 1.2%, vignette.amount 76.1%, vignette.size 100.0%, vignette.soft 85.2%, mono.amount 94.2%, mono.contrast 93.2%, mono.tint 100.0%, mono.tone 99.4%, rays.length 85.4%, rays.strength 65.6%, rays.threshold 83.6%, rays.colour 68.0%, glitch.bands 30.7%, glitch.shift 26.7%, glitch.tears 58.8%, glitch.scanlines 81.4% | PASS |
| 113 | glitch: reroll | a new random glitch, the same settings | seed 4391 -> 9815, 44% of pixels moved | PASS |
| 114 | bokeh: the oval stays sharp | opens with its mask on and inverted | mask [true,true]; row apply bokeh · cancel | PASS |
| 115 | vignette / light rays: drag the centre | a ring on the photo; dragging it moves the effect | vignette: ring 1, centre 0.50,0.50 -> 0.63,0.42, 75% moved; rays: ring 1, centre 0.50,0.45 -> 0.63,0.37, 39% moved | PASS |
| 116 | the saved file matches the screen (glitch, grain, halation, vignette) | the same picture, the same way up, the same glitch roll | mean difference 0.97 (turned over 37.6) | PASS |
| 117 | the new effects read whole | every word whole, every hint inside, every control inside the deck | 8 states clean | PASS |
| 118 | hold X | opens the guide at its page list | guide true, 39 pages | PASS |
| 119 | a guide page | what it is, how to use it, why it is here | zoom blur: what it is / how to use it / why it is here | PASS |
| 120 | next page | the next part | motion blur | PASS |
| 121 | notes | kept on the phone | stored "test note" | PASS |
| 122 | copy notes | notes on the clipboard | clipboard "test note" | PASS |
| 123 | close guide | back to the bench |  | PASS |
| 124 | guide (top of the screen) | opens the guide too | guide true | PASS |
| 125 | back (save open) | closes the beam | mode closed | PASS |
| 126 | back twice (all closed) | start over?, then an empty bench | "start over?", 0 plates, empty true | PASS |
| 127 | all 17 blends (two colour photos) | each draws its own picture | all distinct | PASS |
| 128 | save past the canvas limit (24 MP) | full size through the bundled encoder | 6000 x 4000 in 4.5 s on the test machine | PASS |
| 129 | phone turned sideways | asks to turn it upright | note shown true | PASS |
| 130 | page errors | zero | none | PASS |

## Retouch: stamp, blemish fix, smooth, reshape, with real fingers

| What is proven | Result |
|---|---|
| retouch: the whole photo above the deck | PASS |
| stamp asks for its source first | PASS |
| the first tap picks the source, paints nothing, and a cross shows it | PASS |
| stamp: changes the picture under the finger | PASS |
| stamp: outside the brush not one pixel changes (full size) | PASS |
| stamp: undo at the top takes the stroke back, exactly | PASS |
| stamp: redo brings it back, exactly | PASS |
| blemish fix: changes the picture under the finger | PASS |
| blemish fix: outside the brush not one pixel changes (full size) | PASS |
| blemish fix: undo at the top takes the stroke back, exactly | PASS |
| blemish fix: redo brings it back, exactly | PASS |
| smooth: changes the picture under the finger | PASS |
| smooth: outside the brush not one pixel changes (full size) | PASS |
| smooth: undo at the top takes the stroke back, exactly | PASS |
| smooth: redo brings it back, exactly | PASS |
| push: changes the picture under the finger | PASS |
| push: outside the brush not one pixel changes (full size) | PASS |
| push: undo at the top takes the stroke back, exactly | PASS |
| push: redo brings it back, exactly | PASS |
| enlarge: changes the picture under the finger | PASS |
| enlarge: outside the brush not one pixel changes (full size) | PASS |
| enlarge: undo at the top takes the stroke back, exactly | PASS |
| enlarge: redo brings it back, exactly | PASS |
| reduce: changes the picture under the finger | PASS |
| reduce: outside the brush not one pixel changes (full size) | PASS |
| reduce: undo at the top takes the stroke back, exactly | PASS |
| reduce: redo brings it back, exactly | PASS |
| no page errors | PASS |
| restore puts a reshaped part back | PASS |
| blemish fix lands where the finger lifts, the ring shows while aiming | PASS |
| blemish fix: a pinch zooms and leaves no mark | PASS |
| smooth: a pinch zooms and leaves no mark | PASS |
| reshape: a pinch zooms and leaves no mark | PASS |
| stamp: a pinch zooms and leaves no mark | PASS |
| no page errors | PASS |
| zoomed in: the brush paints where the finger is | PASS |
| turned, mirrored, cropped and levelled: the brush paints where the finger is | PASS |
| tipped by perspective: the brush paints where the finger is | PASS |
| painting on a reshaped part lands under the finger | PASS |
| light first, applied out of order: the painted light stays where he saw it | PASS |
| reshape first, applied out of order: the painted light stays where he saw it | PASS |
| undo counts the strokes while retouching | PASS |
| a dot on every tool used | PASS |
| apply: one line, the same picture, the pass empty | PASS |
| undo takes the whole pass back, exactly | PASS |
| redo: the same picture | PASS |
| effects on top come and go over it | PASS |
| leaving adjust drops the pass, and says how to get it back | PASS |
| redo in retouch brings it back | PASS |
| clear asks, then takes every stroke | PASS |
| and one redo brings them all back | PASS |
| save asks about it | PASS |
| apply and save keeps it | PASS |
| hold to compare: without the strokes, then back | PASS |
| no page errors | PASS |
| uneven.png: every tool is in the save as on the screen | PASS |
| landscape_4x3.jpg: the save is as near to the screen inside a stroke as a save can be | PASS |
| tall_9x16.jpg: the save is as near to the screen inside a stroke as a save can be | PASS |
| wide_16x9.jpg: the save is as near to the screen inside a stroke as a save can be | PASS |
| 0e5a97a9-image.jpg: every tool is in the save as on the screen | PASS |
| a pinch or a second finger keeps what waits for redo | PASS |
| a pass set aside survives a pinch | PASS |
| and an undo in the history | PASS |
| a stroke taken back is gone from the picture too, and no ring stays | PASS |
| a long hold stays when a second finger lands, and stops there | PASS |
| a long stroke stays, and the top counts it | PASS |
| a pinch does not move the source | PASS |
| with the deck hidden undo and redo still go both ways | PASS |
| a touch the phone takes back leaves no mark | PASS |
| Escape in the middle of an aim: the pass is set aside whole, nothing lands | PASS |
| no page errors | PASS |
| light painted over a waiting reshape lands under the finger, exposure waiting too | PASS |
| undo and redo of the reshape under it: the same picture | PASS |
| light painted over a waiting reshape lands under the finger | PASS |
| undo and redo of the reshape under it: the same picture | PASS |
| a damaged or newer pass: what can be read comes back, the rest is left out | PASS |
| a reload in the middle of a pass: the pass, the source and the line come back, every pixel | PASS |
| and undo still goes stroke by stroke | PASS |
| the graphics chip dropped and back: the same picture | PASS |
| no page errors | PASS |
| another photo at the bottom: retouch made on the old one goes | PASS |
| start over: a clean pass | PASS |
| the photo's own edges stay where they are under a push | PASS |
| blemish fix in the corners and at both sizes | PASS |
| one_px.jpg: nothing breaks | PASS |
| tiny.jpg: nothing breaks | PASS |
| panorama.jpg: nothing breaks | PASS |
| tall_panorama.jpg: nothing breaks | PASS |
| transparent.png: nothing breaks | PASS |
| grey16.png: nothing breaks | PASS |
| a black photo: retouch adds no light and no stain | PASS |
| a white photo: retouch adds no light and no stain | PASS |
| home screen (874): every word whole, nothing over anything | PASS |
| home screen: the height changes in the middle of a stroke: the stroke stays, nothing breaks | PASS |
| chrome, no row (790): every word whole, nothing over anything | PASS |
| chrome, no row: the height changes in the middle of a stroke: the stroke stays, nothing breaks | PASS |
| chrome with its row (708): every word whole, nothing over anything | PASS |
| chrome with its row: the height changes in the middle of a stroke: the stroke stays, nothing breaks | PASS |
| undo at 40 retouch steps of three strokes: under a second on the test machine | PASS |
| forty steps keep a few kilobytes | PASS |
| the grids kept never pass sixteen | PASS |
| smooth under a moving finger: the last move costs no more than the first ones, and the picture is the one worked out whole | PASS |

## What the health check of 22 December and the cold review found

| What is proven | Result |
|---|---|
| a browser without WebGL2 says so, readable, without the retired word | PASS |
| Tab reaches the dial and the slider | PASS |
| the arrows turn the dial, and the keyboard stays on it | PASS |
| the arrows move the slider | PASS |
| a screen reader hears what is shown | PASS |
| the guide takes the keyboard and Escape closes it | PASS |
| Escape steps back like back | PASS |
| a file that is no picture is named, in a place of its own | PASS |
| one bad file among good ones: the good ones land | PASS |
| the message leaves by itself | PASS |
| a see-through picture at the bottom says what happens | PASS |
| yours, storage full: it says it was not kept | PASS |
| yours with nothing done: nothing to save | PASS |
| yours, storage refused: it says it was not kept | PASS |
| yours with nothing done: nothing to save | PASS |
| two tabs: both looks are kept, and each tab sees both | PASS |
| a damaged look: the rest of the looks still show | PASS |
| a store that cannot be read is set aside | PASS |
| reset all takes the painted light too | PASS |
| everything rubbed out is nothing waiting | PASS |
| eight painted steps applied: each the picture he painted | PASS |
| undo through them: every picture exact | PASS |
| redo through them: every picture exact | PASS |
| a painted step costs kilobytes, and no more than sixteen stay on the chip | PASS |
| a look from before looks had marks: remove works the first time | PASS |
| twelve of yours: it says so, and the look being tried is still being tried | PASS |
| eighteen painted steps: the effects strip paints them once, not once a pick | PASS |
| sideways and back: everything is the size it was | PASS |
| a wide window on a computer says what to do | PASS |
| every word of the deck reads at 4.5 to 1 over white_tall.jpg | PASS |
| every word of the deck reads at 4.5 to 1 over grey_tall.jpg | PASS |
| every word of the deck reads at 4.5 to 1 over tall_9x16.jpg | PASS |
| rotate: the crop turns with the photo | PASS |
| four quarter turns: the crop he drew | PASS |
| and nothing is waiting after it | PASS |
| 9:16 turned twice is as big as it was | PASS |
| a chosen shape stays that shape when turned | PASS |
| 48 megapixels: the size shown is the size of the file | PASS |
| the picture changed while the file was made: the old file is thrown away | PASS |
| the sixth layer is chosen in view | PASS |
| every file is asked for by this version, so a phone never mixes two builds | PASS |
| the guide fits the app: mask, zoom, perspective, where the photo is, the version and its patches | PASS |

## Kept work: reload, full, refused, two tabs, unreadable

| What is proven | Result |
|---|---|
| three layers, five steps, one undone: the same bench after a reload | PASS |
| and the same picture, every pixel | PASS |
| the undone step is still there to redo | PASS |
| no page errors | PASS |
| the full-size save works from the photo that came back | PASS |
| an effect being tried comes back being tried | PASS |
| and cancel throws it away | PASS |
| adjust's waiting changes and strokes come back waiting | PASS |
| a look being tried comes back being tried | PASS |
| a mask not applied yet is not there after a reload, its layer is | PASS |
| reloaded the moment after apply, three times: nothing lost | PASS |
| no room: it says so where he looks, and names the way out | PASS |
| room again: it is kept after all | PASS |
| a browser that keeps nothing: said once a photo is on the bench | PASS |
| and everything else still works | PASS |
| a second tab opens an empty bench, not a copy of the first | PASS |
| each tab gets its own bench back | PASS |
| both closed: the newest bench opens | PASS |
| a kept photo that cannot be read: said, and the bench is empty | PASS |
| the unreadable one is set aside, not written over | PASS |
| and the new photo is the one that comes back | PASS |
| start over: the photo is off the device too, and the bench opens empty | PASS |
| a 48 megapixel photo comes back | PASS |
| a browser that refuses everything: the X still opens the picker | PASS |
| and a photo loads | PASS |
| a store that never answers: HXA starts without it | PASS |
| reloaded at once, then again untouched: the newest step is still there | PASS |
| a photo that closed HXA twice while opening is set aside, and HXA opens | PASS |
| the next photo is kept as ever | PASS |
| start over, reloaded the same moment: the photo does not return | PASS |

## One history: trials, looks, zoom, perspective, the save question

| What is proven | Result |
|---|---|
| groups keep waiting changes | PASS |
| dots on the groups that wait | PASS |
| leaving adjust drops them | PASS |
| adjust apply: same picture, one line, slider back at rest | PASS |
| apply goes dim with nothing waiting | PASS |
| undo: the picture before | PASS |
| redo: the same picture again | PASS |
| tried effect stays on with the deck hidden (X) | PASS |
| the deck comes back to the trial | PASS |
| swipe down hides it, trial kept | PASS |
| swipe up brings it back | PASS |
| finger slides down off the slider: deck stays, value follows | PASS |
| finger slides up off the slider: same | PASS |
| save asks while trying | PASS |
| stay keeps everything | PASS |
| save without: trial gone, save open | PASS |
| save asks with the deck hidden too | PASS |
| apply and save: a line, save open | PASS |
| mask over a trial: apply and save keeps both | PASS |
| adjust in two groups: apply and save = two lines | PASS |
| a look changes the picture and wipes nothing | PASS |
| none: the picture without a look | PASS |
| cancel none: the applied look is back | PASS |
| a tried look stays with the deck hidden | PASS |
| back throws it away | PASS |
| + save yours keeps the steps in order | PASS |
| pinch zooms in | PASS |
| tap the readout: whole again | PASS |
| double tap: whole again | PASS |
| zoom stops at 800 % | PASS |
| vertical tips the picture, crop holds only picture | PASS |
| horizontal tips the picture, crop holds only picture | PASS |
| undo takes the frame back | PASS |
| redo brings it back | PASS |
| the same effect again starts where it was | PASS |
| a new line after two undos: redo 0 | PASS |
| six layers, no cap | PASS |
| remove a layer asks once | PASS |
| back asks start over? | PASS |
| it lets go after 3 s | PASS |
| back twice: empty bench | PASS |
| no page errors | PASS |

## The same pictures as the build before

| What is proven | Result |
|---|---|
| 98 pictures, the same steps on both builds: every pixel the same | PASS |

**343 pass, 4 need his hands, 0 fail.**
