import type { LiveArtwork } from '../../../../types.js';
import { EffectOptionsPanel } from '../../../designer/EffectOptionsPanel.js';
import {
  LIVE_ARTWORK_PALETTE_PRESETS,
  LIVE_ARTWORK_SHARED_SCHEMA,
  liveArtworkParamSchema,
  resolveLiveArtworkSettings,
} from './live-artwork-defaults.js';
import { liveArtworkShader } from './live-artwork-shaders.js';

const CARD_SLOT_LABELS = ['Sky', 'Light', 'Ground', 'Shade', 'Bright'] as const;
const STANDARD_SLOT_LABELS = ['Shadow', 'Mid', 'Highlight'] as const;

export function ArtworkOptionsPanel({
  kind,
  values,
  onChange,
}: {
  readonly kind: LiveArtwork;
  readonly values: Readonly<Record<string, unknown>>;
  readonly onChange: (patch: Record<string, unknown>) => void;
}) {
  const settings = resolveLiveArtworkSettings(kind, values);
  const shader = liveArtworkShader(kind);
  const isCard = shader.helpers === 'card';
  const presets = isCard && shader.palettes?.length ? shader.palettes : LIVE_ARTWORK_PALETTE_PRESETS;
  const slotLabels = isCard ? CARD_SLOT_LABELS : STANDARD_SLOT_LABELS;
  const paramSchema = liveArtworkParamSchema(kind);
  const sharedSchema =
    kind === 'flux'
      ? LIVE_ARTWORK_SHARED_SCHEMA.filter((entry) => !('key' in entry) || entry.key !== 'grain')
      : LIVE_ARTWORK_SHARED_SCHEMA;
  const merged: Record<string, unknown> = {
    speed: settings.speed,
    grain: settings.grain,
    opacity: settings.opacity,
    ...settings.params,
  };

  const applyScalar = (patch: Record<string, unknown>) => {
    const next: Record<string, unknown> = { ...values };
    const params = {
      ...(typeof values.params === 'object' && values.params ? (values.params as Record<string, unknown>) : {}),
    };
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'speed' || key === 'grain' || key === 'opacity') {
        next[key] = value;
      } else {
        params[key] = value;
      }
    }
    next.params = params;
    onChange(next);
  };

  return (
    <div className="dz-fxopts">
      <div className="dz-fxopts-h">Artwork settings</div>
      <div className="dz-fxopt">
        <span className="dz-fxopt-l">Palette</span>
        <div className="dz-live-palette-presets">
          {presets.map((preset) => {
            const active = slotLabels.every((_, index) => settings.colors[index] === preset.colors[index]);
            return (
              <button
                key={preset.name}
                type="button"
                className="dz-live-palette-preset"
                data-on={active ? '1' : '0'}
                title={preset.name}
                onClick={() => onChange({ ...values, colors: [...preset.colors] })}
              >
                <span style={{ background: preset.colors[0] }} />
                <span style={{ background: preset.colors[1] }} />
                <span style={{ background: preset.colors[2] }} />
                {preset.colors[3] ? <span style={{ background: preset.colors[3] }} /> : null}
                {preset.colors[4] ? <span style={{ background: preset.colors[4] }} /> : null}
                <em>{preset.name}</em>
              </button>
            );
          })}
        </div>
        <div className="dz-live-palette-colors">
          {slotLabels.map((label, index) => (
            <label key={label} className="dz-live-palette-slot">
              <span>{label}</span>
              <input
                type="color"
                value={settings.colors[index] ?? settings.colors[0]}
                onChange={(event) => {
                  const next = [...settings.colors];
                  next[index] = event.target.value;
                  onChange({ ...values, colors: next });
                }}
              />
            </label>
          ))}
        </div>
      </div>
      <EffectOptionsPanel
        kind={kind}
        accent={settings.colors[1] ?? settings.colors[0]}
        values={merged}
        schema={paramSchema}
        onChange={applyScalar}
      />
      <EffectOptionsPanel
        kind={`${kind}-shared`}
        accent={settings.colors[1] ?? settings.colors[0]}
        values={merged}
        schema={sharedSchema}
        onChange={applyScalar}
      />
    </div>
  );
}
