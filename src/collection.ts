// Metres, measured from the front of the shelf. Thicknesses include the covers.
export const shelfBooks = [
  // spine, height, depth, paper stock, lettering, imprint
  [0.024, 0.203, 0.127, '#d7c9a0', '#252525', 'WL'],
  [0.016, 0.204, 0.145, '#262635', '#f7a353', 'iskry'],
  [0.023, 0.204, 0.145, '#33243c', '#edc871', 'iskry'],
  [0.025, 0.231, 0.158, '#c7ddd5', '#17222a', 'MIT'],
  [0.057, 0.243, 0.168, '#872e2b', '#fff5dc', 'PWN'],
  [0.048, 0.232, 0.161, '#294c61', '#ede4c4', 'PWN'],
  [0.031, 0.229, 0.16, '#e1c045', '#241d19', 'PENGUIN'],
  [0.025, 0.221, 0.153, '#762734', '#fff1d2', 'WL'],
  [0.036, 0.242, 0.166, '#e2dac7', '#49382e', 'PWN'],
  [0.021, 0.211, 0.149, '#274943', '#fff0bc', 'PWN'],
] as const;
export const folders = [
  {
    label: 'Schools',
    sub: 'Reading · PISA',
    color: '#205850',
    x: 1.248,
    y: 0.895,
    w: 0.081,
    z: 0.416,
    pages: [
      [1, 3],
      [1, 4],
      [1, 5],
    ],
  },
  {
    label: 'Teaching',
    sub: 'Phones & tutors',
    color: '#a7442b',
    x: 1.328,
    y: 0.895,
    w: 0.062,
    z: 0.402,
    pages: [
      [2, 1],
      [2, 3],
    ],
  },
  {
    label: 'Publishing',
    sub: 'arXiv · web',
    color: '#b79758',
    x: 1.716,
    y: 0.493,
    w: 0.055,
    z: 0.386,
    pages: [
      [3, 1],
      [3, 2],
    ],
  },
  {
    label: 'Demography',
    sub: 'Family formation',
    color: '#314464',
    x: 1.797,
    y: 0.493,
    w: 0.082,
    z: 0.409,
    pages: [
      [5, 1],
      [5, 2],
      [5, 3],
    ],
  },
] as const;
