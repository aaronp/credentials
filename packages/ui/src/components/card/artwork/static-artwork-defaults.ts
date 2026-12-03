import type { StaticArtwork } from '../../../types.js';
import { isLiveArtwork, isPhotoArtwork } from '../../../types.js';
import { cardPhotoOverlayDefaultOptions } from './card-photo-settings.js';

export type StaticSvgArtwork = Exclude<StaticArtwork, 'photo'>;

export type StaticArtworkSettings = {
  readonly background: string;
};

const DEFAULT_BACKGROUNDS: Record<StaticSvgArtwork, string> = {
  ember: '#1b1410',
  parchment: '#f5ecd6',
  cross: '#fdfdfd',
  civic: '#0b1a3a',
  matte: '#0d1a17',
  grid: '#0b1430',
  seal: '#1b1407',
  duotone: '#08081a',
  noir: '#06080b',
  topo: '#0c1a0c',
};

export function isStaticArtwork(artwork: string): artwork is StaticSvgArtwork {
  return artwork in DEFAULT_BACKGROUNDS;
}

export function staticArtworkDefaultBackground(kind: StaticSvgArtwork): string {
  return DEFAULT_BACKGROUNDS[kind];
}

export function staticArtworkDefaultOptions(kind: StaticSvgArtwork): Record<string, unknown> {
  return { background: DEFAULT_BACKGROUNDS[kind], ...cardPhotoOverlayDefaultOptions() };
}

export function resolveStaticArtworkSettings(
  kind: StaticSvgArtwork,
  options?: Readonly<Record<string, unknown>>,
): StaticArtworkSettings {
  const background =
    typeof options?.background === 'string' && options.background.length > 0
      ? options.background
      : DEFAULT_BACKGROUNDS[kind];
  return { background };
}

/** Darken a hex color for gradient end stops. */
export function shadeHex(hex: string, factor: number): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const mix = (c: number) => Math.max(0, Math.min(255, Math.round(c * (1 - factor))));
  return `#${[mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

export function resolveArtworkOptions(
  artwork: string,
  options?: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  if (isLiveArtwork(artwork as never)) return options ?? {};
  if (isPhotoArtwork(artwork as never)) return options ?? {};
  if (isStaticArtwork(artwork)) {
    return { ...staticArtworkDefaultOptions(artwork), ...(options ?? {}) };
  }
  return options ?? {};
}
