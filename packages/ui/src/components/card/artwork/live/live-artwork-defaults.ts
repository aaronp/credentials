import type { LiveArtwork } from '../../../../types.js';
import type { EffectSchemaEntry } from '../../../effects/effect-defaults.js';
import { LIVE_ARTWORK_SHADERS, type LiveArtworkPalette, liveArtworkShader } from './live-artwork-shaders.js';

export type LiveArtworkColors = LiveArtworkPalette;

export type LiveArtworkSettings = {
  readonly colors: LiveArtworkColors;
  readonly params: Readonly<Record<string, number>>;
  readonly speed: number;
  readonly grain: number;
  readonly opacity: number;
};

export const LIVE_ARTWORK_SHARED_DEFAULTS = {
  speed: 1,
  grain: 0.04,
  opacity: 1,
} as const;

export const LIVE_ARTWORK_PALETTE_PRESETS: readonly {
  readonly name: string;
  readonly colors: readonly [string, string, string];
}[] = [
  { name: 'Cosmos', colors: ['#0a0823', '#6d28d9', '#3b82f6'] },
  { name: 'Magenta', colors: ['#12001a', '#7c3aed', '#ec4899'] },
  { name: 'Plasma', colors: ['#1a0530', '#c026d3', '#f59e0b'] },
  { name: 'Aurora', colors: ['#02101a', '#10b981', '#22d3ee'] },
  { name: 'Ember', colors: ['#1a0600', '#dc2626', '#f59e0b'] },
  { name: 'Ice', colors: ['#040a14', '#2563eb', '#a5f3fc'] },
  { name: 'Tide', colors: ['#0c1a24', '#3f7d9c', '#bfe3d8'] },
  { name: 'Sage', colors: ['#0a1a10', '#3f8f5b', '#cfe8b8'] },
  { name: 'Verdant', colors: ['#06160c', '#2f9e44', '#bef264'] },
  { name: 'Dusk', colors: ['#2a0f3a', '#ff7a59', '#ffd166'] },
  { name: 'Outrun', colors: ['#190a2e', '#ff2d6b', '#21d4fd'] },
  { name: 'VHS', colors: ['#0a0a16', '#f72585', '#4cc9f0'] },
];

export const LIVE_ARTWORK_CATALOG = LIVE_ARTWORK_SHADERS.map((entry) => ({
  id: entry.id,
  label: entry.name,
  hint: entry.hint,
}));

function defaultParams(id: LiveArtwork): Record<string, number> {
  const shader = liveArtworkShader(id);
  return Object.fromEntries(shader.params.map((param) => [param.key, param.def]));
}

export function liveArtworkDefaultSettings(id: LiveArtwork): LiveArtworkSettings {
  const shader = liveArtworkShader(id);
  return {
    colors: [...shader.palette] as LiveArtworkColors,
    params: defaultParams(id),
    ...LIVE_ARTWORK_SHARED_DEFAULTS,
  };
}

export function liveArtworkDefaultOptions(id: LiveArtwork): Record<string, unknown> {
  const settings = liveArtworkDefaultSettings(id);
  return {
    colors: settings.colors,
    params: settings.params,
    speed: settings.speed,
    grain: settings.grain,
    opacity: settings.opacity,
  };
}

/** Expand 3 UI colors (or pass through 5) into the card-effect 5-stop ramp. */
export function liveArtworkColors5(colors: readonly string[]): readonly [string, string, string, string, string] {
  if (colors.length >= 5) {
    return [colors[0]!, colors[1]!, colors[2]!, colors[3]!, colors[4]!];
  }
  const a = colors[0] ?? '#000000';
  const b = colors[1] ?? a;
  const c = colors[2] ?? b;
  return [a, b, b, b, c];
}

function asColors(value: unknown, fallback: LiveArtworkColors): LiveArtworkColors {
  if (!Array.isArray(value) || value.length < 3) return [...fallback] as LiveArtworkColors;
  const want5 = fallback.length >= 5;
  if (want5) {
    if (value.length >= 5) {
      const colors = value
        .slice(0, 5)
        .map((entry, i) => (typeof entry === 'string' ? entry : (fallback[i] ?? fallback[0]!)));
      return [colors[0]!, colors[1]!, colors[2]!, colors[3]!, colors[4]!];
    }
    // Stale 3-stop options (e.g. Ice) can't represent sky/horizon/ground — use defaults.
    return [...fallback] as LiveArtworkColors;
  }
  const colors = value.slice(0, 3).map((entry) => (typeof entry === 'string' ? entry : fallback[0]!));
  return [colors[0]!, colors[1]!, colors[2]!];
}

function asParams(value: unknown, id: LiveArtwork): Record<string, number> {
  const defaults = defaultParams(id);
  if (!value || typeof value !== 'object') return defaults;
  const raw = value as Record<string, unknown>;
  const out = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const n = raw[key];
    if (typeof n === 'number' && Number.isFinite(n)) out[key] = n;
  }
  return out;
}

export function resolveLiveArtworkSettings(
  id: LiveArtwork,
  options?: Readonly<Record<string, unknown>>,
): LiveArtworkSettings {
  const defaults = liveArtworkDefaultSettings(id);
  const opts = options ?? {};
  return {
    colors: asColors(opts.colors, defaults.colors),
    params: asParams(opts.params, id),
    speed: typeof opts.speed === 'number' ? opts.speed : defaults.speed,
    grain: typeof opts.grain === 'number' ? opts.grain : defaults.grain,
    opacity: typeof opts.opacity === 'number' ? opts.opacity : defaults.opacity,
  };
}

export function liveArtworkParamSchema(id: LiveArtwork): readonly EffectSchemaEntry[] {
  const shader = liveArtworkShader(id);
  return shader.params.map((param) => ({
    key: param.key,
    label: param.label,
    min: param.min,
    max: param.max,
    step: param.step,
  }));
}

export const LIVE_ARTWORK_SHARED_SCHEMA: readonly EffectSchemaEntry[] = [
  { key: 'speed', label: 'Animation speed', min: 0.2, max: 2.5, step: 0.05, unit: '×' },
  { key: 'grain', label: 'Film grain', min: 0, max: 0.12, step: 0.005 },
  { key: 'opacity', label: 'Opacity', min: 0.4, max: 1, step: 0.05 },
];
