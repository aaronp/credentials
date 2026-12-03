import {
  CARD_PHOTO_FILL_SCHEMA,
  type CardPhotoSettings,
  cardPhotoFillDefaultOptions,
  resolveCardPhotoSettings,
} from './card-photo-settings.js';

export type PhotoArtworkSettings = CardPhotoSettings;

export const PHOTO_ARTWORK_PARAM_SCHEMA = CARD_PHOTO_FILL_SCHEMA;

export function photoArtworkDefaultOptions(): Record<string, unknown> {
  return cardPhotoFillDefaultOptions();
}

export function resolvePhotoArtworkSettings(options?: Readonly<Record<string, unknown>>): PhotoArtworkSettings {
  return resolveCardPhotoSettings(options);
}
