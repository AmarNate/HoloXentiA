/* HXA · db
 * The locked numbers, and the only copy of them: every count and contract below is read by the code, so the record
 * and the build cannot drift apart. The rulings behind them, with dates, are in tools/settled.md.
 */
window.HXA = window.HXA || {};

HXA.DB = {
  version: 'α0.6',
  tell: 'innate.app.builds@gmail.com', // where notes go (his address for the apps); empty hides the send word
  maker: 'InNate Corporus',
  // what each version brought, newest first (the guide's page "what changed"; the full record is CHANGELOG.md)
  patches: [
    [
      'α0.6',
      '23 December 2026',
      [
        'retouch, the fifth group in adjust: stamp, blemish fix, smooth and reshape, worked with your finger on the photo.',
        'While you retouch, undo and redo at the top go stroke by stroke. apply keeps the whole pass as one line.',
        'Leave adjust without apply and your strokes are not gone: redo in retouch brings them back.',
        'Your notes can be sent straight to InNate Corporus.',
        'New pages here: retouch, and one for each of its tools.'
      ]
    ],
    [
      'α0.5.1',
      '23 December 2026',
      [
        'Your photo and every step survive a reload, a closed app and a locked phone. What you were trying comes back too.',
        'Dodge & burn no longer fills the phone\u2019s memory: paint and apply as many times as you like.',
        'Turn the phone sideways and back, and everything is the size it was.',
        'Hints and unlit words read on a bright photo.',
        'rotate keeps the crop you drew. reset all takes the painted light away too.',
        'The save shows its real size before you tap, and never hands over an older picture.',
        'A picture that cannot be opened is named, and the others still land.',
        'A look that could not be kept says so. Two open tabs no longer wipe each other\u2019s looks.',
        'Sliders and dials work from a keyboard.',
        'New pages here: zoom, where your photo is kept, and this one.'
      ]
    ],
    [
      'α0.5',
      '22 December 2026',
      [
        'undo and redo: everything you apply is a line in your history, in your order.',
        'Zoom with two fingers, up to 800 %. Perspective: vertical and horizontal, in frame.',
        'adjust is applied group by group. A look lies on top of everything and never wipes your effects; none takes it off.',
        'Save asks first when something is still being tried.',
        'No limit on layers or effects.'
      ]
    ],
    [
      'α0.4.1',
      '7 December 2026',
      ['The home moves: the lamp, the cone, the hologram.', 'Hiding the deck never throws away what you are trying.']
    ],
    [
      'α0.4',
      '5 December 2026',
      [
        'Eight new effects: halation, grain, light leak, bokeh, vignette, mono, light rays and glitch.',
        'An effect is tried first and kept by apply.'
      ]
    ],
    ['α0.3', '5 December 2026', ['adjust: light, colour, detail and frame. Dodge & burn, grading, looks, and looks of your own.']],
    ['α0.2', '4 December 2026', ['The first effects, the mask, and the deck cast up from the X.']],
    ['α0.1', '4 December 2026', ['Layers, seventeen blends, and the full-size save.']]
  ],
  stage: { width: 402 },
  // the X, measured from the bottom of the screen; the beam and every row hang off it
  x: { fromBottom: 58 },
  // rows in the beam, measured down from the plate's bottom edge
  // the deck: a wide, shallow hologram cast up from the X over the bottom of the photo (his mock-up, 4 Dec 2026);
  // rows are measured down from its top edge
  deck: { height: 196, picks: 74, groups: 40, bottomInset: 26, sideInset: 10, baseHalf: 110 },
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
  // saveFramePixels: the biggest stack a save draws (the iPhone's 24 MP photo fits whole; a 48 MP one is saved at 25 MP)
  limits: { yours: 12, workLongEdge: 2048, canvasPixels: 16777216, saveFramePixels: 25000000 },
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
    },
    // α0.4
    // halation: the film's red glow round bright edges (light bouncing back through the emulsion)
    halation: {
      p: [
        ['amount', 0, 200, 110, '%'],
        ['size', 4, 80, 24, 'px'],
        ['threshold', 30, 95, 48, '%']
      ]
    },
    grain: {
      p: [
        ['amount', 0, 100, 35, '%'],
        ['size', 1, 4, 1.4, 'x'],
        ['colour', 0, 100, 0, '%']
      ]
    },
    // light leak: drawn light coming in from an edge (no outside pictures)
    leak: {
      p: [
        ['colour', 0, 360, 22, 'hue'],
        ['edge', 0, 360, 135, 'deg'],
        ['spread', 10, 100, 55, '%'],
        ['strength', 0, 100, 65, '%']
      ]
    },
    // bokeh: lens blur with round light discs; it opens with its mask on, inverted, so the oval stays sharp
    bokeh: {
      p: [
        ['blur', 0, 60, 22, 'px'],
        ['discs', 0, 100, 60, '%']
      ],
      maskInside: true
    },
    vignette: {
      p: [
        ['amount', -100, 100, 55, '%'],
        ['size', 10, 100, 62, '%'],
        ['soft', 0, 100, 55, '%']
      ],
      centre: true
    },
    mono: {
      p: [
        ['amount', 0, 100, 100, '%'],
        ['contrast', -50, 50, 12, '%'],
        ['tint', 0, 360, 35, 'hue'],
        ['tone', 0, 100, 12, '%']
      ]
    },
    // light rays: light streaming from a point you drag, through whatever is bright
    rays: {
      p: [
        ['length', 0, 100, 55, '%'],
        ['strength', 0, 200, 100, '%'],
        ['threshold', 30, 95, 45, '%'],
        ['colour', 0, 360, 40, 'hue']
      ],
      centre: true
    },
    // glitch: sliced bands pushed sideways, colour tears along them, scanlines; the seed is rolled, never slid
    glitch: {
      p: [
        ['bands', 0, 100, 45, '%'],
        ['shift', 0, 120, 38, 'px'],
        ['tears', 0, 40, 10, 'px'],
        ['scanlines', 0, 100, 30, '%'],
        ['seed', 0, 9999, 1, 'seed']
      ]
    }
  },
  effectOrder: [
    'rgbsplit',
    'glow',
    'zoom',
    'motion',
    'fade',
    'vibrance',
    'sharpen',
    'halation',
    'grain',
    'leak',
    'bokeh',
    'vignette',
    'mono',
    'rays',
    'glitch'
  ],
  // the option a look's strength turns down to nothing, per effect (0 % strength = the effect's zero)
  strengthOf: {
    rgbsplit: 'distance',
    glow: 'strength',
    zoom: 'strength',
    motion: 'length',
    fade: 'amount',
    vibrance: 'amount',
    sharpen: 'amount',
    halation: 'amount',
    grain: 'amount',
    leak: 'strength',
    bokeh: 'blur',
    vignette: 'amount',
    mono: 'amount',
    rays: 'strength',
    glitch: ['shift', 'tears', 'scanlines']
  },

  // adjust (α0.3): live, no apply (his ruling, 5 Dec 2026: apply is for effects). p: [id, min, max, default, unit]
  // units: ev (stops) | x (a plain number, -100..100 unless said) | deg
  adjust: {
    groups: ['light', 'colour', 'detail', 'frame', 'retouch'],
    light: [
      ['exposure', -3, 3, 0, 'ev'],
      ['contrast', -100, 100, 0, 'x'],
      ['highlights', -100, 100, 0, 'x'],
      ['shadows', -100, 100, 0, 'x'],
      ['whites', -100, 100, 0, 'x'],
      ['blacks', -100, 100, 0, 'x'],
      ['dodge', 0, 0, 0, 'brush'] // dodge & burn: painted, not a slider
    ],
    colour: [
      ['warmth', -100, 100, 0, 'x'],
      ['tint', -100, 100, 0, 'x'],
      ['saturation', -100, 100, 0, 'x'],
      ['grading', 0, 0, 0, 'grade'] // three tones, each a hue and an amount
    ],
    detail: [
      ['clarity', -100, 100, 0, 'x'],
      ['texture', -100, 100, 0, 'x'],
      ['dehaze', -100, 100, 0, 'x'],
      ['noise', 0, 100, 0, 'x']
    ],
    frame: [
      ['crop', 0, 0, 0, 'crop'],
      ['straighten', -45, 45, 0, 'deg'],
      ['rotate', 0, 0, 0, 'turn'],
      ['flip', 0, 0, 0, 'turn'],
      // α0.5: perspective, Lightroom's names: vertical tips the picture's plane forward or back, horizontal turns it
      ['vertical', -100, 100, 0, 'x'],
      ['horizontal', -100, 100, 0, 'x']
    ],
    // α0.6: painted by finger; each tool's own sizes and strengths are in 'retouch' below
    retouch: [
      ['stamp', 0, 0, 0, 'retouch'],
      ['blemish', 0, 0, 0, 'retouch'],
      ['smooth', 0, 0, 0, 'retouch'],
      ['reshape', 0, 0, 0, 'retouch']
    ],
    perspective: 0.7, // how far a slider at its end tips the plane (the far edge shrinks to about a third)
    zoom: { max: 8, steps: [1, 1.5, 2, 3, 4, 6, 8] }, // α0.5: the view's zoom, and the sizes the picture is worked out at
    tones: ['shadows', 'midtones', 'highlights'],
    ratios: { free: null, original: 'photo', '1:1': [1, 1], '4:5': [4, 5], '9:16': [9, 16] },
    minCrop: 0.08 // the smallest crop side, frame units
  },
  // dodge & burn: a soft round brush on a mask that follows the photo; size in stage px on screen
  brush: { size: [8, 160, 64], strength: [5, 100, 30], stops: 1.5, maskLongEdge: 1024 },
  // retouch (α0.6). size: [min, max, start] in stage px on screen, strength in %; hard: the share of the brush that is
  // full before it fades to its edge
  retouch: {
    tools: {
      stamp: { size: [8, 160, 44], strength: [5, 100, 100], hard: 0.5 },
      blemish: { size: [8, 120, 28], strength: [5, 100, 100], hard: 0.72 },
      smooth: { size: [12, 200, 84], strength: [5, 100, 40], hard: 0.2 },
      reshape: { size: [24, 260, 140], strength: [5, 100, 50], hard: 0 }
    },
    modes: ['push', 'enlarge', 'reduce', 'restore'], // what reshape does under the finger
    grid: 512, // reshape's grid: points along the photo's long side
    growth: 0.05, // how much one touch enlarges or reduces at full strength (25 touches a second while held)
    restore: 0.3, // how much of a bend one touch of restore takes back at full strength
    soft: 720, // smooth's own copy of the picture: points along the short side
    reach: 15, // how far smooth looks for skin like it, in those points
    like: [0.11, 0.18] // how far apart in light, and in colour, two points may be and still be the same skin
  },

  // looks (α0.3): whole recipes, light, colour and effects, tried first like an effect; strength scales the recipe
  // a: adjust values (anything left out stays at its default); g: grading [tone, hue, amount]; fx: [id, {options}]
  looks: [
    [
      'neon',
      {
        a: { saturation: 25, contrast: 15 },
        g: [
          ['shadows', 240, 40],
          ['highlights', 310, 30]
        ],
        fx: [['glow', { strength: 80 }]]
      }
    ],
    ['film', { a: { warmth: 15, saturation: -20, contrast: -10 }, g: [['highlights', 35, 25]], fx: [['fade', {}]] }],
    ['silver', { a: { saturation: -65, contrast: 25, warmth: -20, clarity: 20 }, g: [['shadows', 220, 20]], fx: [] }],
    [
      'dusk',
      {
        a: { warmth: 35, blacks: 15, saturation: 5 },
        g: [
          ['shadows', 15, 25],
          ['highlights', 40, 35]
        ],
        fx: []
      }
    ],
    ['mono', { a: { saturation: -100, contrast: 35, clarity: 25, blacks: -10 }, g: [], fx: [] }],
    ['THEE', { a: { contrast: 12, saturation: 10 }, g: [], fx: [['rgbsplit', {}]] }]
  ],
  ratios: { original: null, post: [4, 5], story: [9, 16] },
  instagram: { post: [1080, 1350], story: [1080, 1920] },
  jpegQuality: 0.95,
  beamCool: [143, 214, 255],
  holdMs: 450
};
