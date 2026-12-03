import type {
  CredentialArtwork,
  CredentialEffect,
  CredentialField,
  CredentialFieldValue,
  FieldColor,
  FieldDisplay,
  FieldFont,
  FieldPosition,
} from '../../types.js';
import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { FieldWithId } from '../../schema-form/schema-field-model.js';
import { Artwork } from '../card/artwork/Artwork.js';
import {
  CARD_DESIGN_H,
  CARD_DESIGN_W,
  FIELD_COLORS,
  FIELD_DISPLAYS,
  FIELD_FONTS,
  type FieldSource,
  ISSUANCE_SOURCES,
} from '../fields/field-defs.js';
import { schemaPathFieldType } from './designer-draft.js';

/** Select-option value encoding a field's value source. */
function valueSelOf(value: CredentialFieldValue): string {
  return value.kind === 'static' ? 'static' : `${value.kind}:${value.path}`;
}

function parseValueSel(sel: string, prev: CredentialFieldValue): CredentialFieldValue {
  if (sel === 'static') return { kind: 'static', text: prev.kind === 'static' ? prev.text : '' };
  const idx = sel.indexOf(':');
  const kind = sel.slice(0, idx);
  const path = sel.slice(idx + 1);
  return kind === 'issuance' ? { kind: 'issuance', path } : { kind: 'schema', path };
}

function valueLabel(value: CredentialFieldValue, dataSources: readonly FieldSource[]): string {
  if (value.kind === 'static') return value.text ? `“${value.text.slice(0, 18)}”` : 'empty';
  const catalog = value.kind === 'issuance' ? ISSUANCE_SOURCES : dataSources;
  return catalog.find((source) => source.key === value.path)?.label ?? value.path;
}

/** Compact row in the field list. */
export function FieldListRow({
  field,
  accent,
  selected,
  dataSources = [],
  onSelect,
}: {
  readonly field: CredentialField;
  readonly accent: string;
  readonly selected: boolean;
  readonly dataSources?: readonly FieldSource[];
  readonly onSelect: () => void;
}) {
  const kind = field.value.kind;
  const dotColor = kind === 'issuance' ? accent : kind === 'schema' ? '#8FC7FF' : '#e8902a';
  const icon = kind === 'static' ? '✎' : '⛓';
  const kindBadge = kind === 'issuance' ? 'ISSUE' : kind === 'schema' ? 'DATA' : 'TEXT';

  return (
    <div className="dz-fl-row" data-field={field.id} data-selected={selected ? '1' : '0'} onClick={onSelect}>
      <span className="dz-fl-dot" style={{ background: dotColor }} />
      <span className="dz-fl-name">{field.label}</span>
      <span className="dz-fl-spacer" />
      <span className="dz-fl-binding" data-mode={kind}>
        <span className="dz-fl-bicon">{icon}</span>
        <span className="dz-fl-btext">
          {kindBadge} · {valueLabel(field.value, dataSources)}
        </span>
      </span>
    </div>
  );
}

function defaultDynamicValue(dataSources: readonly FieldSource[]): CredentialFieldValue {
  if (dataSources.length > 0) return { kind: 'schema', path: dataSources[0].key };
  return { kind: 'issuance', path: ISSUANCE_SOURCES[0]!.key };
}

function booleanLabelPatch(field: CredentialField, key: 'true' | 'false', text: string): Partial<CredentialField> {
  const trimmed = text.trim();
  const next: { true?: string; false?: string } = { ...field.booleanLabels };
  if (trimmed) next[key] = trimmed;
  else delete next[key];
  // Omit the key entirely when empty — `booleanLabels: undefined` breaks canonical JSON hashing.
  return next.true || next.false ? { booleanLabels: next } : { booleanLabels: undefined };
}

/** One label + control row in the field settings panel. */
export function SettingRow({
  label,
  labelExtra,
  children,
}: {
  readonly label: string;
  readonly labelExtra?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className="dz-fset-row">
      <span className="dz-fset-l">
        {label}
        {labelExtra}
      </span>
      <div className="dz-fset-v">{children}</div>
    </div>
  );
}

