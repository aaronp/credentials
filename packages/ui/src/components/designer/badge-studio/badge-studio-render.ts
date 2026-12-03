import { BADGE_FONTS, BADGE_ICONS, type BadgeShapeKind } from './badge-studio-icons.js';
import type { BadgeLayer, BadgeStudioDoc } from './badge-studio-model.js';

function f(n: number): string {
  return n.toFixed(2);
}

function esc(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function shapePathD(kind: BadgeShapeKind | string, r: number): string {
  const c = 100;
  const pts = (arr: readonly (readonly [number, number])[]) =>
    `${arr.map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('')}Z`;
  const poly = (n: number, rot: number) =>
    pts(
      Array.from({ length: n }, (_, i) => {
        const a = ((rot + (i * 360) / n) * Math.PI) / 180;
        return [c + r * Math.cos(a), c + r * Math.sin(a)] as const;
      }),
    );
  const star = (n: number, ri: number) =>
    pts(
      Array.from({ length: n * 2 }, (_, i) => {
        const a = ((-90 + (i * 180) / n) * Math.PI) / 180;
        const rr = i % 2 ? ri : r;
        return [c + rr * Math.cos(a), c + rr * Math.sin(a)] as const;
      }),
    );
  const wave = (n: number, amp: number) =>
    pts(
      Array.from({ length: n * 14 }, (_, i) => {
        const t = (i / (n * 14)) * Math.PI * 2;
        const rr = r * (1 - (amp * (1 - Math.cos(n * t))) / 2);
        return [c + rr * Math.cos(t - Math.PI / 2), c + rr * Math.sin(t - Math.PI / 2)] as const;
      }),
    );
  const k = r / 90;
  switch (kind) {
    case 'hexagon':
      return poly(6, -90);
    case 'octagon':
      return poly(8, -67.5);
    case 'pentagon':
      return poly(5, -90);
    case 'diamond':
      return poly(4, -90);
    case 'star':
      return star(5, r * 0.5);
    case 'burst':
      return star(18, r * 0.84);
    case 'rosette':
      return wave(12, 0.18);
    case 'roundsquare': {
      const s = r * 0.84;
      const q = r * 0.26;
      return `M${f(c - s + q)} ${f(c - s)}H${f(c + s - q)}Q${f(c + s)} ${f(c - s)} ${f(c + s)} ${f(c - s + q)}V${f(c + s - q)}Q${f(c + s)} ${f(c + s)} ${f(c + s - q)} ${f(c + s)}H${f(c - s + q)}Q${f(c - s)} ${f(c + s)} ${f(c - s)} ${f(c + s - q)}V${f(c - s + q)}Q${f(c - s)} ${f(c - s)} ${f(c - s + q)} ${f(c - s)}Z`;
    }
    case 'shield':
      return `M100 ${f(c - 88 * k)}L${f(c + 76 * k)} ${f(c - 60 * k)}L${f(c + 76 * k)} ${f(c - 4 * k)}C${f(c + 76 * k)} ${f(c + 46 * k)} ${f(c + 42 * k)} ${f(c + 76 * k)} 100 ${f(c + 90 * k)}C${f(c - 42 * k)} ${f(c + 76 * k)} ${f(c - 76 * k)} ${f(c + 46 * k)} ${f(c - 76 * k)} ${f(c - 4 * k)}L${f(c - 76 * k)} ${f(c - 60 * k)}Z`;
    default:
      return `M${f(c - r)} 100a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  }
}

function layerSvg(layer: BadgeLayer, id: string): { defs: string; body: string } {
  const font =
    BADGE_FONTS[
      layer.type === 'shape' || layer.type === 'icon' || layer.type === 'image'
        ? 'sans'
        : (layer as { font?: string }).font || 'sans'
    ] || BADGE_FONTS.sans;
  const op = layer.opacity ?? 1;
  let defs = '';
  let body = '';

  if (layer.type === 'shape') {
    const d = shapePathD(layer.kind, layer.size);
    let fill = layer.c1;
    if (layer.fillType === 'none') fill = 'none';
    else if (layer.fillType === 'linear') {
      const a = ((layer.angle || 0) * Math.PI) / 180;
      const sx = Math.sin(a) * 50;
      const sy = Math.cos(a) * 50;
      defs += `<linearGradient id="g${id}" x1="${(50 - sx).toFixed(1)}%" y1="${(50 + sy).toFixed(1)}%" x2="${(50 + sx).toFixed(1)}%" y2="${(50 - sy).toFixed(1)}%"><stop offset="0" stop-color="${layer.c1}"/><stop offset="1" stop-color="${layer.c2}"/></linearGradient>`;
      fill = `url(#g${id})`;
    } else if (layer.fillType === 'radial') {
      defs += `<radialGradient id="g${id}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${layer.c1}"/><stop offset="1" stop-color="${layer.c2}"/></radialGradient>`;
      fill = `url(#g${id})`;
    }
    body += `<path d="${d}" fill="${fill}"${layer.strokeWidth > 0 ? ` stroke="${layer.stroke}" stroke-width="${layer.strokeWidth}" stroke-linejoin="round"` : ''}/>`;
    if (layer.shine) {
      defs += `<clipPath id="c${id}"><path d="${d}"/></clipPath>`;
      body += `<ellipse cx="100" cy="${(100 - layer.size * 0.62).toFixed(1)}" rx="${(layer.size * 1.15).toFixed(1)}" ry="${(layer.size * 0.62).toFixed(1)}" fill="#fff" opacity="0.22" clip-path="url(#c${id})"/>`;
    }
    if (layer.x || layer.y) body = `<g transform="translate(${layer.x || 0} ${layer.y || 0})">${body}</g>`;
  } else if (layer.type === 'icon') {
    const g = BADGE_ICONS[layer.icon] || BADGE_ICONS.star;
    const sc = layer.scale / 24;
    body = `<g transform="translate(${(100 + layer.x - layer.scale / 2).toFixed(2)} ${(100 + layer.y - layer.scale / 2).toFixed(2)}) scale(${sc.toFixed(4)})" fill="none" stroke="${layer.color}" stroke-width="${layer.iconStroke}" stroke-linecap="round" stroke-linejoin="round">${g}</g>`;
  } else if (layer.type === 'text') {
    body = `<text x="${100 + (layer.x || 0)}" y="${100 + layer.y}" text-anchor="middle" dominant-baseline="central" font-family="${font}" font-size="${layer.fontSize}" font-weight="${layer.weight}" letter-spacing="${layer.spacing}" fill="${layer.color}">${esc(layer.text)}</text>`;
  } else if (layer.type === 'ring') {
    const r = layer.radius;
    let d: string;
    let anchor = 'middle';
    let off = '50%';
    let extra = '';
    if (layer.position === 'bottom') d = `M${100 - r} 100A${r} ${r} 0 0 0 ${100 + r} 100`;
    else if (layer.position === 'full') {
      d = `M${100 - r} 100A${r} ${r} 0 1 1 ${100 + r} 100A${r} ${r} 0 1 1 ${100 - r} 100`;
      anchor = 'start';
      off = '0';
      extra = ` textLength="${(2 * Math.PI * r * 0.995).toFixed(1)}" lengthAdjust="spacing"`;
    } else d = `M${100 - r} 100A${r} ${r} 0 1 1 ${100 + r} 100`;
    defs += `<path id="p${id}" d="${d}" fill="none"/>`;
    body = `<text font-family="${font}" font-size="${layer.fontSize}" font-weight="${layer.weight}" letter-spacing="${layer.spacing}" fill="${layer.color}" dominant-baseline="central"><textPath href="#p${id}" xlink:href="#p${id}" startOffset="${off}" text-anchor="${anchor}"${extra}>${esc(layer.text)}</textPath></text>`;
    if (layer.x || layer.y) body = `<g transform="translate(${layer.x || 0} ${layer.y || 0})">${body}</g>`;
  } else if (layer.type === 'ribbon') {
    const y = 100 + layer.y;
    const cx = 100 + (layer.x || 0);
    const w = layer.width;
    const h = Math.max(22, layer.fontSize * 2.1);
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const t = y - h / 2;
    const bt = y + h / 2;
    const dd = 7;
    const tl = 22;
    const c = layer.ribbonColor;
    const lt = `M${x0 + 10} ${t + dd}H${x0 - tl}L${x0 - tl + 9} ${y + dd}L${x0 - tl} ${bt + dd}H${x0 + 10}Z`;
    const rt = `M${x1 - 10} ${t + dd}H${x1 + tl}L${x1 + tl - 9} ${y + dd}L${x1 + tl} ${bt + dd}H${x1 - 10}Z`;
    body = `<path d="${lt}" fill="${c}"/><path d="${rt}" fill="${c}"/><path d="${lt}" fill="#000" opacity=".3"/><path d="${rt}" fill="#000" opacity=".3"/><path d="M${x0} ${bt}L${x0 + 10} ${bt}L${x0 + 10} ${bt + dd}Z" fill="#000" opacity=".5"/><path d="M${x1} ${bt}L${x1 - 10} ${bt}L${x1 - 10} ${bt + dd}Z" fill="#000" opacity=".5"/><rect x="${x0}" y="${t}" width="${w}" height="${h}" fill="${c}"/><text x="${cx}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${font}" font-size="${layer.fontSize}" font-weight="700" letter-spacing="2" fill="${layer.textColor}">${esc(layer.text)}</text>`;
  } else if (layer.type === 'image') {
    const cx = 100 + layer.x;
    const cy = 100 + layer.y;
    const r = layer.scale / 2;
    if (!layer.src) {
      body = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" fill-opacity=".25" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    } else {
      defs += `<clipPath id="c${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`;
      body = `<image href="${layer.src}" xlink:href="${layer.src}" x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" preserveAspectRatio="xMidYMid slice" clip-path="url(#c${id})"/>`;
    }
  }

  return { defs, body: op < 1 ? `<g opacity="${op}">${body}</g>` : body };
}

/** Full SVG markup for a badge document (viewBox 0 0 200 200). */
export function renderBadgeStudioSvg(
  doc: BadgeStudioDoc,
  uid = 'b',
  options?: { readonly withLayerIds?: boolean },
): string {
  let defs = '';
  let body = '';
  doc.layers.forEach((layer, i) => {
    if (layer.visible === false) return;
    const part = layerSvg(layer, `${uid}_${i}`);
    defs += part.defs;
    body += options?.withLayerIds ? `<g data-layer="${layer.id}">${part.body}</g>` : part.body;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 200 200" width="100%" height="100%" class="bdg-svg" preserveAspectRatio="xMidYMid meet"><defs>${defs}</defs>${body}</svg>`;
}
