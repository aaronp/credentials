import type {
  CredentialField,
  CredentialFieldValue,
  CredentialStyle,
  FieldColor,
  FieldDisplay,
  FieldFont,
  FieldPosition,
} from '../../types.js';

export type FieldSource = {
  /** Path stored on a computed value (e.g. 'issuer.name' for issuance, 'position' for schema). */
  readonly key: string;
  readonly label: string;
};

export type FieldFontOption = {
  readonly value: FieldFont;
  readonly label: string;
  readonly css: string | null;
};

export type FieldDisplayOption = {
  readonly value: FieldDisplay;
  readonly label: string;
};

export type FieldColorOption = {
  readonly value: FieldColor;
  readonly css: string | null;
  readonly label: string;
};

/** Issuance sources — available on every credential, regardless of schema. */
export const ISSUANCE_SOURCES: readonly FieldSource[] = [
  { key: 'issuer.name', label: 'Issuer name' },
  { key: 'issuer.id', label: 'Issuer ID' },
  { key: 'holder.name', label: 'Holder name' },
  { key: 'holder.title', label: 'Holder title' },
  { key: 'issued', label: 'Issue date' },
  { key: 'expires', label: 'Expiry date' },
  { key: 'revoked', label: 'Revocation date' },
  { key: 'status', label: 'Status' },
  { key: 'schemaId', label: 'Schema ID' },
];

/** Design coordinate space for the freeform card canvas — fixed positions are stored in this space. */
export const CARD_DESIGN_W = 640;
export const CARD_DESIGN_H = 404;

/** Center of the card canvas — where newly added fields appear. */
export const CARD_CENTER = { x: 276, y: 182 } as const;

