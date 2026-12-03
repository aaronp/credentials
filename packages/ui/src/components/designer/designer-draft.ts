import {
  type BackOfCardCredentialData,
  type BackOfCardStatus,
  type CredentialArtwork,
  type CredentialDesign,
  type CredentialDisplaySettings,
  type CredentialEffect,
  type CredentialField,
  type CredentialStyle,
  type HolderView,
  isLiveArtwork,
  isPhotoArtwork,
  type SpotlightOptions,
  type WalletCredentialCard,
} from '../../types.js';
import {
  buildFieldSchema,
  type FieldWithId,
  parseSchemaProperty,
} from '../../schema-form/schema-field-model.js';
import { liveArtworkDefaultOptions } from '../card/artwork/live/live-artwork-defaults.js';
import { photoArtworkDefaultOptions } from '../card/artwork/photo-artwork-defaults.js';
import { isStaticArtwork, staticArtworkDefaultOptions } from '../card/artwork/static-artwork-defaults.js';
import { type FieldSource, normalizeFieldsForStyle, presetFieldsForStyle } from '../fields/field-defs.js';

function schemaTitleFromDataSchema(dataSchema: Readonly<Record<string, unknown>> | null | undefined): string | undefined {
  const title = dataSchema?.title;
  return typeof title === 'string' && title.trim() ? title.trim() : undefined;
}

/** Stand-in holder for previews — the real holder is only known at issuance. */
export const DESIGN_PREVIEW_HOLDER: HolderView = {
  id: 'design-holder',
  name: 'Credential holder',
  title: 'Assigned at issuance',
  avatarColor: '#7C5CFF',
};

/** Holder for designer preview — reflects test issuance back metadata when present. */
export function designPreviewHolder(back: BackOfCardCredentialData): HolderView {
  return {
    id: back.holder.id ?? DESIGN_PREVIEW_HOLDER.id,
    name: back.holder.name ?? DESIGN_PREVIEW_HOLDER.name,
    title: DESIGN_PREVIEW_HOLDER.title,
    avatarColor: DESIGN_PREVIEW_HOLDER.avatarColor,
  };
}

export type DesignerSchemaSource = 'existing' | 'inline';

export type DesignerDraft = {
  readonly category: string;
  readonly style: CredentialStyle;
  readonly styleVariant: string;
  readonly badgeOptions: Record<string, unknown>;
  readonly borderStyle: string;
  readonly statusHidden: boolean;
  readonly styleImage: string | null;
  readonly artwork: CredentialArtwork;
  readonly artworkOptions: Record<string, unknown>;
  readonly effect: CredentialEffect;
  readonly effectOptions: Record<string, unknown>;
  readonly spotlight: SpotlightOptions;
  readonly fields: readonly CredentialField[];
  readonly accent: string;
  readonly issued: string;
  readonly expires: string;
  readonly description: string;
  readonly schemaSource: DesignerSchemaSource;
  /** Id of the selected existing schema; the design will be keyed by it. */
  readonly schemaId: string | null;
  /** Schema properties — inline-edited, or parsed from the selected schema. */
  readonly dataFields: readonly FieldWithId[];
  /** Raw JSON schema of the selected existing schema (cached for saving). */
  readonly existingDataSchema: Readonly<Record<string, unknown>> | null;
};

export function blankDesignerDraft(): DesignerDraft {
  return {
    category: 'Certification',
    style: 'card',
    styleVariant: '',
    badgeOptions: {},
    borderStyle: 'none',
    statusHidden: false,
    styleImage: null,
    artwork: 'ember',
    artworkOptions: {},
    effect: 'none',
    effectOptions: {},
    spotlight: { on: true, intensity: 1, radius: 280 },
    fields: presetFieldsForStyle('card'),
    accent: '#FF9900',
    issued: new Date().toISOString().slice(0, 10),
    expires: '',
    description: '',
    schemaSource: 'existing',
    schemaId: null,
    dataFields: [],
    existingDataSchema: null,
  };
}

function fieldById(fields: readonly CredentialField[], id: string): CredentialField | undefined {
  return fields.find((field) => field.id === id);
}

/** Static text of a field by id, or '' when the field is missing / computed. */
function staticFieldValue(fields: readonly CredentialField[], id: string): string {
  const field = fieldById(fields, id);
  return field && field.value.kind === 'static' ? (field.value.text ?? '').trim() : '';
}

function backStatusToCredentialStatus(status: BackOfCardStatus): WalletCredentialCard['status'] {
  return status === 'issued' ? 'valid' : status;
}

/** Preview back-of-card metadata from the current designer draft (before test overrides). */
export function previewBackFromDraft(draft: DesignerDraft): BackOfCardCredentialData {
  const issuerV = staticFieldValue(draft.fields, 'issuer') || 'Your organization';
  const credentialId = draft.schemaId ? `DESIGN-${draft.schemaId.slice(0, 8).toUpperCase()}` : 'DESIGN-NEW';
  return {
    description: draft.description || 'Describe what this credential attests. This appears on the back of the card.',
    issuer: { name: issuerV },
    holder: { name: DESIGN_PREVIEW_HOLDER.name, id: credentialId },
    signatures: [],
    issueDate: draft.issued || new Date().toISOString().slice(0, 10),
    ...(draft.expires ? { expiryDate: draft.expires } : {}),
    status: 'issued',
    ...(draft.schemaId ? { schemaId: draft.schemaId } : {}),
    credentialId,
  };
}

