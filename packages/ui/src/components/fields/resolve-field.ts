import type { CredentialField, CredentialFieldValue, HolderView, WalletCredentialCard } from '../../types.js';
import type { CSSProperties } from 'react';
import { fmtDate } from '../card/credential-card-utils.js';
import { FIELD_FONTS, resolveFieldColorCss } from './field-defs.js';

export type ResolvedField = {
  readonly text: string;
  readonly style: CSSProperties;
  readonly mono: boolean;
};

export function formatVisualId(value: string): string {
  const s = String(value ?? '').trim();
  if (!s) return '';
  if (s.includes('-')) return s.split('-').pop()?.toUpperCase() ?? '';
  if (s.length > 12) return `${s.slice(0, 4)}·${s.slice(-4)}`.toUpperCase();
  return s.toUpperCase();
}

/** Reads a dotted path from schema-shaped credential data. */
function readDataPath(data: Readonly<Record<string, unknown>> | undefined, path: string): string {
  if (!path) return '';
  let cursor: unknown = data;
  for (const segment of path.split('.')) {
    if (cursor == null || typeof cursor !== 'object') return '';
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  if (cursor === undefined || cursor === null) return '';
  return String(cursor);
}

/** Reads an issuance property. */
function readIssuancePath(path: string, cred: WalletCredentialCard, holder: HolderView): string {
  switch (path) {
    case 'issuer.name':
      return cred.issuer ?? '';
    case 'issuer.id':
      return cred.back.issuer.id ?? '';
    case 'holder.name':
      return holder.name;
    case 'holder.title':
      return holder.title;
    case 'issued':
      return cred.issued ? fmtDate(cred.issued) : '—';
    case 'expires':
      return cred.expires ? fmtDate(cred.expires) : 'Lifetime';
    case 'revoked':
      // No revocation date on WalletCredentialCard yet; show a dash unless revoked.
      return cred.status === 'revoked' ? (cred.expires ? fmtDate(cred.expires) : 'Revoked') : '—';
    case 'schemaId':
      return cred.schemaId ?? '';
    case 'status':
      return (cred.status || '').replace(/^\w/, (c) => c.toUpperCase());
    default:
      return '';
  }
}

/** Resolves a field's value (pure data) to its raw string for a given credential. */
export function resolveFieldValue(value: CredentialFieldValue, cred: WalletCredentialCard, holder: HolderView): string {
  switch (value.kind) {
    case 'static':
      return value.text ?? '';
    case 'schema': {
      const raw = readDataPath(cred.data, value.path);
      // No data yet (e.g. designer preview) — show the schema property as a placeholder.
      return raw === '' ? `{${value.path}}` : raw;
    }
    case 'issuance':
      return readIssuancePath(value.path, cred, holder);
  }
}

function isSchemaPlaceholder(value: string, path: string): boolean {
  return value === `{${path}}`;
}

function applyBooleanLabels(value: string, field: CredentialField): string {
  const labels = field.booleanLabels;
  if (!labels) return value;
  if (field.value.kind === 'schema' && isSchemaPlaceholder(value, field.value.path)) {
    const preview = labels.true?.trim();
    return preview || value;
  }
  const lower = value.toLowerCase();
  if (lower === 'true') return labels.true?.trim() || value;
  if (lower === 'false') return labels.false?.trim() || value;
  return value;
}

function applyFormat(value: string, field: CredentialField): string {
  const v = String(value ?? '');
  if (field.format === 'truncated') {
    const n = Math.max(1, field.truncateAt ?? 18);
    return v.length > n ? `${v.slice(0, n).trimEnd()}…` : v;
  }
  if (field.format === 'visualId') return formatVisualId(v);
  return v;
}

function fontCss(value: CredentialField['font']): string | null {
  return FIELD_FONTS.find((item) => item.value === value)?.css ?? null;
}

function resolveFieldStyle(field: CredentialField): CSSProperties {
  const st: CSSProperties & Record<string, string | number> = {};
  st['--field-scale'] = field.scale ?? 1;
  let font = field.font;
  if ((!font || font === 'default') && field.format === 'visualId') font = 'mono';
  const fc = fontCss(font);
  if (font && font !== 'default' && fc) st.fontFamily = fc;
  const colorCss = resolveFieldColorCss(field);
  if (colorCss) st.color = colorCss;
  if (field.caps !== undefined) st.textTransform = field.caps ? 'uppercase' : 'none';
  if (field.bold !== undefined) st.fontWeight = field.bold ? 700 : 400;
  if (field.italic !== undefined) st.fontStyle = field.italic ? 'italic' : 'normal';
  if (field.rotation) st.transform = `rotate(${field.rotation}deg)`;
  return st;
}

export function resolveField(field: CredentialField, cred: WalletCredentialCard, holder: HolderView): ResolvedField {
  const value = applyBooleanLabels(resolveFieldValue(field.value, cred, holder), field);
  return {
    text: applyFormat(value, field),
    style: resolveFieldStyle(field),
    mono: field.format === 'visualId' || field.font === 'mono',
  };
}
