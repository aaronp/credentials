/** Credential display + design types. Pure data: no storage, transport or identity system assumed. */

import type { JSONSchema } from '@credentials/schemas';

export type CredentialStatus = 'valid' | 'expired' | 'revoked';

export type CredentialScope = 'me' | 'network';

export type OverviewLayout = 'carousel' | 'icons' | 'stack' | 'list';

export type HolderView = {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly avatarColor: string;
};

export type AuditEvent = {
  readonly ts: string;
  readonly actor: string;
  readonly event: string;
};

export type EvidenceFile = {
  readonly name: string;
  readonly size: string;
};

export type FieldDisplay = 'full' | 'truncated' | 'visualId';

export type FieldFont = 'default' | 'sans' | 'serif' | 'mono' | 'georgia' | 'system';

export type FieldColor =
  | 'auto'
  | 'white'
  | 'ink'
  | 'gray'
  | 'accent'
  | 'amber'
  | 'gold'
  | 'green'
  | 'red'
  | 'purple'
  | 'sky'
  | 'custom';

/**
 * A field's value is pure data describing where the value comes from. Resolution
 * (turning this into a string for a given credential) is a separate pure function.
 */
export type StaticValue = { readonly kind: 'static'; readonly text: string };
/** Reads a property from the credential's schema-shaped data by path. */
export type ComputedSchemaValue = { readonly kind: 'schema'; readonly path: string };
/** Reads an issuance property by path, e.g. 'issuer.name' | 'issued' | 'status'. */
export type ComputedIssuanceValue = { readonly kind: 'issuance'; readonly path: string };
export type ComputedValue = ComputedSchemaValue | ComputedIssuanceValue;
export type CredentialFieldValue = StaticValue | ComputedValue;

/** Absolute position on the freeform card canvas, in design coordinates (see CARD_DESIGN_W/H). */
export type FixedPosition = { readonly kind: 'fixed'; readonly x: number; readonly y: number };
/** Percentage offset from a template's anchored layout slot. */
export type RelativePosition = { readonly kind: 'relative'; readonly dx: number; readonly dy: number };
export type FieldPosition = FixedPosition | RelativePosition;

/** One self-describing field on a credential design. Array order is render/list order. */
export type CredentialField = {
  readonly id: string;
  /** Designer-facing name shown in the field list. */
  readonly label: string;
  readonly value: CredentialFieldValue;
  readonly position: FieldPosition;
  readonly scale: number;
  readonly rotation: number;
  readonly font: FieldFont;
  readonly color: FieldColor;
  /** Hex color (e.g. `#7C5CFF`) used when `color` is `custom`. */
  readonly colorCustom?: string;
  readonly caps?: boolean;
  readonly bold?: boolean;
  readonly italic?: boolean;
  /** Value formatting applied after resolution. */
  readonly format: FieldDisplay;
  readonly truncateAt?: number;
  /** Render as a pill (rounded background + dot); status pills colour by value. */
  readonly pill?: boolean;
  /** Render inside a bordered box (e.g. an issuer mark/logo). */
  readonly border?: boolean;
  /** Render a leading initials avatar derived from the resolved value. */
  readonly avatar?: boolean;
  /** Optional on-card caption shown with the value, e.g. "Issued", "Cardholder". */
  readonly caption?: string;
  /** Custom labels when the resolved value is boolean true/false. */
  readonly booleanLabels?: {
    readonly true?: string;
    readonly false?: string;
  };
};

export type SpotlightOptions = {
  readonly on: boolean;
  readonly intensity: number;
  readonly radius: number;
};

export type CredentialEffect =
  | 'none'
  | 'reactive'
  | 'lightning'
  | 'fire'
  | 'fireworks'
  | 'wizard'
  | 'follow'
  | 'meteors'
  | 'borderbeam'
  | 'grid';

export type CredentialStyle = 'card' | 'certificate' | 'note' | 'namebadge' | 'badge' | 'ticket' | 'image';

/** Static SVG card backgrounds. */
export type StaticArtwork =
  | 'ember'
  | 'parchment'
  | 'cross'
  | 'civic'
  | 'matte'
  | 'grid'
  | 'seal'
  | 'duotone'
  | 'noir'
  | 'topo'
  | 'photo';

/** Interactive WebGL shader backgrounds. */
export type LiveArtwork =
  | 'nebula'
  | 'plasma'
  | 'aurora'
  | 'flux'
  | 'warp'
  | 'tide'
  | 'verdant'
  | 'outrun'
  | 'fire'
  | 'wheat'
  | 'tree'
  | 'leaves'
  | 'storm'
  | 'ocean'
  | 'galaxy'
  | 'planet';

