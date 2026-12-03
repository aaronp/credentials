import type { CredentialEffect } from '../../types.js';

export type EffectSchemaEntry =
  | { readonly kind: 'section'; readonly label: string }
  | {
      readonly key: string;
      readonly label: string;
      readonly kind?: 'slider' | 'color' | 'select' | 'segments' | 'toggle';
      readonly min?: number;
      readonly max?: number;
      readonly step?: number;
      readonly unit?: string;
      readonly options?: readonly string[];
    };

export type EffectCatalogEntry = {
  readonly id: CredentialEffect;
  readonly label: string;
  readonly hint: string;
  readonly upload?: boolean;
  readonly capture?: boolean;
};

export const EFFECT_DEFAULTS: Record<string, Record<string, unknown>> = {
  reactive: { opacity: 0.55, hueRange: 240, color: null },
  lightning: { opacity: 0.9, interval: 5, bolts: 4, color: null },
  fire: { opacity: 0.8, count: 14, speed: 2, color: null },
  fireworks: { opacity: 0.9, interval: 5, bursts: 3, color: null },
  wizard: { opacity: 0.35, speed: 40, sparkles: 18, color: null },
  follow: { opacity: 0.75, travel: 24, eyes: 2, color: null },
  meteors: { opacity: 0.9, count: 12, interval: 4, dur: 2.4, color: null },
  borderbeam: { opacity: 0.95, speed: 5, length: 18, thickness: 3, color: null },
  grid: { opacity: 0.6, cell: 46, color: null },
};

export const EFFECT_SCHEMAS: Record<string, readonly EffectSchemaEntry[]> = {
  reactive: [
    { key: 'opacity', label: 'Opacity', min: 0.1, max: 1, step: 0.05 },
    { key: 'hueRange', label: 'Hue range', min: 30, max: 360, step: 10, unit: '°' },
    { key: 'color', label: 'Tint', kind: 'color' },
  ],
  lightning: [
    { key: 'opacity', label: 'Intensity', min: 0.2, max: 1, step: 0.05 },
    { key: 'interval', label: 'Strike every', min: 1.5, max: 12, step: 0.5, unit: 's' },
    { key: 'bolts', label: 'Bolt count', min: 1, max: 6, step: 1 },
    { key: 'color', label: 'Bolt color', kind: 'color' },
  ],
  fire: [
    { key: 'opacity', label: 'Opacity', min: 0.2, max: 1, step: 0.05 },
    { key: 'count', label: 'Density', min: 4, max: 30, step: 1 },
    { key: 'speed', label: 'Rise time', min: 1, max: 4, step: 0.2, unit: 's' },
    { key: 'color', label: 'Flame color', kind: 'color' },
  ],
  fireworks: [
    { key: 'opacity', label: 'Opacity', min: 0.3, max: 1, step: 0.05 },
    { key: 'interval', label: 'Burst every', min: 1.5, max: 12, step: 0.5, unit: 's' },
    { key: 'bursts', label: 'Bursts', min: 1, max: 5, step: 1 },
    { key: 'color', label: 'Spark color', kind: 'color' },
  ],
  wizard: [
    { key: 'opacity', label: 'Opacity', min: 0.1, max: 1, step: 0.05 },
    { key: 'speed', label: 'Rotation', min: 10, max: 80, step: 5, unit: 's' },
    { key: 'sparkles', label: 'Sparkles', min: 0, max: 40, step: 2 },
    { key: 'color', label: 'Sigil color', kind: 'color' },
  ],
  follow: [
    { key: 'opacity', label: 'Opacity', min: 0.2, max: 1, step: 0.05 },
    { key: 'travel', label: 'Travel', min: 8, max: 80, step: 2, unit: 'px' },
    { key: 'eyes', label: 'Eye count', min: 1, max: 3, step: 1 },
    { key: 'color', label: 'Eye color', kind: 'color' },
  ],
  meteors: [
    { key: 'opacity', label: 'Opacity', min: 0.2, max: 1, step: 0.05 },
    { key: 'count', label: 'Count', min: 3, max: 30, step: 1 },
    { key: 'interval', label: 'Stagger', min: 1, max: 10, step: 0.5, unit: 's' },
    { key: 'dur', label: 'Fall time', min: 1, max: 5, step: 0.2, unit: 's' },
    { key: 'color', label: 'Streak color', kind: 'color' },
  ],
  borderbeam: [
    { key: 'opacity', label: 'Opacity', min: 0.3, max: 1, step: 0.05 },
    { key: 'speed', label: 'Speed', min: 1.5, max: 12, step: 0.5, unit: 's' },
    { key: 'length', label: 'Beam length', min: 6, max: 45, step: 1, unit: '%' },
    { key: 'thickness', label: 'Thickness', min: 1, max: 8, step: 0.5 },
    { key: 'color', label: 'Beam color', kind: 'color' },
  ],
  grid: [
    { key: 'opacity', label: 'Opacity', min: 0.15, max: 1, step: 0.05 },
    { key: 'cell', label: 'Cell size', min: 24, max: 90, step: 2, unit: 'px' },
    { key: 'color', label: 'Line color', kind: 'color' },
  ],
};

export const EFFECT_CATALOG: readonly EffectCatalogEntry[] = [
  { id: 'none', label: 'None', hint: 'No animated effect' },
  { id: 'reactive', label: 'Reactive', hint: 'Hue tracks the cursor' },
  { id: 'lightning', label: 'Lightning', hint: 'Subtle electric flashes' },
  { id: 'fire', label: 'Fire', hint: 'Drifting flame at the base' },
  { id: 'fireworks', label: 'Fireworks', hint: 'Bursts of celebratory sparks' },
  { id: 'wizard', label: 'Wizard', hint: 'Loop of magical sigils' },
  { id: 'meteors', label: 'Meteors', hint: 'Diagonal shooting streaks' },
  { id: 'borderbeam', label: 'Border beam', hint: 'A glow travels the edge' },
  { id: 'grid', label: 'Grid', hint: 'Cells light up near the cursor' },
];

export function resolveOpts(kind: string, opts?: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return { ...(EFFECT_DEFAULTS[kind] ?? {}), ...(opts ?? {}) };
}

export function effectDefaults(kind: string): Record<string, unknown> {
  return { ...(EFFECT_DEFAULTS[kind] ?? {}) };
}
