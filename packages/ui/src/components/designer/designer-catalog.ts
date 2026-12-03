import type { CredentialArtwork } from '../../types.js';
import { LIVE_ARTWORK_CATALOG } from '../card/artwork/live/live-artwork-defaults.js';

const STATIC_ARTWORK_CATALOG: readonly {
  readonly id: CredentialArtwork;
  readonly label: string;
  readonly hint: string;
}[] = [
  { id: 'ember', label: 'Ember', hint: 'Warm sun-flare gradient' },
  { id: 'parchment', label: 'Parchment', hint: 'Cream/maroon, ornate' },
  { id: 'cross', label: 'Cross', hint: 'Clinical white + red' },
  { id: 'civic', label: 'Civic', hint: 'Official chevron blue' },
  { id: 'matte', label: 'Matte', hint: 'Clean dark + accent bar' },
  { id: 'grid', label: 'Grid', hint: 'Technical node cluster' },
  { id: 'seal', label: 'Seal', hint: 'Concentric notary seal' },
  { id: 'duotone', label: 'Duotone', hint: 'Halftone bold blob' },
  { id: 'noir', label: 'Noir', hint: 'Terminal scan pattern' },
  { id: 'topo', label: 'Topo', hint: 'Topographic contour lines' },
  { id: 'photo', label: 'Image', hint: 'Your photo fills the card' },
];

export const ARTWORK_CATALOG: readonly {
  readonly id: CredentialArtwork;
  readonly label: string;
  readonly hint: string;
}[] = [...STATIC_ARTWORK_CATALOG, ...LIVE_ARTWORK_CATALOG];

export const ACCENT_SWATCHES: readonly string[] = [
  '#FF9900',
  '#DC2626',
  '#F59E0B',
  '#10B981',
  '#22D3EE',
  '#326CE5',
  '#7C5CFF',
  '#A855F7',
  '#F472B6',
  '#0F766E',
  '#B45309',
  '#8C1515',
];

export const CATEGORY_OPTIONS = [
  'Certification',
  'Degree',
  'Training',
  'Government ID',
  'Workplace',
  'Endorsement',
] as const;

export const EFFECT_COLOR_SWATCHES: readonly (string | null)[] = [
  null,
  '#FF6B00',
  '#FFD400',
  '#22D3EE',
  '#7C5CFF',
  '#34D399',
  '#F472B6',
  '#ffffff',
  '#A8C4FF',
];
