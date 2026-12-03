import type { EffectSchemaEntry } from '../../effects/effect-defaults.js';
import { CARD_DESIGN_H, CARD_DESIGN_W } from '../../fields/field-defs.js';

export type CardPhotoClip = 'rect' | 'circle';

export type CardPhotoSettings = {
  readonly imageUrl: string | null;
  readonly imageName: string | null;
  readonly clip: CardPhotoClip;
  readonly borderFade: number;
  readonly borderWidth: number;
  readonly opacity: number;
  readonly x: number;
  readonly y: number;
  readonly widthPct: number;
  readonly heightPct: number;
  readonly scale: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly dim: number;
  readonly hue: number;
  readonly saturation: number;
  readonly brightness: number;
  readonly contrast: number;
  readonly grayscale: number;
};

const FILTER_DEFAULTS = {
  dim: 1,
  hue: 0,
  saturation: 1,
  brightness: 1,
  contrast: 1,
  grayscale: 0,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
} as const;

const FILL_DEFAULTS: CardPhotoSettings = {
  imageUrl: null,
  imageName: null,
  clip: 'rect',
  borderFade: 0,
  borderWidth: 0,
  opacity: 1,
  x: CARD_DESIGN_W / 2,
  y: CARD_DESIGN_H / 2,
  widthPct: 100,
  heightPct: 100,
  ...FILTER_DEFAULTS,
};

const OVERLAY_DEFAULTS: CardPhotoSettings = {
  imageUrl: null,
  imageName: null,
  clip: 'circle',
  borderFade: 0.55,
  borderWidth: 0,
  opacity: 1,
  x: 470,
  y: 190,
  widthPct: 32,
  heightPct: 44,
  ...FILTER_DEFAULTS,
};

const FILTER_SCHEMA: readonly EffectSchemaEntry[] = [
  { key: 'dim', label: 'Dim', min: 0.3, max: 1.5, step: 0.05 },
  { key: 'hue', label: 'Hue shift', min: 0, max: 360, step: 10, unit: '°' },
  { key: 'saturation', label: 'Saturation', min: 0, max: 3, step: 0.1 },
  { key: 'brightness', label: 'Brightness', min: 0.3, max: 2, step: 0.05 },
  { key: 'contrast', label: 'Contrast', min: 0.3, max: 2, step: 0.05 },
  { key: 'grayscale', label: 'Grayscale', min: 0, max: 1, step: 0.1 },
];

export const CARD_PHOTO_FILL_SCHEMA: readonly EffectSchemaEntry[] = [
  { key: 'clip', label: 'Shape', kind: 'segments', options: ['rect', 'circle'] },
  { key: 'opacity', label: 'Opacity', min: 0.1, max: 1, step: 0.05 },
  { key: 'borderFade', label: 'Feather', min: 0, max: 1, step: 0.05 },
  { key: 'borderWidth', label: 'Border', min: 0, max: 8, step: 1, unit: 'px' },
  { key: 'scale', label: 'Zoom', min: 1, max: 2.5, step: 0.05, unit: '×' },
  { key: 'offsetX', label: 'Pan X', min: -40, max: 40, step: 1, unit: '%' },
  { key: 'offsetY', label: 'Pan Y', min: -40, max: 40, step: 1, unit: '%' },
  ...FILTER_SCHEMA,
];

export const CARD_PHOTO_OVERLAY_SCHEMA: readonly EffectSchemaEntry[] = [
  { key: 'clip', label: 'Shape', kind: 'segments', options: ['rect', 'circle'] },
  { key: 'opacity', label: 'Opacity', min: 0.1, max: 1, step: 0.05 },
  { key: 'borderFade', label: 'Feather', min: 0, max: 1, step: 0.05 },
  { key: 'borderWidth', label: 'Border', min: 0, max: 8, step: 1, unit: 'px' },
  { key: 'widthPct', label: 'Width', min: 12, max: 80, step: 1, unit: '%' },
  { key: 'heightPct', label: 'Height', min: 12, max: 80, step: 1, unit: '%' },
  { key: 'scale', label: 'Zoom', min: 1, max: 2.5, step: 0.05, unit: '×' },
  { key: 'offsetX', label: 'Pan X', min: -40, max: 40, step: 1, unit: '%' },
  { key: 'offsetY', label: 'Pan Y', min: -40, max: 40, step: 1, unit: '%' },
  ...FILTER_SCHEMA,
];

export function cardPhotoFillDefaultOptions(): Record<string, unknown> {
  return { ...FILL_DEFAULTS };
}

export function cardPhotoOverlayDefaultOptions(): Record<string, unknown> {
  return { ...OVERLAY_DEFAULTS };
}

/** Reset photo adjustments to defaults while keeping the current image. */
export function cardPhotoResetAdjustments(
  mode: 'fill' | 'overlay',
  values: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const defaults = mode === 'overlay' ? OVERLAY_DEFAULTS : FILL_DEFAULTS;
  return {
    ...defaults,
    imageUrl: typeof values.imageUrl === 'string' ? values.imageUrl : null,
    imageName: typeof values.imageName === 'string' ? values.imageName : null,
  };
}

export function resolveCardPhotoSettings(
  options?: Readonly<Record<string, unknown>>,
  mode?: 'fill' | 'overlay',
): CardPhotoSettings {
  const o = options ?? {};
  const num = (key: keyof CardPhotoSettings, fallback: number) => {
    const value = o[key];
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  };
  const fill =
    mode === 'fill' ||
    (mode !== 'overlay' &&
      (o.widthPct === undefined ||
        o.heightPct === undefined ||
        (num('widthPct', 100) >= 99.5 && num('heightPct', 100) >= 99.5)));
  const defaults = fill ? FILL_DEFAULTS : OVERLAY_DEFAULTS;
  const clip = o.clip === 'circle' || o.clip === 'rect' ? o.clip : defaults.clip;
  return {
    imageUrl: typeof o.imageUrl === 'string' && o.imageUrl.length > 0 ? o.imageUrl : null,
    imageName: typeof o.imageName === 'string' ? o.imageName : null,
    clip,
    borderFade: num('borderFade', defaults.borderFade),
    borderWidth: num('borderWidth', defaults.borderWidth),
    opacity: num('opacity', defaults.opacity),
    x: num('x', defaults.x),
    y: num('y', defaults.y),
    widthPct: num('widthPct', fill ? FILL_DEFAULTS.widthPct : OVERLAY_DEFAULTS.widthPct),
    heightPct: num('heightPct', fill ? FILL_DEFAULTS.heightPct : OVERLAY_DEFAULTS.heightPct),
    scale: num('scale', FILTER_DEFAULTS.scale),
    offsetX: num('offsetX', FILTER_DEFAULTS.offsetX),
    offsetY: num('offsetY', FILTER_DEFAULTS.offsetY),
    dim: num('dim', FILTER_DEFAULTS.dim),
    hue: num('hue', FILTER_DEFAULTS.hue),
    saturation: num('saturation', FILTER_DEFAULTS.saturation),
    brightness: num('brightness', FILTER_DEFAULTS.brightness),
    contrast: num('contrast', FILTER_DEFAULTS.contrast),
    grayscale: num('grayscale', FILTER_DEFAULTS.grayscale),
  };
}

export function hasCardPhotoImage(options?: Readonly<Record<string, unknown>>): boolean {
  return typeof options?.imageUrl === 'string' && options.imageUrl.length > 0;
}
