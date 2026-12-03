import type { CredentialStyle } from '../../types.js';

export type StyleCatalogEntry = {
  readonly id: CredentialStyle;
  readonly label: string;
  readonly hint: string;
};

export type BorderCatalogEntry = {
  readonly id: string;
  readonly label: string;
};

export type StyleVariantEntry = {
  readonly id: string;
  readonly label: string;
};

export const STYLE_CATALOG: readonly StyleCatalogEntry[] = [
  { id: 'card', label: 'Card', hint: 'Layered wallet card' },
  { id: 'certificate', label: 'Certificate', hint: 'Parchment diploma + seal' },
  { id: 'note', label: 'Note', hint: 'Post-it memo' },
  { id: 'namebadge', label: 'Name badge', hint: 'Conference “Hello” tag' },
  { id: 'badge', label: 'Badge', hint: 'Studio emblem' },
  { id: 'ticket', label: 'Ticket', hint: 'Perforated event ticket' },
  { id: 'image', label: 'Image', hint: 'Your photo fills it' },
];

/** Primary styles shown in the designer pill picker. */
export const STYLE_PICKER: readonly StyleCatalogEntry[] = [
  { id: 'card', label: 'Card', hint: 'Layered wallet card' },
  { id: 'badge', label: 'Badge', hint: 'Studio emblem' },
  { id: 'ticket', label: 'Ticket', hint: 'Perforated event ticket' },
  { id: 'image', label: 'Image', hint: 'Your photo fills it' },
];

export const BORDER_CATALOG: readonly BorderCatalogEntry[] = [
  { id: 'none', label: 'None' },
  { id: 'hairline', label: 'Hairline' },
  { id: 'double', label: 'Double' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'ornate', label: 'Ornate' },
];

export const STYLE_VARIANTS: Record<CredentialStyle, readonly StyleVariantEntry[]> = {
  card: [],
  certificate: [
    { id: 'parchment', label: 'Parchment' },
    { id: 'elegant', label: 'Elegant (dark gold)' },
    { id: 'qualification', label: 'Qualification (blue)' },
    { id: 'simple', label: 'Simple (clean)' },
  ],
  note: [
    { id: 'postit', label: 'Post-it' },
    { id: 'torn', label: 'Torn paper' },
    { id: 'index', label: 'Index card' },
    { id: 'dark', label: 'Dark sticky' },
  ],
  namebadge: [
    { id: 'classic', label: 'Classic red' },
    { id: 'blue', label: 'Blue' },
    { id: 'green', label: 'Green' },
    { id: 'mono', label: 'Monochrome' },
  ],
  badge: [{ id: 'studio', label: 'Studio' }],
  ticket: [
    { id: 'festival', label: 'Festival' },
    { id: 'cinema', label: 'Cinema' },
    { id: 'boarding', label: 'Boarding pass' },
  ],
  image: [
    { id: 'full', label: 'Full bleed' },
    { id: 'polaroid', label: 'Polaroid' },
    { id: 'framed', label: 'Framed' },
    { id: 'circle', label: 'Circle' },
  ],
};

export function defaultVariant(style: CredentialStyle): string {
  return STYLE_VARIANTS[style]?.[0]?.id ?? '';
}