/** Settings panel for the selected field. */
export function FieldSettingsPanel({
  field,
  accent,
  dateControl,
  dataSources = [],
  dataFields = [],
  onChange,
  onResetPosition,
}: {
  readonly field: CredentialField;
  readonly accent: string;
  readonly dateControl?: ReactNode;
  /** Data sources derived from the design's schema properties. */
  readonly dataSources?: readonly FieldSource[];
  /** Parsed schema properties — used to detect boolean data bindings. */
  readonly dataFields?: readonly FieldWithId[];
  readonly onChange: (field: CredentialField) => void;
  readonly onResetPosition?: () => void;
}) {
  const patch = (partial: Partial<CredentialField>) => {
    const next = { ...field, ...partial };
    // Drop cleared optional keys so they are not serialized as explicit undefined.
    if ('booleanLabels' in partial && partial.booleanLabels === undefined) {
      delete (next as { booleanLabels?: unknown }).booleanLabels;
    }
    onChange(next);
  };
  const toggleFlag = (key: 'caps' | 'bold' | 'italic' | 'pill' | 'border' | 'avatar') => patch({ [key]: !field[key] });
  const isStatic = field.value.kind === 'static';
  const isBooleanSchemaSource =
    !isStatic && field.value.kind === 'schema' && schemaPathFieldType(dataFields, field.value.path) === 'boolean';
  const colorInputRef = useRef<HTMLInputElement>(null);
  const customColorValue =
    field.colorCustom && /^#[0-9A-Fa-f]{6}$/.test(field.colorCustom)
      ? field.colorCustom
      : /^#[0-9A-Fa-f]{6}$/.test(accent)
        ? accent
        : '#7C5CFF';

  const x = field.position.kind === 'fixed' ? field.position.x : 0;
  const y = field.position.kind === 'fixed' ? field.position.y : 0;
  const setFixed = (next: { x?: number; y?: number }): FieldPosition => ({
    kind: 'fixed',
    x: Math.round(next.x ?? x),
    y: Math.round(next.y ?? y),
  });

  return (
    <div className="dz-fe-body">
      {dateControl}

      <SettingRow label="Value">
        <div className="dz-seg dz-seg-2 dz-fset-seg">
          <button
            type="button"
            data-on={!isStatic ? '1' : '0'}
            onClick={() => {
              if (!isStatic) return;
              patch({ value: defaultDynamicValue(dataSources) });
            }}
          >
            Dynamic
          </button>
          <button
            type="button"
            data-on={isStatic ? '1' : '0'}
            onClick={() => {
              if (isStatic) return;
              patch({ value: { kind: 'static', text: '' } });
            }}
          >
            Static
          </button>
        </div>
      </SettingRow>

      {isStatic ? (
        <SettingRow label="Text">
          <input
            className="dz-fe-input"
            value={field.value.text}
            placeholder="Type the text to show"
            onChange={(event) => patch({ value: { kind: 'static', text: event.target.value } })}
          />
        </SettingRow>
      ) : (
        <div className="dz-fset-source-group">
          <SettingRow label="Source">
            <select
              className="dz-fe-select dz-fe-source"
              value={valueSelOf(field.value)}
              onChange={(event) => {
                const nextValue = parseValueSel(event.target.value, field.value);
                const isBoolean =
                  nextValue.kind === 'schema' && schemaPathFieldType(dataFields, nextValue.path) === 'boolean';
                patch(isBoolean ? { value: nextValue } : { value: nextValue, booleanLabels: undefined });
              }}
            >
              <optgroup label="Issuance">
                {ISSUANCE_SOURCES.map((source) => (
                  <option key={source.key} value={`issuance:${source.key}`}>
                    {source.label} · issuance
                  </option>
                ))}
              </optgroup>
              {dataSources.length > 0 && (
                <optgroup label="Credential data">
                  {dataSources.map((source) => (
                    <option key={source.key} value={`schema:${source.key}`}>
                      {source.label} · schema
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </SettingRow>

          {isBooleanSchemaSource && (
            <div className="dz-fset-subgroup">
              <SettingRow label="When true">
                <input
                  className="dz-fe-input"
                  value={field.booleanLabels?.true ?? ''}
                  placeholder="true"
                  onChange={(event) => patch(booleanLabelPatch(field, 'true', event.target.value))}
                />
              </SettingRow>
              <SettingRow label="When false">
                <input
                  className="dz-fe-input"
                  value={field.booleanLabels?.false ?? ''}
                  placeholder="false"
                  onChange={(event) => patch(booleanLabelPatch(field, 'false', event.target.value))}
                />
              </SettingRow>
            </div>
          )}
        </div>
      )}

      <SettingRow label="Caption">
        <input
          className="dz-fe-input"
          value={field.caption ?? ''}
          placeholder="Optional on-card label"
          onChange={(event) => patch({ caption: event.target.value || undefined })}
        />
      </SettingRow>

      <SettingRow label="Show as">
        <div className="dz-flags">
          <button type="button" data-on={field.pill ? '1' : '0'} title="Pill" onClick={() => toggleFlag('pill')}>
            Pill
          </button>
          <button type="button" data-on={field.border ? '1' : '0'} title="Border" onClick={() => toggleFlag('border')}>
            Border
          </button>
          <button type="button" data-on={field.avatar ? '1' : '0'} title="Avatar" onClick={() => toggleFlag('avatar')}>
            Avatar
          </button>
        </div>
      </SettingRow>

      <SettingRow label="Display">
        <select
          className="dz-fe-select"
          value={field.format}
          onChange={(event) => patch({ format: event.target.value as FieldDisplay })}
        >
          {FIELD_DISPLAYS.map((display) => (
            <option key={display.value} value={display.value}>
              {display.label}
            </option>
          ))}
        </select>
      </SettingRow>

      {field.format === 'truncated' && (
        <SettingRow label="Max chars">
          <div className="dz-fe-slider-wrap">
            <input
              type="range"
              min={4}
              max={48}
              step={1}
              value={field.truncateAt ?? 18}
              onChange={(event) => patch({ truncateAt: Number(event.target.value) })}
            />
            <span className="dz-fe-num">{field.truncateAt ?? 18}</span>
          </div>
        </SettingRow>
      )}

      <SettingRow label="Font">
        <select
          className="dz-fe-fontsel"
          value={field.font}
          style={{ fontFamily: FIELD_FONTS.find((font) => font.value === field.font)?.css ?? 'inherit' }}
          onChange={(event) => patch({ font: event.target.value as FieldFont })}
        >
          {FIELD_FONTS.map((font) => (
            <option key={font.value} value={font.value} style={{ fontFamily: font.css ?? 'inherit' }}>
              {font.label}
            </option>
          ))}
        </select>
      </SettingRow>

      <SettingRow label="Style">
        <div className="dz-typo">
          <button
            type="button"
            className="dz-typo-b"
            data-on={field.bold ? '1' : '0'}
            title="Bold"
            onClick={() => toggleFlag('bold')}
          >
            B
          </button>
          <button
            type="button"
            className="dz-typo-i"
            data-on={field.italic ? '1' : '0'}
            title="Italic"
            onClick={() => toggleFlag('italic')}
          >
            I
          </button>
          <button
            type="button"
            className="dz-typo-c"
            data-on={field.caps ? '1' : '0'}
            title="All caps"
            onClick={() => toggleFlag('caps')}
          >
            AA
          </button>
        </div>
      </SettingRow>

      <SettingRow label="Size">
        <div className="dz-fe-slider-wrap">
          <input
            type="range"
            min={0.4}
            max={4}
            step={0.05}
            value={field.scale}
            onChange={(event) => patch({ scale: Number(event.target.value) })}
          />
          <span className="dz-fe-num">{Math.round(field.scale * 100)}%</span>
        </div>
      </SettingRow>

      <SettingRow label="Color">
        <div className="dz-fe-colors">
          {FIELD_COLORS.map((color) => (
            <button
              key={color.value}
              type="button"
              className="dz-fe-color"
              data-on={field.color === color.value ? '1' : '0'}
              title={color.label}
              style={{
                background:
                  color.css === null
                    ? 'repeating-conic-gradient(#888 0deg 90deg, #bbb 90deg 180deg) 0 0/8px 8px'
                    : color.css === 'var(--accent)'
                      ? accent
                      : color.css,
              }}
              onClick={() => patch({ color: color.value as FieldColor, colorCustom: undefined })}
            >
              {color.value === 'auto' && <span className="dz-fe-color-a">A</span>}
            </button>
          ))}
          <button
            type="button"
            className="dz-fe-color dz-fe-color-custom"
            data-on={field.color === 'custom' ? '1' : '0'}
            title="Custom color"
            style={field.color === 'custom' && field.colorCustom ? { background: field.colorCustom } : undefined}
            onClick={() => colorInputRef.current?.click()}
          >
            <span className="dz-fe-color-pick" aria-hidden="true" />
          </button>
          <input
            ref={colorInputRef}
            type="color"
            className="dz-fe-color-input"
            value={customColorValue}
            onChange={(event) => patch({ color: 'custom', colorCustom: event.target.value })}
          />
        </div>
      </SettingRow>

      <SettingRow
        label="Position"
        labelExtra={
          onResetPosition ? (
            <button type="button" className="dz-fe-reset" onClick={onResetPosition}>
              reset
            </button>
          ) : undefined
        }
      >
        <div className="dz-fe-xy">
          <label className="dz-fe-xy-f">
            <span>X</span>
            <input
              type="number"
              className="dz-fe-input"
              value={Math.round(x)}
              min={-40}
              max={CARD_DESIGN_W}
              onChange={(event) => patch({ position: setFixed({ x: Number(event.target.value) || 0 }) })}
            />
          </label>
          <label className="dz-fe-xy-f">
            <span>Y</span>
            <input
              type="number"
              className="dz-fe-input"
              value={Math.round(y)}
              min={-20}
              max={CARD_DESIGN_H}
              onChange={(event) => patch({ position: setFixed({ y: Number(event.target.value) || 0 }) })}
            />
          </label>
        </div>
      </SettingRow>

      <SliderRow
        label="Rotation"
        value={field.rotation}
        min={-45}
        max={45}
        unit="°"
        onChange={(value) => patch({ rotation: value })}
      />
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly unit: string;
  readonly onChange: (value: number) => void;
}) {
  return (
    <SettingRow label={label}>
      <div className="dz-fe-slider-wrap">
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <span className="dz-fe-num">
          {value}
          {unit}
        </span>
      </div>
    </SettingRow>
  );
}

export function ArtworkThumb({
  kind,
  accent,
  label,
  active,
  onClick,
  options,
}: {
  readonly kind: CredentialArtwork;
  readonly accent: string;
  readonly label: string;
  readonly active: boolean;
  readonly onClick: () => void;
  readonly options?: Readonly<Record<string, unknown>>;
}) {
  return (
    <button type="button" className="dz-thumb" data-on={active ? '1' : '0'} onClick={onClick}>
      <div className="dz-thumb-art">
        <div className="dz-thumb-art-real">
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 7 }}>
            <Artwork kind={kind} accent={accent} seed={`thumb-${kind}`} variant="thumb" options={options} />
          </div>
        </div>
      </div>
      <span className="dz-thumb-l">{label}</span>
    </button>
  );
}

export function EffectThumb({
  kind,
  accent,
  label,
  hint,
  active,
  onClick,
}: {
  readonly kind: CredentialEffect | 'none';
  readonly accent: string;
  readonly label: string;
  readonly hint: string;
  readonly active: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button type="button" className="dz-thumb dz-thumb-fx" data-on={active ? '1' : '0'} onClick={onClick} title={hint}>
      <div className="dz-thumb-art">
        <div className="dz-thumb-art-real">
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 7 }}>
            <Artwork kind="matte" accent={accent} seed="thumb-matte" />
          </div>
          {kind !== 'none' ? (
            <div className="dz-thumb-fx-dot" style={{ background: accent }} aria-hidden="true" />
          ) : null}
        </div>
      </div>
      <span className="dz-thumb-l">{label}</span>
    </button>
  );
}
