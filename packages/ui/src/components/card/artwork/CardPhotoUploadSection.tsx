import { EffectOptionsPanel } from '../../designer/EffectOptionsPanel.js';
import { ImageFxIconButton, imagePasteShortcutLabel } from '../../designer/ImageFxIconButton.js';
import { ImageUploadButton } from '../../designer/ImageUploadButton.js';
import { handleImagePasteEvent, PasteImageButton } from '../../designer/PasteImageButton.js';
import type { EffectSchemaEntry } from '../../effects/effect-defaults.js';
import {
  cardPhotoFillDefaultOptions,
  cardPhotoOverlayDefaultOptions,
  cardPhotoResetAdjustments,
  hasCardPhotoImage,
  resolveCardPhotoSettings,
} from './card-photo-settings.js';

export function CardPhotoUploadSection({
  values,
  schema,
  mode,
  onChange,
  onTakePhoto,
}: {
  readonly values: Readonly<Record<string, unknown>>;
  readonly schema: readonly EffectSchemaEntry[];
  readonly mode: 'fill' | 'overlay';
  readonly onChange: (patch: Record<string, unknown>) => void;
  readonly onTakePhoto: () => void;
}) {
  const settings = resolveCardPhotoSettings(values, mode);
  const pasteShortcut = imagePasteShortcutLabel();

  const seedDefaults = () => (mode === 'overlay' ? cardPhotoOverlayDefaultOptions() : cardPhotoFillDefaultOptions());

  const pickImage = (dataUrl: string, name?: string) =>
    onChange({
      ...(hasCardPhotoImage(values) ? {} : seedDefaults()),
      imageUrl: dataUrl,
      imageName: name ?? null,
    });

  return (
    <>
      <div
        className="dz-fximg"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: focus target for Cmd/Ctrl+V image paste
        tabIndex={0}
        title={`Focus here to paste an image (${pasteShortcut})`}
        onPaste={(event) => handleImagePasteEvent(event, pickImage)}
      >
        {settings.imageUrl && <img className="dz-fximg-thumb" src={settings.imageUrl} alt="" />}
        <div className="dz-fximg-actions">
          <ImageUploadButton hasImage={Boolean(settings.imageUrl)} onPick={pickImage} />
          <PasteImageButton onPick={pickImage} />
          <ImageFxIconButton title="Take photo" onClick={onTakePhoto}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 7h3l2-2h6l2 2h3v12H4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </ImageFxIconButton>
          {settings.imageUrl && (
            <ImageFxIconButton
              variant="remove"
              title="Remove image"
              onClick={() => onChange({ imageUrl: null, imageName: null })}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path d="M6 7l1 13h10l1-13" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              </svg>
            </ImageFxIconButton>
          )}
        </div>
      </div>
      {settings.imageName && <span className="dz-fximg-meta dz-fximg-meta-block">{settings.imageName}</span>}
      {hasCardPhotoImage(values) && (
        <EffectOptionsPanel
          kind="card-photo"
          accent="#7C5CFF"
          values={values}
          schema={schema}
          onChange={onChange}
          onReset={() => onChange(cardPhotoResetAdjustments(mode, values))}
        />
      )}
    </>
  );
}