export type CredentialArtwork = StaticArtwork | LiveArtwork;

export const LIVE_ARTWORKS: readonly LiveArtwork[] = [
  'nebula',
  'plasma',
  'aurora',
  'flux',
  'warp',
  'tide',
  'verdant',
  'outrun',
  'fire',
  'wheat',
  'tree',
  'leaves',
  'storm',
  'ocean',
  'galaxy',
  'planet',
] as const;

export function isLiveArtwork(artwork: CredentialArtwork): artwork is LiveArtwork {
  return (LIVE_ARTWORKS as readonly string[]).includes(artwork);
}

export function isPhotoArtwork(artwork: CredentialArtwork): artwork is 'photo' {
  return artwork === 'photo';
}

/**
 * Pure display settings for a credential — how it renders, independent of the
 * schema/data it presents and of any holder.
 */
export type CredentialDisplaySettings = {
  readonly name: string;
  readonly category: string;
  readonly description: string;
  readonly style: CredentialStyle;
  readonly styleVariant: string;
  readonly badgeOptions: Readonly<Record<string, unknown>>;
  readonly borderStyle: string;
  readonly statusHidden: boolean;
  readonly styleImage: string | null;
  readonly artwork: CredentialArtwork;
  /** Live shader settings (palette, params, speed); omitted for static SVG artwork. */
  readonly artworkOptions?: Readonly<Record<string, unknown>>;
  readonly accent: string;
  readonly effect: CredentialEffect;
  readonly effectOptions: Readonly<Record<string, unknown>>;
  readonly spotlight: SpotlightOptions;
  readonly fields: readonly CredentialField[];
};

/** What the designer edits: how a credential looks, plus the schema its data follows. */
export type CredentialDesign = {
  readonly display: CredentialDisplaySettings;
  readonly schemaId: string | null;
  readonly schema: JSONSchema | null;
};

export type BackOfCardEntityData = {
  readonly name?: string;
  /** Any identifier for the party (DID, account id, key fingerprint…). */
  readonly id?: string;
  readonly url?: string;
  readonly email?: string;
};

export type BackOfCardSignatureData = {
  readonly publicKey?: string;
  readonly signature?: string;
  readonly signatureAlgo?: string;
  readonly signer?: BackOfCardEntityData;
};

export type BackOfCardStatus = 'issued' | 'expired' | 'revoked';

/** Issuance / proof metadata shown on the back of every credential card. */
export type BackOfCardCredentialData = {
  readonly description: string;
  readonly issuer: BackOfCardEntityData;
  readonly holder: BackOfCardEntityData;
  readonly signatures: readonly BackOfCardSignatureData[];
  readonly issueDate: string;
  readonly expiryDate?: string;
  readonly status: BackOfCardStatus;
  readonly schemaId?: string;
  readonly schemaUrl?: string;
  readonly credentialId?: string;
  readonly credentialUrl?: string;
};

/** Everything a card needs to render one credential. */
export type WalletCredentialCard = {
  readonly id: string;
  readonly title: string;
  readonly eyebrow: string;
  readonly issuer: string;
  readonly issuerShort: string;
  readonly issuerMark: string;
  readonly holderId: string;
  readonly category: string;
  readonly artwork: CredentialArtwork;
  /** Shader palette/params when `artwork` is a live WebGL background; otherwise unused. */
  readonly artworkOptions?: Readonly<Record<string, unknown>>;
  readonly accent: string;
  readonly issued: string;
  readonly expires: string | null;
  readonly status: CredentialStatus;
  readonly credentialId: string;
  readonly description: string;
  readonly back: BackOfCardCredentialData;
  readonly auditLog: readonly AuditEvent[];
  readonly related: readonly string[];
  readonly evidence: readonly EvidenceFile[];
  readonly effect?: CredentialEffect;
  readonly effectOptions?: Readonly<Record<string, unknown>>;
  readonly style?: CredentialStyle;
  readonly styleVariant?: string;
  readonly badgeOptions?: Readonly<Record<string, unknown>>;
  readonly borderStyle?: string;
  readonly styleImage?: string | null;
  readonly styleImageDim?: number;
  readonly statusHidden?: boolean;
  readonly spotlight?: SpotlightOptions;
  readonly fields?: readonly CredentialField[];
  /** Schema id this credential was issued against. */
  readonly schemaId?: string;
  /** The schema itself, when the host has it; the card back lays out `data` with it. */
  readonly schema?: JSONSchema;
  /** Credential data, shaped by the schema; dynamic display fields read from it. */
  readonly data?: Readonly<Record<string, unknown>>;
};
