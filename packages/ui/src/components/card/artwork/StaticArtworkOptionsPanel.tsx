import { type ReactNode, useState } from 'react';
import { CardPhotoUploadSection } from './CardPhotoUploadSection.js';
import { CARD_PHOTO_OVERLAY_SCHEMA, hasCardPhotoImage } from './card-photo-settings.js';
import { isStaticArtwork, resolveStaticArtworkSettings, type StaticSvgArtwork } from './static-artwork-defaults.js';

function ColorPickerRow({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  return (
    <label className="dz-color-inline">
      <span className="dz-color-inline-l">{label}</span>
      <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function FxoptsCollapsible({
  label,
  defaultOpen,
  children,
}: {
  readonly label: string;
  readonly defaultOpen?: boolean;
  readonly children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen ?? false);

  return (
    <div className="dz-fxopts-collapsible">
      <button type="button" className="dz-fxopts-collapsible-h" onClick={() => setOpen((value) => !value)}>
        <svg
          className="dz-sec-chev"
          data-open={open ? '1' : '0'}
          width="10"
          height="10"
          viewBox="0 0 10 10"
          aria-hidden="true"
        >
          <path
            d="M3 1l4 4-4 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>{label}</span>
      </button>
      {open && <div className="dz-fxopts-collapsible-body">{children}</div>}
    </div>
  );
}

export function StaticArtworkOptionsPanel({
  kind,
  accent,
  values,
  onChange,
  onAccentChange,
  onTakePhoto,
}: {
  readonly kind: StaticSvgArtwork;
  readonly accent: string;
  readonly values: Readonly<Record<string, unknown>>;
  readonly onChange: (patch: Record<string, unknown>) => void;
  readonly onAccentChange: (accent: string) => void;
  readonly onTakePhoto: () => void;
}) {
  if (!isStaticArtwork(kind)) return null;

  const settings = resolveStaticArtworkSettings(kind, values);
  const hasPhoto = hasCardPhotoImage(values);

  return (
    <div className="dz-fxopts">
      <div className="dz-fxopts-h">Artwork settings</div>
      <ColorPickerRow
        label="Background"
        value={settings.background}
        onChange={(background) => onChange({ background })}
      />
      <ColorPickerRow label="Foreground" value={accent} onChange={onAccentChange} />
      <FxoptsCollapsible label="Photo" defaultOpen={hasPhoto}>
        <CardPhotoUploadSection
          values={values}
          schema={CARD_PHOTO_OVERLAY_SCHEMA}
          mode="overlay"
          onChange={onChange}
          onTakePhoto={onTakePhoto}
        />
      </FxoptsCollapsible>
    </div>
  );
}
