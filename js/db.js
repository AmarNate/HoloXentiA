/* HXA · db
 * The locked numbers the build reads. The full record (rulings, dates, the why) is db.json;
 * every count and contract below is used by the code, so the two cannot drift apart.
 */
window.HXA = window.HXA || {};

HXA.DB = {
  version: 'α0.2c',
  stage: { width: 402, height: 874 },
  // the X, measured from the bottom of the screen; the beam and every row hang off it
  x: { fromBottom: 58 },
  // rows in the beam, measured down from the plate's bottom edge
  // the deck: a wide, shallow hologram cast up from the X over the bottom of the photo (his mock-up, 4 Dec 2026);
  // rows are measured down from its top edge
  deck: { height: 196, picks: 74, bottomInset: 26, sideInset: 10, baseHalf: 110 },
  rows: { params: 14, slider: 44, value: 56, hint: 74, list: 98, actions: 124 },
  plateGap: 30, // from the X up to the photo's bottom edge: the photo takes the screen
  plateSide: 14, // the plate never comes closer than this to the screen's sides
  // the blends in the order the dial turns: darkening, lightening, contrast, difference, colour components
  blends: [
    'normal',
    'darken',
    'multiply',
    'colour burn',
    'lighten',
    'screen',
    'colour dodge',
    'add',
    'overlay',
    'soft light',
    'hard light',
    'difference',
    'exclusion',
    'hue',
    'saturation',
    'colour',
    'luminosity'
  ],
  // saveFramePixels: the biggest stack a save draws (the iPhone's 24 MP photo fits whole; a 48 MP one is saved at 24 MP)
  // four rows fit each edge of the beam: four layers, four effects for now
  limits: { plates: 4, effects: 4, workLongEdge: 2048, canvasPixels: 16777216, saveFramePixels: 25000000 },
  // the mask: an oval on the photo; the layer or effect it sits on lands only inside it (or only outside, inverted)
  shutter: { cx: 0.5, cy: 0.47, size: 0.42, aspect: 1.45, featherAt1080: 60 },
  // the four sections around the X; layers and effects sit nearest it (ruling 2026-12-04d), x on the 402 stage
  sections: [
    ['adjust', 34],
    ['layers', 118],
    ['effects', 284],
    ['looks', 368]
  ],
  // the effects of α0.2; every pixel number is at a 1080 px short side, scaled to the render
  // p: [id, min, max, default, unit]; unit: px | deg | % | hue | x (a plain number)
  effects: {
    rgbsplit: {
      p: [
        ['distance', 0, 60, 16, 'px'],
        ['direction', 0, 360, 0, 'deg']
      ]
    },
    glow: {
      p: [
        ['colour', 0, 360, 300, 'hue'],
        ['range', 10, 360, 90, 'deg'],
        ['strength', 0, 200, 140, '%'],
        ['size', 4, 160, 50, 'px']
      ]
    },
    zoom: {
      p: [
        ['strength', 0, 100, 35, '%'],
        ['clear', 0, 60, 18, '%']
      ],
      centre: true
    },
    fade: {
      p: [
        ['amount', 0, 100, 22, '%'],
        ['grey', 0, 60, 25, '%'],
        ['warmth', -30, 30, 10, 'x'],
        ['colour', 0, 100, 12, '%']
      ]
    },
    vibrance: { p: [['amount', -100, 100, 40, '%']] },
    motion: {
      p: [
        ['length', 0, 300, 40, 'px'],
        ['direction', 0, 360, 0, 'deg'],
        ['echoes', 0, 6, 2, 'x'],
        ['trail', 0, 100, 55, '%']
      ]
    },
    sharpen: {
      p: [
        ['amount', 0, 200, 60, '%'],
        ['radius', 5, 30, 10, 'x']
      ]
    }
  },
  effectOrder: ['rgbsplit', 'glow', 'zoom', 'motion', 'fade', 'vibrance', 'sharpen'],
  ratios: { original: null, post: [4, 5], story: [9, 16] },
  instagram: { post: [1080, 1350], story: [1080, 1920] },
  jpegQuality: 0.95,
  beamCool: [143, 214, 255],
  holdMs: 450
};
