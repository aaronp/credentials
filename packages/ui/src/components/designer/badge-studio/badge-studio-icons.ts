/** Lucide-style 24×24 path markup used by badge icon layers. */
export const BADGE_ICONS: Readonly<Record<string, string>> = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  bot: '<rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><path d="M8 16h.01M16 16h.01"/>',
  globe:
    '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  crown: '<path d="M2 6l4 11h12l4-11-6 5-4-7-4 7-6-5z"/><path d="M6 21h12"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  heart:
    '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  flame:
    '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3 0 1.25 1 2.5 2.5 2.5z"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  sparkle: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  mountain: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  fingerprint:
    '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .13-5.35 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
  graduation: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
};

export const BADGE_SHAPE_KINDS = [
  'circle',
  'hexagon',
  'octagon',
  'shield',
  'pentagon',
  'diamond',
  'roundsquare',
  'star',
  'burst',
  'rosette',
] as const;

export type BadgeShapeKind = (typeof BADGE_SHAPE_KINDS)[number];

export const BADGE_FONTS: Readonly<Record<string, string>> = {
  sans: 'Instrument Sans, Helvetica, Arial, sans-serif',
  grotesk: 'Space Grotesk, Helvetica, Arial, sans-serif',
  rubik: 'Rubik, Helvetica, Arial, sans-serif',
  unbounded: 'Unbounded, Helvetica, Arial, sans-serif',
  archivo: 'Archivo Black, Arial Black, sans-serif',
  oswald: 'Oswald, Arial Narrow, sans-serif',
  bebas: 'Bebas Neue, Impact, sans-serif',
  serif: 'Bitter, Georgia, serif',
  playfair: 'Playfair Display, Georgia, serif',
  cinzel: 'Cinzel, Georgia, serif',
  mono: 'JetBrains Mono, Menlo, monospace',
  pacifico: 'Pacifico, cursive',
};

export const BADGE_FONT_LABELS: Readonly<Record<keyof typeof BADGE_FONTS, string>> = {
  sans: 'Instrument Sans',
  grotesk: 'Space Grotesk',
  rubik: 'Rubik',
  unbounded: 'Unbounded',
  archivo: 'Archivo Black',
  oswald: 'Oswald (condensed)',
  bebas: 'Bebas Neue (display)',
  serif: 'Bitter (slab)',
  playfair: 'Playfair Display',
  cinzel: 'Cinzel (engraved)',
  mono: 'JetBrains Mono',
  pacifico: 'Pacifico (script)',
};

export const BADGE_TIERS = {
  bronze: ['#F0B27A', '#8A4B22', '#5E3216'],
  silver: ['#F4F6F9', '#8E96A3', '#4A505C'],
  gold: ['#FCE38A', '#C8901E', '#6E4A0B'],
} as const;

export type BadgeTier = 'none' | keyof typeof BADGE_TIERS;
