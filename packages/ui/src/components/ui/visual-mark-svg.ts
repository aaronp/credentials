import { toKeyBytes } from './visual-key-svg.js';

export type VisualMarkPattern = 'marble' | 'facets' | 'contours' | 'plain';
export type VisualMarkKind = 'schema' | 'policy';

export type GenerateMarkOpts = {
  readonly size?: number;
  readonly pattern?: VisualMarkPattern;
  readonly detail?: number;
  readonly strokeWidth?: number;
  readonly varySilhouette?: boolean;
  readonly preserveSymbol?: boolean;
};

export { toKeyBytes as toMarkBytes };

/** Kind-scoped bytes so schema and policy marks never collide for the same seed. */
export async function toKindMarkBytes(kind: VisualMarkKind, value: string | Uint8Array): Promise<Uint8Array> {
  if (typeof value === 'string') {
    return toKeyBytes(`${kind}:${value}`);
  }
  const prefix = new TextEncoder().encode(`${kind}:`);
  const merged = new Uint8Array(prefix.length + value.length);
  merged.set(prefix);
  merged.set(value, prefix.length);
  return toKeyBytes(merged);
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

function palette(bytes: Uint8Array) {
  const hue = Math.round((bytes[0]! / 255) * 359);
  const spread = 34 + (bytes[1]! / 255) * 58;
  const h2 = (hue + spread) % 360;
  const h3 = (hue + 168 + (bytes[2]! / 255) * 48) % 360;
  const sat = 58 + (bytes[3]! / 255) * 24;
  const light = 43 + (bytes[4]! / 255) * 12;
  return {
    base: `hsl(${hue} ${sat.toFixed(0)}% ${light.toFixed(0)}%)`,
    secondary: `hsl(${h2.toFixed(0)} ${(sat + 4).toFixed(0)}% ${(light + 8).toFixed(0)}%)`,
    accent: `hsl(${h3.toFixed(0)} ${(sat + 8).toFixed(0)}% ${clamp(light + 2, 40, 62).toFixed(0)}%)`,
    ink: `hsl(${hue} 32% 21%)`,
  };
}

function schemaShape(bytes: Uint8Array, vary: boolean) {
  const x = vary ? 18 + (bytes[5]! % 5) : 20;
  const y = vary ? 10 + (bytes[6]! % 5) : 12;
  const w = vary ? 58 + (bytes[7]! % 10) : 62;
  const h = vary ? 72 + (bytes[8]! % 9) : 76;
  const fold = vary ? 14 + (bytes[9]! % 8) : 18;
  const r = vary ? 5 + (bytes[10]! % 7) : 8;
  return {
    x,
    y,
    w,
    h,
    d: `M ${x + r} ${y} H ${x + w - fold} L ${x + w} ${y + fold} V ${y + h - r}
        Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r}
        Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r}
        Q ${x} ${y} ${x + r} ${y} Z`,
    foldD: `M ${x + w - fold} ${y} V ${y + fold} H ${x + w}`,
  };
}

function shieldShape(bytes: Uint8Array, vary: boolean) {
  const cx = 50;
  const top = vary ? 9 + (bytes[5]! % 5) : 11;
  const half = vary ? 31 + (bytes[6]! % 5) : 33;
  const waist = vary ? 20 + (bytes[7]! % 5) : 22;
  const bottom = vary ? 89 - (bytes[8]! % 5) : 87;
  return {
    d: `M ${cx} ${top} L ${cx + half} ${top + 15} L ${cx + waist} ${top + 51}
        Q ${cx + 12} ${bottom - 8} ${cx} ${bottom}
        Q ${cx - 12} ${bottom - 8} ${cx - waist} ${top + 51}
        L ${cx - half} ${top + 15} Z`,
  };
}

function textureMarkup(
  pattern: VisualMarkPattern,
  bytes: Uint8Array,
  colors: ReturnType<typeof palette>,
  detail: number,
): string {
  if (pattern === 'marble') {
    return Array.from({ length: detail + 1 }, (_, i) => {
      const b = (i * 4 + 11) % 32;
      const y1 = 10 + (bytes[b]! / 255) * 80;
      const y2 = 10 + (bytes[(b + 1) % 32]! / 255) * 80;
      const c1x = 20 + (bytes[(b + 2) % 32]! / 255) * 60;
      const c2x = 20 + (bytes[(b + 3) % 32]! / 255) * 60;
      const color = i % 3 === 0 ? colors.accent : i % 3 === 1 ? colors.secondary : '#fff';
      return `<path d="M -8 ${y1} C ${c1x} ${y1 - 22}, ${c2x} ${y2 + 22}, 108 ${y2}" fill="none" stroke="${color}" stroke-width="${1.2 + (bytes[(b + 5) % 32]! / 255) * 3.3}" opacity="${i % 3 === 2 ? 0.38 : 0.56}" stroke-linecap="round"/>`;
    }).join('');
  }

  if (pattern === 'facets') {
    return Array.from({ length: detail * 2 + 2 }, (_, i) => {
      const b = (i * 3 + 7) % 32;
      const x1 = (bytes[b]! / 255) * 100;
      const y1 = (bytes[(b + 1) % 32]! / 255) * 100;
      const x2 = clamp(x1 + (bytes[(b + 2) % 32]! / 255) * 42 - 21, 0, 100);
      const y2 = clamp(y1 + (bytes[(b + 3) % 32]! / 255) * 42 - 21, 0, 100);
      const x3 = clamp((x1 + x2) / 2 + (bytes[(b + 4) % 32]! / 255) * 34 - 17, 0, 100);
      const y3 = clamp((y1 + y2) / 2 + (bytes[(b + 5) % 32]! / 255) * 34 - 17, 0, 100);
      const fill = i % 3 === 0 ? colors.secondary : i % 3 === 1 ? colors.accent : '#fff';
      return `<polygon points="${x1},${y1} ${x2},${y2} ${x3},${y3}" fill="${fill}" opacity="${0.12 + (bytes[(b + 6) % 32]! / 255) * 0.22}"/>`;
    }).join('');
  }

  if (pattern === 'contours') {
    return Array.from({ length: detail + 2 }, (_, i) => {
      const inset = 7 + i * 6 + (bytes[(i + 8) % 32]! % 4);
      const wobble = bytes[(i + 12) % 32]! % 7;
      return `<path d="M ${inset} ${50 - wobble} C ${25 + i * 3} ${10 + inset}, ${75 - i * 3} ${90 - inset}, ${100 - inset} ${50 + wobble}" fill="none" stroke="${i % 2 ? '#fff' : colors.secondary}" stroke-width="${1.1 + (bytes[(i + 18) % 32]! / 255) * 1.7}" opacity=".38"/>`;
    }).join('');
  }

  return '';
}

function clipIdFromBytes(bytes: Uint8Array): string {
  return `vm${[...bytes.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export function generateSchemaSvg(bytes: Uint8Array, opts: GenerateMarkOpts = {}): string {
  const size = opts.size ?? 48;
  const pattern = opts.pattern ?? 'marble';
  const detail = opts.detail ?? 4;
  const strokeWidth = opts.strokeWidth ?? 3;
  const vary = opts.varySilhouette ?? true;
  const preserveSymbol = opts.preserveSymbol ?? true;
  const colors = palette(bytes);
  const s = schemaShape(bytes, vary);
  const clipId = clipIdFromBytes(bytes);
  const texture = textureMarkup(pattern, bytes, colors, detail);
  const rowCount = 2 + Math.min(detail, 4);

  const symbol = preserveSymbol
    ? Array.from({ length: rowCount }, (_, i) => {
        const y = s.y + 29 + i * 9.2;
        const dot = 1.5 + (bytes[(18 + i) % 32]! / 255) * 1.6;
        const lineW = 18 + (bytes[(22 + i) % 32]! / 255) * (s.w - 31);
        return `<circle cx="${s.x + 12}" cy="${y}" r="${dot}" fill="rgba(255,255,255,.92)"/><path d="M ${s.x + 19} ${y} H ${s.x + 19 + lineW}" stroke="rgba(255,255,255,.9)" stroke-width="${Math.max(2, strokeWidth * 0.8)}" stroke-linecap="round"/>`;
      }).join('')
    : `<path d="M ${s.x + 12} ${s.y + 42} C ${s.x + 24} ${s.y + 20}, ${s.x + 44} ${s.y + 67}, ${s.x + s.w - 10} ${s.y + 34}" fill="none" stroke="white" stroke-width="${strokeWidth}" opacity=".88"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="Schema visual mark"><defs><clipPath id="${clipId}"><path d="${s.d}"/></clipPath></defs><path d="${s.d}" fill="${colors.base}"/><g clip-path="url(#${clipId})">${texture}</g><path d="${s.d}" fill="none" stroke="${colors.ink}" stroke-opacity=".35" stroke-width="${strokeWidth}" stroke-linejoin="round"/><path d="${s.foldD}" fill="none" stroke="rgba(255,255,255,.78)" stroke-width="${Math.max(1.5, strokeWidth * 0.72)}" stroke-linejoin="round"/>${symbol}</svg>`;
}

export function generatePolicySvg(bytes: Uint8Array, opts: GenerateMarkOpts = {}): string {
  const size = opts.size ?? 48;
  const pattern = opts.pattern ?? 'marble';
  const detail = opts.detail ?? 4;
  const strokeWidth = opts.strokeWidth ?? 3;
  const vary = opts.varySilhouette ?? true;
  const preserveSymbol = opts.preserveSymbol ?? true;
  const colors = palette(bytes);
  const sh = shieldShape(bytes, vary);
  const clipId = clipIdFromBytes(bytes);
  const texture = textureMarkup(pattern, bytes, colors, detail);

  const beamY = preserveSymbol ? 44 : 41 + (bytes[17]! % 8);
  const beamHalf = 21 + (bytes[18]! % 7);
  const stemBottom = 74 + (bytes[19]! % 6);
  const panW = 12 + (bytes[20]! % 5);
  const chain = 13 + (bytes[21]! % 5);

  const symbol = `<circle cx="50" cy="31" r="${4 + (bytes[22]! % 3)}" fill="none" stroke="white" stroke-width="${strokeWidth}" opacity=".94"/><path d="M 50 35 V ${stemBottom}" stroke="white" stroke-width="${strokeWidth}" stroke-linecap="round"/><path d="M ${50 - beamHalf} ${beamY} Q 50 ${beamY - 5 - (bytes[23]! % 4)} ${50 + beamHalf} ${beamY}" fill="none" stroke="white" stroke-width="${strokeWidth}" stroke-linecap="round"/><path d="M ${50 - beamHalf} ${beamY} V ${beamY + chain} M ${50 + beamHalf} ${beamY} V ${beamY + chain}" stroke="white" stroke-width="${Math.max(1.5, strokeWidth * 0.7)}"/><path d="M ${50 - beamHalf - panW / 2} ${beamY + chain} Q ${50 - beamHalf} ${beamY + chain + 7} ${50 - beamHalf + panW / 2} ${beamY + chain} Z" fill="rgba(255,255,255,.9)"/><path d="M ${50 + beamHalf - panW / 2} ${beamY + chain} Q ${50 + beamHalf} ${beamY + chain + 7} ${50 + beamHalf + panW / 2} ${beamY + chain} Z" fill="rgba(255,255,255,.9)"/><path d="M 39 ${stemBottom} H 61" stroke="white" stroke-width="${strokeWidth}" stroke-linecap="round"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="Policy visual mark"><defs><clipPath id="${clipId}"><path d="${sh.d}"/></clipPath></defs><path d="${sh.d}" fill="${colors.base}"/><g clip-path="url(#${clipId})">${texture}</g><path d="${sh.d}" fill="none" stroke="${colors.ink}" stroke-opacity=".38" stroke-width="${strokeWidth}" stroke-linejoin="round"/>${symbol}</svg>`;
}
