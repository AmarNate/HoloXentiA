# HXA · function list (α0.1, run 4 Dec 2026 on the test machine: Chromium, 402x874 at 3x, touch, software graphics)

| # | What he presses | What it should do | Proof | Result |
|---|---|---|---|---|
| 1 | empty bench | shows tap the X, no plate | text visible | PASS |
| 2 | X tap, no photo: photo picker | opens the iPhone photo picker | picker is the phone's own | NEEDS HIS HANDS |
| 3 | load base photo | the photo, whole, on the plate | canvas 854x1518 ratio 0.563 vs photo 0.563, mean 24.4 | PASS |
| 4 | + plate (two at once) | adds both on top, screen | 3 plates, picture moved 22.3, mean 24.4 -> 35.5 | PASS |
| 5 | screen drops black | black around particles vanishes | corner pixel 16,16,16 | PASS |
| 6 | frame time, 3 plates, slider moving | under 35.7 ms (28 fps) on the phone | test machine (software graphics): median 85.9 ms, worst 87.1 ms; phone reads its own in the guide | NEEDS HIS HANDS |
| 7 | blend: normal | top plate covers what is under it | picture moved 67.1 | PASS |
| 8 | blend: lighten | brighter of the two | moved 66.2 from normal | PASS |
| 9 | blend: screen | back to screen, same picture as before | diff to first screen 0.00 | PASS |
| 10 | opacity slider | plate fades, value follows | value 20, picture moved 2.8 | PASS |
| 11 | tap a plate name | selects it | selected index 1 | PASS |
| 12 | hold a plate name | up / down / hide / remove | up / down / hide / remove | PASS |
| 13 | hide | plate disappears from the picture | moved 18.7 | PASS |
| 14 | show | plate comes back | diff to before hide 0.00 | PASS |
| 15 | up | plate moves up the stack | plate 1,plate 3,plate 2 | PASS |
| 16 | down | plate moves down the stack | plate 1,plate 2,plate 3 | PASS |
| 17 | rename | the plate takes the new name | tendrils | PASS |
| 18 | drag on photo (plate selected) | moves that plate | move 0.141,0.059, picture moved 1.6 | PASS |
| 19 | pinch on photo (plate selected) | sizes that plate | scale 3.00 | PASS |
| 20 | shutter (open, first time) | adds a shutter, shows it as dashed lines | mode shutter, 2 lines, picture moved 3.1 | PASS |
| 21 | invert | plate lands outside the shape instead | moved 3.1 | PASS |
| 22 | feather slider | edge softens, value in px | 180 px, 7083 pixels changed | PASS |
| 23 | size slider | shape grows or shrinks, value in % | 32 %, 7776 pixels changed | PASS |
| 24 | drag on photo (shutter open) | moves the shutter | centre 0.50,0.47 -> 0.39,0.55 | PASS |
| 25 | plate name on the right (shutter open) | back to the plate | mode plates | PASS |
| 26 | tap a plate with no shutter (shutter open) | selects it, back to its plate rows | mode plates | PASS |
| 27 | hold shutter | removes it, picture as before | shutter null, diff to before 0.00 | PASS |
| 28 | X tap (photo loaded) | closes the beam; the photo does not change | 0 rows left, photo diff 0.00 | PASS |
| 29 | plates glyph tap | opens the plates | mode plates | PASS |
| 30 | nothing covers the photo | no control box on the photo, in plates mode | 0 overlapping | PASS |
| 31 | photo never dimmed | photo pixels identical with tools open and closed | diff 0.000 (canvas at 59,50,285,506) | PASS |
| 32 | save | opens export in the beam, post guide on the photo | 1 guide, readout "1206 × 1508 · jpeg" | PASS |
| 33 | story / original | story 9:16, original the photo's own ratio, no guide on original | story "1206 × 2144 · jpeg", original "1206 × 2144 · jpeg", guide 0 | PASS |
| 34 | drag the frame guide | moves where the post frame sits | y 0.148 -> 0.267 (x 0.000 -> 0.000) | PASS |
| 35 | save: camera roll | a JPEG 1206 x 1508 with the stack in it | file 1206 x 1508, 434 KB | PASS |
| 36 | save: instagram | a JPEG 1080 x 1350 with the stack in it | file 1080 x 1350, 343 KB | PASS |
| 37 | share sheet | opens the iPhone share sheet (Save Image, Instagram) | the test browser has no share sheet; it downloads instead | NEEDS HIS HANDS |
| 38 | hold X | opens the guide | guide true | PASS |
| 39 | notes | kept on the phone | stored "test note" | PASS |
| 40 | copy notes | notes on the clipboard | clipboard "test note" | PASS |
| 41 | close guide | back to the bench |  | PASS |
| 42 | back (export open) | closes the beam | mode closed | PASS |
| 43 | back twice (all closed) | start over?, then an empty bench | "start over?", 0 plates, empty true | PASS |
| 44 | save past the canvas limit (27 MP) | full size through the bundled encoder | 6000 x 4500 in 3.0 s on the test machine | PASS |
| 45 | page errors | zero | none | PASS |

Totals: 42 PASS · 0 FAIL · 3 NEEDS HIS HANDS