export function draftToPreviewCredential(
  draft: DesignerDraft,
  testData?: Readonly<Record<string, unknown>>,
  testBack?: BackOfCardCredentialData | null,
): WalletCredentialCard {
  const titleV = staticFieldValue(draft.fields, 'title') || 'New credential';
  const eyebrowV = staticFieldValue(draft.fields, 'eyebrow') || draft.category;
  const categoryV = staticFieldValue(draft.fields, 'category') || draft.category || 'Certification';

  const credentialId = draft.schemaId ? `DESIGN-${draft.schemaId.slice(0, 8).toUpperCase()}` : 'DESIGN-NEW';
  const back = testBack ?? previewBackFromDraft(draft);
  const previewHolder = designPreviewHolder(back);

  // Issuance fields resolve from top-level credential + holder views, not only static field text.
  const issuerV = back.issuer.name?.trim() || staticFieldValue(draft.fields, 'issuer') || 'Your organization';
  const markV =
    staticFieldValue(draft.fields, 'mark') ||
    (issuerV
      ? issuerV
          .split(' ')
          .map((word) => word[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      : '★');

  return {
    id: draft.schemaId ?? 'draft',
    title: titleV,
    eyebrow: eyebrowV,
    issuer: issuerV,
    issuerShort: issuerV.split(' ')[0] ?? issuerV,
    issuerMark: markV,
    holderId: previewHolder.id,
    category: categoryV,
    style: draft.style,
    styleVariant: draft.styleVariant,
    badgeOptions: draft.badgeOptions,
    borderStyle: draft.borderStyle,
    statusHidden: draft.statusHidden,
    styleImage: draft.styleImage,
    artwork: draft.artwork,
    artworkOptions: draft.artworkOptions,
    effect: draft.effect,
    effectOptions: draft.effectOptions,
    spotlight: draft.spotlight,
    accent: draft.accent,
    issued: back.issueDate,
    expires: back.expiryDate ?? null,
    status: backStatusToCredentialStatus(back.status),
    credentialId,
    description: back.description,
    back,
    auditLog: [],
    related: [],
    evidence: [],
    fields: draft.fields,
    schemaId: back.schemaId ?? draft.schemaId ?? undefined,
    data: testData && Object.keys(testData).length > 0 ? testData : undefined,
    schema: (draft.existingDataSchema ?? undefined) as WalletCredentialCard['schema'],
  };
}

/** Builds a JSON schema from the inline data fields (mirrors the /v1/schemas/new builder). */
export function draftDataSchema(draft: DesignerDraft): Record<string, unknown> | null {
  const named = draft.dataFields.filter((field) => field.name);
  if (named.length === 0) return null;
  const properties: Record<string, unknown> = {};
  for (const field of named) {
    properties[field.name] = buildFieldSchema(field);
  }
  const required = named.filter((field) => field.required).map((field) => field.name);
  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: credentialIdentityName(draft),
    type: 'object',
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
}

export function designName(draft: DesignerDraft): string {
  return staticFieldValue(draft.fields, 'title') || 'New credential';
}

/** Persisted design identity — schema title/id when bound, else legacy card title. */
export function credentialIdentityName(
  draft: Pick<DesignerDraft, 'schemaId' | 'existingDataSchema' | 'fields'>,
): string {
  if (draft.schemaId) {
    return schemaTitleFromDataSchema(draft.existingDataSchema) ?? draft.schemaId;
  }
  return designName(draft as DesignerDraft);
}

/** Flatten schema properties into dotted data paths for dynamic field binding. */
function flattenDataFieldSources(fields: readonly FieldWithId[], prefix = ''): readonly FieldSource[] {
  const out: FieldSource[] = [];
  for (const field of fields) {
    if (!field.name) continue;
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    if (field.type === 'object' && field.fields?.length) {
      out.push(...flattenDataFieldSources(field.fields, path));
    } else if (field.type !== 'schema') {
      out.push({ key: path, label: path });
    }
  }
  return out;
}

/** Schema data sources contributed by the design's schema properties. */
export function dataFieldSources(draft: DesignerDraft): readonly FieldSource[] {
  return flattenDataFieldSources(draft.dataFields);
}

/** Resolve the schema field type for a dotted data path (e.g. `Address.active`). */
export function schemaPathFieldType(dataFields: readonly FieldWithId[], path: string): FieldWithId['type'] | null {
  const segments = path.split('.');
  let siblings = dataFields;
  let field: FieldWithId | undefined;
  for (const segment of segments) {
    field = siblings.find((entry) => entry.name === segment);
    if (!field) return null;
    if (segment !== segments.at(-1)) {
      if (field.type !== 'object' || !field.fields?.length) return null;
      siblings = field.fields;
    }
  }
  return field?.type ?? null;
}

/** Extracts pure display settings from the designer state (no schema, no holder). */
export function draftToDisplaySettings(draft: DesignerDraft): CredentialDisplaySettings {
  return {
    name: credentialIdentityName(draft),
    category: staticFieldValue(draft.fields, 'category') || draft.category || 'Certification',
    description: draft.description,
    style: draft.style,
    styleVariant: draft.styleVariant,
    badgeOptions: draft.badgeOptions,
    borderStyle: draft.borderStyle,
    statusHidden: draft.statusHidden,
    styleImage: draft.styleImage,
    artwork: draft.artwork,
    artworkOptions: draft.artworkOptions,
    accent: draft.accent,
    effect: draft.effect,
    effectOptions: draft.effectOptions,
    spotlight: draft.spotlight,
    fields: draft.fields,
  };
}

/** The designer's output value: display plus the current schema choice. */
export function draftToDesign(draft: DesignerDraft): CredentialDesign {
  return {
    display: draftToDisplaySettings(draft),
    schemaId: draft.schemaId,
    schema: (draft.existingDataSchema as CredentialDesign['schema']) ?? null,
  };
}

export function dataFieldsFromSchema(schema: Readonly<Record<string, unknown>> | null): FieldWithId[] {
  if (!schema) return [];
  const properties = (schema.properties ?? {}) as Record<string, unknown>;
  const required = (schema.required ?? []) as string[];
  return Object.entries(properties).map(([name, prop]) => parseSchemaProperty(name, prop, required));
}

function displayToDesignerDraft(
  display: CredentialDisplaySettings,
  schema: {
    readonly schemaSource: DesignerSchemaSource;
    readonly schemaId: string | null;
    readonly dataSchema: Readonly<Record<string, unknown>> | null;
  },
): DesignerDraft {
  let artwork = display.artwork;
  let artworkOptions: Record<string, unknown> = isLiveArtwork(display.artwork)
    ? { ...liveArtworkDefaultOptions(display.artwork), ...(display.artworkOptions ?? {}) }
    : isPhotoArtwork(display.artwork)
      ? { ...photoArtworkDefaultOptions(), ...(display.artworkOptions ?? {}) }
      : isStaticArtwork(display.artwork)
        ? { ...staticArtworkDefaultOptions(display.artwork), ...(display.artworkOptions ?? {}) }
        : { ...(display.artworkOptions ?? {}) };
  let effect = display.effect;
  let effectOptions = { ...display.effectOptions };
  const legacyEffect = display.effect as string;

  // Legacy: image/video were animated effects — migrate to artwork photo or drop video.
  if (legacyEffect === 'image') {
    artwork = 'photo';
    artworkOptions = { ...photoArtworkDefaultOptions(), ...effectOptions, ...(display.artworkOptions ?? {}) };
    effect = 'none' as const;
    effectOptions = {};
  } else if (legacyEffect === 'video') {
    effect = 'none' as const;
    effectOptions = {};
  }

  return {
    category: display.category,
    style: display.style,
    styleVariant: display.styleVariant,
    badgeOptions: { ...display.badgeOptions },
    borderStyle: display.borderStyle,
    statusHidden: display.statusHidden,
    styleImage: display.styleImage,
    artwork,
    artworkOptions,
    effect,
    effectOptions,
    spotlight: display.spotlight,
    // Stale persisted designs may predate the array model — fall back to the style's presets.
    fields: Array.isArray(display.fields)
      ? normalizeFieldsForStyle(
          display.fields.map((field) => ({ ...field, value: { ...field.value }, position: { ...field.position } })),
          display.style,
        )
      : presetFieldsForStyle(display.style),
    accent: display.accent,
    issued: new Date().toISOString().slice(0, 10),
    expires: '',
    description: display.description,
    schemaSource: schema.schemaSource,
    schemaId: schema.schemaId,
    dataFields: dataFieldsFromSchema(schema.dataSchema),
    existingDataSchema: schema.schemaSource === 'existing' ? schema.dataSchema : null,
  };
}

/** Designer state for editing a design value. */
export function designToDesignerDraft(design: CredentialDesign): DesignerDraft {
  return displayToDesignerDraft(design.display, {
    schemaSource: 'existing',
    schemaId: design.schemaId,
    dataSchema: design.schema,
  });
}

export function designToPreviewCredential(design: CredentialDesign): WalletCredentialCard {
  return draftToPreviewCredential(designToDesignerDraft(design));
}

/** A fresh design: card style, preset fields, no schema. */
export function blankDesign(): CredentialDesign {
  return draftToDesign(blankDesignerDraft());
}

/** Card data for a credential issued from a share link (design + data + back). */
export function issuedToCard(issued: {
  readonly design: CredentialDesign;
  readonly data: Readonly<Record<string, unknown>>;
  readonly back: BackOfCardCredentialData;
}): WalletCredentialCard {
  return draftToPreviewCredential(designToDesignerDraft(issued.design), issued.data, issued.back);
}
