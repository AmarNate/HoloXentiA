# HXA · function list (α0.1, run 4 Dec 2026 on the test machine: Chromium, 402x874 at 3x, touch, software graphics)

| # | What he presses | What it should do | Proof | Result |
|---|---|---|---|---|
| 1 | empty bench | shows tap the X, no plate | text visible | PASS |
| 2 | X tap, no photo: photo picker | opens the iPhone photo picker | picker is the phone's own | NEEDS HIS HANDS |
| 3 | load base photo | the photo, whole, on the plate | canvas 854x1518 ratio 0.563 vs photo 0.563, mean 24.4 | PASS |
| 4 | + plate (two at once) | adds both on top, screen | 3 plates, picture moved 22.3, mean 24.4 -> 35.5 | PASS |
| 5 | screen drops black | black around particles vanishes | corner pixel 16,16,16 | PASS |
| 6 | frame time, 3 plates, slider moving | under 35.7 ms (28 fps) on the phone | test machine (software graphics): median 88.3 ms, worst 89.7 ms; phone reads its own in the guide | NEEDS HIS HANDS |
| 7 | back to screen | the same picture as before | diff 0.00 | PASS |
| 8 | blend dial: tap a neighbour | that blend is chosen and moves to the middle | colour dodge | PASS |
| 9 | blend dial: swipe right | turns back towards the darker blends | screen | PASS |
| 10 | blend dial: the chosen blend | lit, centred | screen | PASS |
| 11 | opacity slider | plate fades, value follows | value 20, picture moved 2.8 | PASS |
| 12 | tap a plate name | selects it | selected index 1 | PASS |
| 13 | hold a plate name | up / down / hide / remove | up / down / hide / remove | PASS |
| 14 | hide | plate disappears from the picture | moved 18.7 | PASS |
| 15 | show | plate comes back | diff to before hide 0.00 | PASS |
| 16 | up | plate moves up the stack | plate 1,plate 3,plate 2 | PASS |
| 17 | down | plate moves down the stack | plate 1,plate 2,plate 3 | PASS |
| 18 | rename | the plate takes the new name | tendrils | PASS |
| 19 | drag on photo (plate selected) | moves that plate | move 0.141,0.059, picture moved 1.6 | PASS |
| 20 | pinch on photo (plate selected) | sizes that plate | scale 3.00 | PASS |
| 21 | hold the base plate | up / remove only (the base cannot be hidden or moved down) | up / remove | PASS |
| 22 | a moved plate moved down to base | it frames the photo: drawn unmoved and unsized | {"place":[1,1,0,0]} | PASS |
| 23 | base swap and back | the picture returns to what it was | diff 0.00 | PASS |
| 24 | graphics dropped and restored | the plates come back without a reload | plates 3, diff to just before the drop 0.00 | PASS |
| 25 | shutter (open, first time) | adds a shutter, shows it as dashed lines | mode shutter, 2 lines, picture moved 3.0 | PASS |
| 26 | invert | plate lands outside the shape instead | moved 2.9 | PASS |
| 27 | feather slider | edge softens, value in px | 180 px, 7053 pixels changed | PASS |
| 28 | size slider | shape grows or shrinks, value in % | 32 %, 7738 pixels changed | PASS |
| 29 | drag on photo (shutter open) | moves the shutter | centre 0.50,0.47 -> 0.39,0.55 | PASS |
| 30 | plate name on the right (shutter open) | back to the plate | mode plates | PASS |
| 31 | tap a plate with no shutter (shutter open) | selects it, back to its plate rows | mode plates | PASS |
| 32 | hold shutter | removes it, picture as before | shutter null, diff to before 0.00 | PASS |
| 33 | X tap (photo loaded) | closes the beam; the photo does not change | 0 rows left, photo diff 0.00 | PASS |
| 34 | plates glyph tap | opens the plates | mode plates | PASS |
| 35 | nothing covers the photo | no control box on the photo, in plates mode | 0 overlapping | PASS |
| 36 | photo never dimmed | photo pixels identical with tools open and closed | diff 0.000 (canvas at 59,50,285,506) | PASS |
| 37 | save | opens export in the beam, post guide on the photo | 1 guide, readout "1206 × 1508 · jpeg" | PASS |
| 38 | story / original | story 9:16, original the photo's own ratio, no guide on original | story "1206 × 2144 · jpeg", original "1206 × 2144 · jpeg", guide 0 | PASS |
| 39 | drag the frame guide | moves where the post frame sits | y 0.148 -> 0.267 (x 0.000 -> 0.000) | PASS |
| 40 | change the ratio while a save is being made | refused until the file is made | ratio stayed post | PASS |
| 41 | save: camera roll | a JPEG 1206 x 1508 with the stack in it | file 1206 x 1508, 469 KB | PASS |
| 42 | save: instagram | a JPEG 1080 x 1350 with the stack in it | file 1080 x 1350, 387 KB | PASS |
| 43 | share sheet | opens the iPhone share sheet (Save Image, Instagram) | the test browser has no share sheet; it downloads instead | NEEDS HIS HANDS |
| 44 | hold X | opens the guide | guide true | PASS |
| 45 | notes | kept on the phone | stored "test note" | PASS |
| 46 | copy notes | notes on the clipboard | clipboard "test note" | PASS |
| 47 | close guide | back to the bench |  | PASS |
| 48 | back (export open) | closes the beam | mode closed | PASS |
| 49 | back twice (all closed) | start over?, then an empty bench | "start over?", 0 plates, empty true | PASS |
| 50 | all 17 blends (two colour photos) | each draws its own picture | all distinct | PASS |
| 51 | save past the canvas limit (24 MP) | full size through the bundled encoder | 6000 x 4000 in 2.3 s on the test machine | PASS |
| 52 | phone turned sideways | asks to turn it upright | note shown true | PASS |
| 53 | page errors | zero | none | PASS |

Totals: 50 PASS · 0 FAIL · 3 NEEDS HIS HANDS
