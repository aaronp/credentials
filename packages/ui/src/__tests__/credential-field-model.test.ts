import type { WalletCredentialCard, HolderView } from '../types.js';
import { describe, expect, test } from 'bun:test';
import {
  blankDesignerDraft,
  dataFieldSources,
  dataFieldsFromSchema,
  designPreviewHolder,
  draftToPreviewCredential,
  previewBackFromDraft,
  schemaPathFieldType,
} from '../components/designer/designer-draft.js';
import { CARD_CENTER, newCredentialField, normalizeFieldsForStyle, pctToFixed, presetFieldsForStyle } from '../components/fields/field-defs.js';
import { resolveField, resolveFieldValue } from '../components/fields/resolve-field.js';

const HOLDER: HolderView = { id: 'h', name: 'Ada Lovelace', title: 'Engineer', avatarColor: '#000' };

function cred(overrides: Partial<WalletCredentialCard> = {}): WalletCredentialCard {
  return {
    id: 'c',
    title: 'Title',
    eyebrow: '',
    issuer: 'Open Forge Inc.',
    issuerShort: 'Open',
    issuerMark: 'OF',
    holderId: 'h',
    category: 'Endorsement',
    artwork: 'duotone',
    accent: '#7C5CFF',
    issued: '2025-01-15',
    expires: null,
    status: 'valid',
    credentialId: 'CRED-1',
    description: '',
    back: {
      description: '',
      issuer: { name: 'Open Forge Inc.' },
      holder: { name: HOLDER.name },
      signatures: [],
      issueDate: '2025-01-15',
      status: 'issued',
    },
    auditLog: [],
    related: [],
    evidence: [],
    data: { position: 'Lead' },
    ...overrides,
  };
}

