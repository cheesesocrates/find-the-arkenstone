// The wordmark: every letter is cut from straight chisel strokes.
const GLYPH = {
  A: [60, 'M0 100L30 0L60 100M13 74L30 54L47 74'],
  R: [50, 'M0 100V0L46 24L0 50L50 100'],
  K: [50, 'M0 0V100M48 0L3 50L50 100'],
  E: [46, 'M0 0V100M0 8H46M0 50H36M0 92H46'],
  N: [52, 'M0 100V0L52 100V0'],
  S: [48, 'M48 6L4 30L46 68L0 94'],
  T: [58, 'M0 18L29 4L58 18M29 4V100'],
  F: [44, 'M0 0V100M0 8H44M0 50H34'],
  I: [0, 'M0 0V100'],
  D: [48, 'M0 100V0L48 34V66L0 100'],
  H: [48, 'M0 0V100M48 0V100M0 50H48'],
  ' ': [22, ''],
};
const STEM = 17;
const GAP = 15;

function gem(x) {
  const f = [
    ['#ffffff', '22 8 58 8 40 34'],
    ['#c3d0ff', '22 8 40 34 -2 38'],
    ['#ffd3e8', '58 8 82 38 40 34'],
    ['#dfe8ff', '-2 38 40 34 40 104'],
    ['#fff2d8', '82 38 40 104 40 34'],
  ];
  const p = f.map(([c, d]) => `<polygon fill="${c}" points="${d}"/>`).join('');
  return `<g class="gem" transform="translate(${x} 0)">${p}</g>`;
}

export function mark(text, cls) {
  let x = STEM / 2;
  let body = '';
  for (const ch of text) {
    if (ch === 'O') {
      body += `<g class="ch">${gem(x - 4)}</g>`;
      x += 78 + GAP + STEM / 2;
      continue;
    }
    const [w, d] = GLYPH[ch];
    if (d) {
      body += `<g class="ch"><path transform="translate(${x} 0)" d="${d}"/></g>`;
    }
    x += w + STEM + GAP;
  }
  const width = x - GAP - STEM / 2;
  return `<svg class="${cls}" viewBox="0 -2 ${width} 108" aria-hidden="true" fill="none" stroke="#fff6e2" stroke-width="${STEM}" stroke-linejoin="bevel"><style>.gem polygon{stroke:none}</style>${body}</svg>`;
}
