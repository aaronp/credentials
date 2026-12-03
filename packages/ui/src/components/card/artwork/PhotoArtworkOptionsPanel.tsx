import { CardPhotoUploadSection } from './CardPhotoUploadSection.js';
import { CARD_PHOTO_FILL_SCHEMA, cardPhotoFillDefaultOptions } from './card-photo-settings.js';

export function PhotoArtworkOptionsPanel({
  values,
  onChange,
  onTakePhoto,
}: {
  readonly values: Readonly<Record<string, unknown>>;
  readonly onChange: (patch: Record<string, unknown>) => void;
  readonly onTakePhoto: () => void;
}) {
  return (
    <div className="dz-fxopts">
      <div className="dz-fxopts-h">Image settings</div>
      <CardPhotoUploadSection
        values={values}
        schema={CARD_PHOTO_FILL_SCHEMA}
        mode="fill"
        onChange={onChange}
        onTakePhoto={onTakePhoto}
      />
    </div>
  );
}

export { cardPhotoFillDefaultOptions as photoArtworkDefaultOptions };
