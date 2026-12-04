/* HXA · db
 * The locked numbers the build reads. The full record (rulings, dates, the why) is db.json;
 * every count and contract below is used by the code, so the two cannot drift apart.
 */
window.HXA = window.HXA || {};

HXA.DB = {
  version: 'α0.1',
  stage: { width: 402, height: 874 },
  // the X, measured from the bottom of the screen; the beam and every row hang off it
  x: { fromBottom: 58 },
  // rows in the beam, measured down from the plate's bottom edge
  rows: { params: 22, slider: 56, value: 68, list: [62, 106, 150, 194] },
  plateGap: 260, // from the X up to the plate's bottom edge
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
  // α0.1: four plate rows fit the beam; more plates wait for the plate column design (round 2)
  limits: { plates: 4, workLongEdge: 2048, canvasPixels: 16777216, saveFramePixels: 25000000 },
  shutter: { cx: 0.5, cy: 0.47, size: 0.42, aspect: 1.45, featherAt1080: 60, params: ['size', 'feather', 'invert'] },
  ratios: { original: null, post: [4, 5], story: [9, 16] },
  instagram: { post: [1080, 1350], story: [1080, 1920] },
  jpegQuality: 0.95,
  beamCool: [143, 214, 255],
  holdMs: 450
};