describe('credential field model (array)', () => {
  test('presetFieldsForStyle returns a deep copy (mutating the copy does not affect later copies)', () => {
    // setup + method under test
    const a = presetFieldsForStyle('card');
    const b = presetFieldsForStyle('card');

    // mutating one copy's position must not leak into a freshly built copy
    (a[0].position as { x: number }).x = 999;
    expect(b[0].position).not.toEqual(a[0].position);
    expect(a.length).toBeGreaterThan(0);
  });

  test('newCredentialField is a centered static text field', () => {
    // call our method under test
    const field = newCredentialField('f1700000000000');

    // a user-added field is static and centered on the card canvas
    expect(field.value).toEqual({ kind: 'static', text: 'New field' });
    expect(field.position).toEqual({ kind: 'fixed', x: CARD_CENTER.x, y: CARD_CENTER.y });
  });

  test('resolveFieldValue reads static, schema and issuance sources', () => {
    const c = cred();

    // static returns its own text; schema reads credential data by path; issuance reads issuance data
    expect(resolveFieldValue({ kind: 'static', text: 'Hello' }, c, HOLDER)).toBe('Hello');
    expect(resolveFieldValue({ kind: 'schema', path: 'position' }, c, HOLDER)).toBe('Lead');
    expect(resolveFieldValue({ kind: 'issuance', path: 'issuer.name' }, c, HOLDER)).toBe('Open Forge Inc.');
    expect(resolveFieldValue({ kind: 'issuance', path: 'holder.name' }, c, HOLDER)).toBe('Ada Lovelace');
    expect(resolveFieldValue({ kind: 'issuance', path: 'status' }, c, HOLDER)).toBe('Valid');
  });

  test('resolveField maps boolean schema values through custom true/false labels', () => {
    const field = {
      ...newCredentialField('bool'),
      value: { kind: 'schema' as const, path: 'is a friend' },
      booleanLabels: { true: '🤝 Friend', false: '—' },
      format: 'full' as const,
    };

    expect(resolveField(field, cred({ data: { 'is a friend': true } }), HOLDER).text).toBe('🤝 Friend');
    expect(resolveField(field, cred({ data: { 'is a friend': false } }), HOLDER).text).toBe('—');
    expect(resolveField(field, cred({ data: {} }), HOLDER).text).toBe('🤝 Friend');
  });

  test('resolveField applies the truncated format', () => {
    // setup: a static field that exceeds the truncation length
    const field = { ...newCredentialField('x'), value: { kind: 'static' as const, text: 'A very long value indeed' }, format: 'truncated' as const, truncateAt: 6 };

    // call our method under test
    const resolved = resolveField(field, cred(), HOLDER);

    // the value is shortened and ellipsised
    expect(resolved.text.endsWith('…')).toBe(true);
    expect(resolved.text.length).toBeLessThanOrEqual(7);
  });

  test('a blank card draft seeds card preset fields as an array', () => {
    // call our method under test
    const draft = blankDesignerDraft();

    // the array carries the standard card fields, each with a fixed position
    const ids = draft.fields.map((field) => field.id);
    for (const id of ['issuer', 'holder', 'issued', 'status', 'title']) {
      expect(ids).toContain(id);
    }
    for (const field of draft.fields) {
      expect(field.position.kind).toBe('fixed');
    }
  });

  test('dataFieldSources includes boolean schema properties for data binding', () => {
    const schema = {
      type: 'object',
      properties: {
        'is a friend': { type: 'boolean' },
      },
    };
    const draft = {
      ...blankDesignerDraft(),
      dataFields: dataFieldsFromSchema(schema),
    };

    const keys = dataFieldSources(draft).map((source) => source.key);

    expect(keys).toContain('is a friend');
    expect(schemaPathFieldType(draft.dataFields, 'is a friend')).toBe('boolean');
  });

  test('dataFieldSources flattens nested schema properties for data binding', () => {
    const draft = {
      ...blankDesignerDraft(),
      dataFields: [
        { id: '1', name: 'Firset', type: 'string' as const, required: true },
        {
          id: '2',
          name: 'Address',
          type: 'object' as const,
          required: true,
          fields: [
            { id: '3', name: 'city', type: 'string' as const, required: true },
            { id: '4', name: 'zip', type: 'string' as const, required: false },
          ],
        },
        { id: '5', name: 'ref', type: 'schema' as const, required: false, schemaId: 'sha256:abc' },
      ],
    };

    const keys = dataFieldSources(draft).map((source) => source.key);

    expect(keys).toContain('Firset');
    expect(keys).toContain('Address.city');
    expect(keys).toContain('Address.zip');
    expect(keys).not.toContain('Address');
    expect(keys).not.toContain('ref');
  });

  test('resolveField applies custom hex colors', () => {
    // setup: a field with a custom color
    const field = {
      ...newCredentialField('x'),
      color: 'custom' as const,
      colorCustom: '#ff00aa',
    };

    // call our method under test
    const resolved = resolveField(field, cred(), HOLDER);

    // the resolved style uses the custom hex
    expect(resolved.style.color).toBe('#ff00aa');
  });

  test('draftToPreviewCredential attaches test issuance data for schema-bound preview', () => {
    // setup: a draft with schema-bound preview data
    const draft = blankDesignerDraft();

    // call our method under test — empty test data omits cred.data
    const without = draftToPreviewCredential(draft, {});
    expect(without.data).toBeUndefined();

    // non-empty test data is passed through to the preview credential
    const withData = draftToPreviewCredential(draft, { programName: 'Advanced Security' });
    expect(withData.data).toEqual({ programName: 'Advanced Security' });
  });

  test('all style presets use fixed canvas positions', () => {
    const styles = ['card', 'certificate', 'note', 'namebadge', 'badge', 'ticket', 'image'] as const;
    for (const style of styles) {
      const fields = presetFieldsForStyle(style);
      expect(fields.length).toBeGreaterThan(0);
      for (const field of fields) {
        expect(field.position.kind).toBe('fixed');
      }
    }
  });

  test('normalizeFieldsForStyle migrates relative positions using legacy anchors', () => {
    const normalized = normalizeFieldsForStyle(
      [
        {
          ...newCredentialField('title'),
          position: { kind: 'relative', dx: 2, dy: -1 },
        },
      ],
      'certificate',
    );

    expect(normalized[0]?.position).toEqual(pctToFixed(52, 27));
  });

  test('pctToFixed maps layout percentages to design coordinates', () => {
    expect(pctToFixed(50, 28)).toEqual({ kind: 'fixed', x: 320, y: 113 });
  });

  test('note preset fields default to a 1° post-it tilt', () => {
    for (const field of presetFieldsForStyle('note')) {
      expect(field.rotation).toBe(1);
    }
  });

  test('draftToPreviewCredential populates structured back-of-card metadata', () => {
    const draft = { ...blankDesignerDraft(), schemaId: 'sha256:abc0123456789', description: 'Preview description' };
    const preview = draftToPreviewCredential(draft);
    expect(preview.back.description).toBe('Preview description');
    expect(preview.back.issuer.name).toBeTruthy();
    expect(preview.back.holder.name).toBe('Credential holder');
    expect(preview.back.signatures).toHaveLength(0);
    expect(preview.back.status).toBe('issued');
    expect(preview.back.schemaId).toBe(draft.schemaId);
    expect(preview.back.credentialUrl).toBeUndefined();
  });

  test('draftToPreviewCredential applies test issuance back metadata overrides', () => {
    const draft = blankDesignerDraft();
    const back = {
      ...previewBackFromDraft(draft),
      holder: { name: 'Ada Lovelace', id: 'holder-preview-id' },
      status: 'revoked' as const,
      credentialUrl: 'verify.example.com/custom',
    };

    const preview = draftToPreviewCredential(draft, {}, back);

    expect(preview.back.holder.name).toBe('Ada Lovelace');
    expect(preview.back.status).toBe('revoked');
    expect(preview.back.credentialUrl).toBe('verify.example.com/custom');
    expect(preview.status).toBe('revoked');
  });

  test('draftToPreviewCredential wires test issuer into issuance-bound dynamic fields', () => {
    // setup: issuer field bound to issuance metadata instead of static text
    const draft = {
      ...blankDesignerDraft(),
      fields: blankDesignerDraft().fields.map((field) =>
        field.id === 'issuer'
          ? { ...field, value: { kind: 'issuance' as const, path: 'issuer.name' } }
          : field,
      ),
    };
    const back = {
      ...previewBackFromDraft(draft),
      issuer: { name: 'Somaaasda' },
    };

    // call our method under test
    const preview = draftToPreviewCredential(draft, {}, back);
    const holder = designPreviewHolder(back);
    const issuerField = preview.fields?.find((field) => field.id === 'issuer');

    // assertions: issuance resolution should use test issuance issuer, not the static placeholder
    expect(preview.issuer).toBe('Somaaasda');
    expect(issuerField).toBeDefined();
    expect(resolveFieldValue(issuerField!.value, preview, holder)).toBe('Somaaasda');
  });
});