export const FIELD_FONTS: readonly FieldFontOption[] = [
  { value: 'default', label: 'Default', css: null },
  { value: 'sans', label: 'Geist Sans', css: "'Geist', ui-sans-serif, system-ui, sans-serif" },
  { value: 'serif', label: 'Instrument Serif', css: "'Instrument Serif', 'Times New Roman', serif" },
  { value: 'mono', label: 'Geist Mono', css: "'Geist Mono', ui-monospace, 'SF Mono', monospace" },
  { value: 'georgia', label: 'Georgia', css: "Georgia, 'Times New Roman', serif" },
  { value: 'system', label: 'System UI', css: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
];

export const FIELD_DISPLAYS: readonly FieldDisplayOption[] = [
  { value: 'full', label: 'As entered' },
  { value: 'truncated', label: 'Truncated' },
  { value: 'visualId', label: 'Visual ID' },
];

export const FIELD_COLORS: readonly FieldColorOption[] = [
  { value: 'auto', css: null, label: 'Auto' },
  { value: 'white', css: '#ffffff', label: 'White' },
  { value: 'ink', css: '#1a120a', label: 'Black' },
  { value: 'gray', css: '#9ca3af', label: 'Gray' },
  { value: 'accent', css: 'var(--accent)', label: 'Accent' },
  { value: 'amber', css: '#f59e0b', label: 'Amber' },
  { value: 'gold', css: '#E6B450', label: 'Gold' },
  { value: 'green', css: '#22c55e', label: 'Green' },
  { value: 'red', css: '#ef4444', label: 'Red' },
  { value: 'purple', css: '#a855f7', label: 'Purple' },
  { value: 'sky', css: '#38bdf8', label: 'Sky' },
];

/** Resolve a field's text color to a CSS color value (or null for auto). */
export function resolveFieldColorCss(field: Pick<CredentialField, 'color' | 'colorCustom'>): string | null {
  if (field.color === 'custom') {
    const hex = field.colorCustom?.trim();
    return hex && /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : null;
  }
  return FIELD_COLORS.find((item) => item.value === field.color)?.css ?? null;
}

const fixed = (x: number, y: number): FieldPosition => ({ kind: 'fixed', x, y });
const issuance = (path: string): CredentialFieldValue => ({ kind: 'issuance', path });
const staticText = (text: string): CredentialFieldValue => ({ kind: 'static', text });

/** Convert legacy %-based layout anchors to fixed design-space coordinates. */
export function pctToFixed(xPct: number, yPct: number): FieldPosition {
  return {
    kind: 'fixed',
    x: Math.round((xPct / 100) * CARD_DESIGN_W),
    y: Math.round((yPct / 100) * CARD_DESIGN_H),
  };
}

/** Legacy template layout anchors — used only to migrate relative field positions. */
export const LEGACY_STYLE_LAYOUTS: Partial<
  Record<CredentialStyle, Record<string, { readonly x: number; readonly y: number }>>
> = {
  certificate: {
    category: { x: 50, y: 15 },
    title: { x: 50, y: 28 },
    eyebrow: { x: 50, y: 45 },
    issuer: { x: 50, y: 58 },
  },
  note: { category: { x: 23, y: 31 }, title: { x: 23, y: 45 }, eyebrow: { x: 23, y: 62 }, issuer: { x: 77, y: 80 } },
  namebadge: {
    title: { x: 50, y: 57 },
    eyebrow: { x: 50, y: 76 },
    issuer: { x: 50, y: 90 },
    category: { x: 50, y: 90 },
  },
  badge: {
    badgeTop: { x: 50, y: 40 },
    badgeMain: { x: 50, y: 62 },
    issuer: { x: 50, y: 96 },
    issued: { x: 6, y: 95 },
    expires: { x: 94, y: 95 },
    category: { x: 50, y: 6 },
    eyebrow: { x: 50, y: 88 },
    title: { x: 50, y: 50 },
    holder: { x: 50, y: 90 },
    credentialId: { x: 50, y: 99 },
  },
  ticket: { category: { x: 7, y: 24 }, title: { x: 7, y: 45 }, eyebrow: { x: 7, y: 64 }, issuer: { x: 7, y: 82 } },
  image: { category: { x: 6, y: 70 }, title: { x: 6, y: 82 }, issuer: { x: 6, y: 92 }, eyebrow: { x: 94, y: 10 } },
};

function layoutPct(style: CredentialStyle, fieldId: string, fallbackX: number, fallbackY: number): FieldPosition {
  const anchor = LEGACY_STYLE_LAYOUTS[style]?.[fieldId];
  return pctToFixed(anchor?.x ?? fallbackX, anchor?.y ?? fallbackY);
}

function field(
  id: string,
  label: string,
  value: CredentialFieldValue,
  position: FieldPosition,
  extra: Partial<CredentialField> = {},
): CredentialField {
  return {
    id,
    label,
    value,
    position,
    scale: 1,
    rotation: 0,
    font: 'default',
    color: 'auto',
    format: 'full',
    truncateAt: 18,
    ...extra,
  };
}

const CARD_PRESET: readonly CredentialField[] = [
  field('mark', 'Issuer mark', staticText('OF'), fixed(30, 28), { border: true, caps: true, bold: true, scale: 0.78 }),
  field('issuer', 'Issuer name', staticText('Your organization'), fixed(100, 36), { bold: true, scale: 0.9 }),
  field('category', 'Category', staticText('Certification'), fixed(100, 64), { caps: true, scale: 0.66 }),
  field('eyebrow', 'Eyebrow', staticText('Certification'), fixed(30, 110), { caps: true, bold: true, scale: 0.74 }),
  field('status', 'Status', issuance('status'), fixed(486, 30), { pill: true, scale: 0.85 }),
  field('title', 'Title', staticText('New credential'), fixed(30, 152), { font: 'serif', scale: 3 }),
  field('holder', 'Holder', issuance('holder.name'), fixed(30, 300), { avatar: true, caption: 'Cardholder', scale: 0.9 }),
  field('issued', 'Issue date', issuance('issued'), fixed(340, 320), { caption: 'Issued', scale: 0.9 }),
  field('expires', 'Expiry', issuance('expires'), fixed(430, 320), { caption: 'Term', scale: 0.9 }),
];

const DOC_PRESET: readonly CredentialField[] = [
  field('category', 'Category', staticText('Certification'), layoutPct('certificate', 'category', 50, 15), {
    caps: true,
    bold: true,
  }),
  field('title', 'Title', staticText('New credential'), layoutPct('certificate', 'title', 50, 28), {
    font: 'serif',
    scale: 1.4,
  }),
  field('eyebrow', 'Eyebrow', staticText('Certification'), layoutPct('certificate', 'eyebrow', 50, 45), { caps: true }),
  field('issuer', 'Issuer name', staticText('Your organization'), layoutPct('certificate', 'issuer', 50, 58), {
    bold: true,
  }),
];

const NOTE_TILT = 1;

const CREDENTIAL_FIELD_PRESETS: Record<CredentialStyle, readonly CredentialField[]> = {
  card: CARD_PRESET,
  certificate: DOC_PRESET,
  note: [
    field('category', 'Category', staticText('Certification'), layoutPct('note', 'category', 23, 31), {
      caps: true,
      bold: true,
      rotation: NOTE_TILT,
    }),
    field('title', 'Title', staticText('New credential'), layoutPct('note', 'title', 23, 45), {
      bold: true,
      font: 'serif',
      scale: 1.2,
      rotation: NOTE_TILT,
    }),
    field('eyebrow', 'Eyebrow', staticText('Certification'), layoutPct('note', 'eyebrow', 23, 62), {
      rotation: NOTE_TILT,
    }),
    field('issuer', 'Issuer name', staticText('Your organization'), layoutPct('note', 'issuer', 77, 80), {
      italic: true,
      rotation: NOTE_TILT,
    }),
  ],
  namebadge: [
    field('title', 'Title', staticText('New credential'), layoutPct('namebadge', 'title', 50, 57), { scale: 1.3 }),
    field('eyebrow', 'Eyebrow', staticText('Certification'), layoutPct('namebadge', 'eyebrow', 50, 76), { bold: true }),
    field('issuer', 'Issuer name', staticText('Your organization'), layoutPct('namebadge', 'issuer', 50, 90), {
      caps: true,
      bold: true,
      scale: 0.85,
    }),
  ],
  badge: [
    field('badgeTop', 'Top label', staticText('Certification'), layoutPct('badge', 'badgeTop', 50, 40), {
      caps: true,
      bold: true,
      scale: 0.75,
    }),
    field('badgeMain', 'Main label', staticText('New credential'), layoutPct('badge', 'badgeMain', 50, 62), {
      caps: true,
      bold: true,
      scale: 1.2,
    }),
    field('issuer', 'Issuer name', staticText('Your organization'), layoutPct('badge', 'issuer', 50, 96), {
      bold: true,
      scale: 0.8,
    }),
    field('issued', 'Issue date', issuance('issued'), layoutPct('badge', 'issued', 6, 95), {
      caption: 'Issued',
      scale: 0.7,
    }),
    field('expires', 'Expiry', issuance('expires'), layoutPct('badge', 'expires', 94, 95), { caption: 'Term', scale: 0.7 }),
  ],
  ticket: [
    field('category', 'Category', staticText('Certification'), layoutPct('ticket', 'category', 7, 24), {
      caps: true,
      bold: true,
    }),
    field('title', 'Title', staticText('New credential'), layoutPct('ticket', 'title', 7, 45), {
      caps: true,
      bold: true,
      scale: 1.2,
    }),
    field('eyebrow', 'Eyebrow', staticText('Certification'), layoutPct('ticket', 'eyebrow', 7, 64)),
    field('issuer', 'Issuer name', staticText('Your organization'), layoutPct('ticket', 'issuer', 7, 82)),
  ],
  image: [
    field('category', 'Category', staticText('Certification'), layoutPct('image', 'category', 6, 70), {
      caps: true,
      bold: true,
    }),
    field('title', 'Title', staticText('New credential'), layoutPct('image', 'title', 6, 82), {
      font: 'serif',
      scale: 1.1,
    }),
    field('issuer', 'Issuer name', staticText('Your organization'), layoutPct('image', 'issuer', 6, 92), {
      bold: true,
    }),
  ],
};

/** A fresh copy of the reference fields for a style (deep-copied value/position). */
export function presetFieldsForStyle(style: CredentialStyle): CredentialField[] {
  const preset = CREDENTIAL_FIELD_PRESETS[style] ?? CREDENTIAL_FIELD_PRESETS.card;
  return preset.map((entry) => ({ ...entry, value: { ...entry.value }, position: { ...entry.position } }));
}

/** Migrate persisted relative positions to fixed canvas coordinates. */
export function normalizeFieldsForStyle(fields: readonly CredentialField[], style: CredentialStyle): CredentialField[] {
  const layouts = LEGACY_STYLE_LAYOUTS[style] ?? {};
  let fallbackIndex = 0;

  return fields.map((entry) => {
    if (entry.position.kind === 'fixed') {
      return { ...entry, value: { ...entry.value }, position: { ...entry.position } };
    }

    const anchor = layouts[entry.id];
    const dx = entry.position.dx;
    const dy = entry.position.dy;
    const xPct = (anchor?.x ?? 50) + dx;
    const yPct = (anchor?.y ?? 22 + fallbackIndex * 11) + dy;
    if (!anchor) fallbackIndex++;

    return {
      ...entry,
      value: { ...entry.value },
      position: pctToFixed(xPct, yPct),
    };
  });
}

/** A blank user-added text field, centered on the card canvas. */
export function newCredentialField(id: string): CredentialField {
  return field(id, 'New field', staticText('New field'), fixed(CARD_CENTER.x, CARD_CENTER.y));
}
