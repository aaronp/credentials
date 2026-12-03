const TEETH_VARIANTS = [
  'single-notch',
  'double-notch',
  'triple-notch',
  'saw',
  'reverse-saw',
  'castle',
  'comb',
  'deep-zigzag',
  'wave',
  'thin-serrated',
  'barcode',
  'step',
  'hook',
  'split',
] as const;

const HEAD_SHAPES = ['round', 'oval', 'shield', 'gear'] as const;
const PATTERN_MODES = ['swirl', 'marble', 'grain', 'waves'] as const;
const FILTER_MODES = ['soft', 'rough', 'glass'] as const;
const BORDER_MODES = ['solid', 'dash', 'dot', 'double'] as const;

type TeethVariant = (typeof TEETH_VARIANTS)[number];
type HeadShape = (typeof HEAD_SHAPES)[number];
type PatternMode = (typeof PATTERN_MODES)[number];
type FilterMode = (typeof FILTER_MODES)[number];

function pick<T>(bytes: Uint8Array, index: number, arr: readonly T[]): T {
  return arr[bytes[index] % arr.length];
}

function hex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hsl(h: number, s: number, l: number): string {
  return `hsl(${h} ${s}% ${l}%)`;
}

function colourFromHash(bytes: Uint8Array, offset = 0): string {
  const h = ((bytes[offset] << 1) + bytes[(offset + 1) % 32]) % 360;
  const s = 58 + (bytes[(offset + 2) % 32] % 30);
  const l = 38 + (bytes[(offset + 3) % 32] % 18);
  return hsl(h, s, l);
}

function colourPair(bytes: Uint8Array): [string, string] {
  return [colourFromHash(bytes, 0), colourFromHash(bytes, 5)];
}

function toothPath(kind: TeethVariant): string {
  const left = 'M102 126';
  const bottom = 'Q112 342 122 330';

  switch (kind) {
    case 'single-notch':
      return `${left} L102 330 ${bottom} L142 314 L122 294 L122 126 Z`;
    case 'double-notch':
      return `${left} L102 330 ${bottom} L150 308 L126 286 L146 266 L122 246 L122 126 Z`;
    case 'triple-notch':
      return `${left} L102 330 ${bottom} L150 310 L130 292 L150 274 L130 256 L150 238 L122 218 L122 126 Z`;
    case 'saw':
      return `${left} L102 330 ${bottom} L152 318 L128 302 L152 286 L128 270 L152 254 L128 238 L122 126 Z`;
    case 'reverse-saw':
      return `${left} L102 330 ${bottom} L124 316 L150 298 L124 280 L150 262 L124 244 L122 126 Z`;
    case 'castle':
      return `${left} L102 330 ${bottom} L154 328 L154 306 L138 306 L138 286 L154 286 L154 266 L138 266 L138 246 L122 246 L122 126 Z`;
    case 'comb':
      return `${left} L102 330 ${bottom} L148 330 L148 318 L132 318 L132 306 L148 306 L148 294 L132 294 L132 282 L148 282 L148 270 L122 270 L122 126 Z`;
    case 'deep-zigzag':
      return `${left} L102 330 ${bottom} L158 310 L128 288 L158 266 L128 244 L158 222 L122 202 L122 126 Z`;
    case 'wave':
      return `${left} L102 330 ${bottom} C150 318 132 300 150 286 C168 272 132 258 150 244 C166 230 130 214 122 202 L122 126 Z`;
    case 'thin-serrated':
      return `${left} L102 330 ${bottom} L140 326 L126 316 L140 306 L126 296 L140 286 L126 276 L140 266 L126 256 L140 246 L122 236 L122 126 Z`;
    case 'barcode':
      return `${left} L102 330 ${bottom} L156 330 L156 322 L134 322 L134 310 L150 310 L150 300 L132 300 L132 286 L156 286 L156 276 L122 276 L122 126 Z`;
    case 'step':
      return `${left} L102 330 ${bottom} L152 330 L152 308 L136 308 L136 286 L120 286 L120 264 L146 264 L146 242 L122 242 L122 126 Z`;
    case 'hook':
      return `${left} L102 330 ${bottom} L150 326 Q170 320 160 302 L142 274 Q134 262 148 252 L160 244 L122 226 L122 126 Z`;
    case 'split':
      return `${left} L102 330 ${bottom} L142 330 L132 310 L150 298 L132 286 L150 274 L132 262 L150 250 L122 238 L122 126 Z`;
  }
}

function headPath(kind: HeadShape): string {
  switch (kind) {
    case 'oval':
      return 'M112 20 C66 20 34 54 34 94 C34 126 58 148 82 158 L82 126 C64 116 54 104 54 90 C54 58 78 38 112 38 C146 38 170 58 170 90 C170 106 160 118 142 126 L142 158 C166 148 190 126 190 94 C190 54 158 20 112 20 Z';
    case 'shield':
      return 'M112 16 L178 48 L166 118 Q154 150 122 164 L122 126 Q148 116 148 88 Q148 52 112 52 Q76 52 76 88 Q76 116 102 126 L102 164 Q70 150 58 118 L46 48 Z';
    case 'gear':
      return 'M112 18 L124 36 L146 28 L152 50 L176 54 L170 78 L190 92 L174 110 L180 134 L154 136 L142 158 L122 146 L102 158 L90 136 L64 134 L70 110 L54 92 L74 78 L68 54 L92 50 L98 28 Z';
    case 'round':
      return 'M112 20 A72 72 0 1 0 112.01 20 Z';
  }
}

