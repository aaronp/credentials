import type { EffectSchemaEntry } from '../effects/effect-defaults.js';
import { EFFECT_COLOR_SWATCHES } from './designer-catalog.js';

function formatValue(value: number, unit?: string): string {
  if (unit === 's') return `${Math.round(value * 10) / 10}${unit}`;
  if (unit) return `${Math.round(value * 100) / 100}${unit}`;
  return `${Math.round(value * 100) / 100}`;
}

function segmentLabel(option: string): string {
  if (option === 'rect') return 'Rectangle';
  if (option === 'circle') return 'Circle';
  return option.charAt(0).toUpperCase() + option.slice(1);
}

export function EffectOptionsPanel({
  accent,
  values,
  onChange,
  schema,
  onReset,
}: {
  readonly kind: string;
  readonly accent: string;
  readonly values: Record<string, unknown>;
  readonly onChange: (patch: Record<string, unknown>) => void;
  readonly schema: readonly EffectSchemaEntry[] | undefined;
  readonly onReset?: () => void;
}) {
  if (!schema) return null;

  return (
    <div className="dz-fxopts">
      <div className="dz-fxopts-h">
        <span>Effect settings</span>
        {onReset && (
          <button type="button" className="dz-fxopts-reset" onClick={onReset}>
            Reset
          </button>
        )}
      </div>
      {schema.map((row, index) => {
        if (row.kind === 'section') {
          return (
            <div key={`sec-${index}-${row.label}`} className="dz-fxopt-section">
              {row.label}
            </div>
          );
        }

        if (row.kind === 'color') {
          return (
            <div key={row.key} className="dz-fxopt dz-fxopt-inline dz-fxopt-wrap">
              <span className="dz-fxopt-l">{row.label}</span>
              <div className="dz-fxopt-swatches">
                {EFFECT_COLOR_SWATCHES.map((color, swatchIndex) => {
                  const active = (values[row.key] ?? null) === color;
                  return (
                    <button
                      key={swatchIndex}
                      type="button"
                      className="dz-fxopt-swatch"
                      data-on={active ? '1' : '0'}
                      title={color === null ? 'Use card accent' : color}
                      style={{
                        background:
                          color === null
                            ? `repeating-conic-gradient(${accent} 0deg 90deg, transparent 90deg 180deg) 0 0/12px 12px, ${accent}`
                            : color,
                      }}
                      onClick={() => onChange({ [row.key]: color })}
                    >
                      {color === null && <span className="dz-fxopt-auto">A</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }

        const value = values[row.key];
        if (row.kind === 'toggle') {
          return (
            <div key={row.key} className="dz-fxopt dz-fxopt-inline">
              <span className="dz-fxopt-l">{row.label}</span>
              <button
                type="button"
                className="dz-fxopt-toggle"
                role="switch"
                aria-checked={Boolean(value)}
                data-on={value ? '1' : '0'}
                onClick={() => onChange({ [row.key]: !value })}
              >
                <i />
              </button>
            </div>
          );
        }

        if (row.kind === 'segments') {
          const current = String(value ?? row.options?.[0] ?? '');
          return (
            <div key={row.key} className="dz-fxopt dz-fxopt-inline">
              <span className="dz-fxopt-l">{row.label}</span>
              <fieldset className="dz-fxopt-segments" aria-label={row.label}>
                {(row.options ?? []).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className="dz-fxopt-segment"
                    data-on={current === option ? '1' : '0'}
                    onClick={() => onChange({ [row.key]: option })}
                  >
                    {segmentLabel(option)}
                  </button>
                ))}
              </fieldset>
            </div>
          );
        }

        if (row.kind === 'select') {
          return (
            <div key={row.key} className="dz-fxopt dz-fxopt-inline">
              <span className="dz-fxopt-l">{row.label}</span>
              <select
                className="dz-fxopt-select"
                value={String(value ?? '')}
                onChange={(event) => onChange({ [row.key]: event.target.value })}
              >
                {(row.options ?? []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          );
        }

        const numeric = Number(value ?? 0);
        const display = formatValue(numeric, row.unit);

        return (
          <div key={row.key} className="dz-fxopt dz-fxopt-inline">
            <span className="dz-fxopt-l">{row.label}</span>
            <input
              type="range"
              min={row.min}
              max={row.max}
              step={row.step}
              value={numeric}
              onChange={(event) => onChange({ [row.key]: Number(event.target.value) })}
              className="dz-fxopt-slider"
            />
            <span className="dz-fxopt-v">{display}</span>
          </div>
        );
      })}
    </div>
  );
}