function holePath(kind: HeadShape): string {
  if (kind === 'oval') return '<ellipse cx="112" cy="90" rx="28" ry="32"/>';
  return '<circle cx="112" cy="90" r="27"/>';
}

interface SvgOptions {
  size?: number;
  rotation?: number;
}

export function generateKeySvg(bytes: Uint8Array, opts: SvgOptions = {}): string {
  const { size = 48, rotation = 0 } = opts;
  const height = Math.round(size * (370 / 224));

  const [primary, secondary] = colourPair(bytes);
  const headKind = pick(bytes, 9, HEAD_SHAPES);
  const toothKind = pick(bytes, 12, TEETH_VARIANTS);
  const patternMode = pick(bytes, 13, PATTERN_MODES);
  const filterMode = pick(bytes, 14, FILTER_MODES);
  const borderMode = pick(bytes, 15, BORDER_MODES);

  const uid = `k${hex(bytes).slice(0, 8)}`;

  const turbulence = buildTurbulence(patternMode, bytes);
  const displacement = buildDisplacement(filterMode, bytes);
  const strokeWidth = 7 + (bytes[11] % 4);
  const dash = borderMode === 'dash' ? '16 10' : borderMode === 'dot' ? '2 10' : '';

  const silhouette = `${headPath(headKind)} ${toothPath(toothKind)}`;

  const filter = !turbulence
    ? ''
    : `<filter id="${uid}-filter">${turbulence}<feDisplacementMap in="SourceGraphic" scale="${displacement}"/></filter>`;

  const defs = `<defs>
    <linearGradient id="${uid}-grad" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="${primary}"/>
      <stop offset="55%" stop-color="${secondary}"/>
      <stop offset="100%" stop-color="${primary}"/>
    </linearGradient>
    ${filter}
    <clipPath id="${uid}-clip"><path d="${silhouette}"/></clipPath>
  </defs>`;

  const innerPattern = `<rect x="20" y="0" width="190" height="380" fill="url(#${uid}-grad)" clip-path="url(#${uid}-clip)" ${filter ? `filter="url(#${uid}-filter)"` : ''}/>
    <path d="${silhouette}" fill="url(#${uid}-grad)" opacity=".42"/>
    <path d="${silhouette}" fill="white" opacity=".08"/>`;

  const outerStroke = `<path d="${silhouette}" fill="none" stroke="${secondary}" stroke-width="${strokeWidth}" stroke-linejoin="round" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>
    ${borderMode === 'double' ? `<path d="${silhouette}" fill="none" stroke="white" stroke-width="2.5" opacity=".65" stroke-linejoin="round"/>` : ''}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 370" width="${size}" height="${height}" role="img" aria-label="Key VisualID">
  ${defs}
  <g transform="rotate(${rotation} 112 185)">
    ${innerPattern}
    ${outerStroke}
    <g fill="white" opacity=".92" stroke="${secondary}" stroke-width="6">
      ${holePath(headKind)}
    </g>
    <path d="M76 58 C96 36 140 36 160 62" fill="none" stroke="white" stroke-width="5" opacity=".22" stroke-linecap="round"/>
  </g>
</svg>`;
}

function buildTurbulence(mode: PatternMode, bytes: Uint8Array): string {
  switch (mode) {
    case 'swirl':
      return `<feTurbulence type="fractalNoise" baseFrequency="${0.012 + bytes[1] / 9000}" numOctaves="4" seed="${bytes[2]}"/>`;
    case 'marble':
      return `<feTurbulence type="fractalNoise" baseFrequency="${0.018 + bytes[3] / 7000}" numOctaves="5" seed="${bytes[4]}"/>`;
    case 'grain':
      return `<feTurbulence type="fractalNoise" baseFrequency="${0.08 + bytes[5] / 3000}" numOctaves="2" seed="${bytes[6]}"/>`;
    case 'waves':
      return `<feTurbulence type="turbulence" baseFrequency="${0.02 + bytes[7] / 6000} ${0.08 + bytes[8] / 4000}" numOctaves="2" seed="${bytes[9]}"/>`;
  }
}

function buildDisplacement(mode: FilterMode, bytes: Uint8Array): number {
  switch (mode) {
    case 'soft':
      return 7 + (bytes[10] % 9);
    case 'rough':
      return 14 + (bytes[10] % 18);
    case 'glass':
      return 4 + (bytes[10] % 7);
  }
}

export async function toKeyBytes(value: string | Uint8Array): Promise<Uint8Array> {
  if (value instanceof Uint8Array) {
    if (value.length >= 32) return value.slice(0, 32);
    return new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(value)));
  }
  const buf = new TextEncoder().encode(value);
  return new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
}
