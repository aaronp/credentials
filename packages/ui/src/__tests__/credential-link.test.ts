import { describe, expect, test } from 'bun:test';
import { blankDesign } from '../components/designer/designer-draft.js';
import {
  decodeDesign,
  decodeIssuedCredential,
  encodeDesign,
  encodeIssuedCredential,
  parseSharePayload,
  withShareView,
} from '../share/credential-link.js';
import type { BackOfCardCredentialData } from '../types.js';

const back: BackOfCardCredentialData = {
  description: 'Completed the course',
  issuer: { name: 'Open Forge Inc.' },
  holder: { name: 'Ada Lovelace', id: 'ada' },
  signatures: [],
  issueDate: '2026-12-03',
  status: 'issued',
};

describe('credential link', () => {
  test('round-trips design, data and back through a URL-safe string', async () => {
    // setup: a design bound to a schema, with test data
    const design = {
      ...blankDesign(),
      schemaId: 'sha256:abc',
      schema: { title: 'Course', type: 'object', properties: { course: { type: 'string' } } },
    };

    // call our method under test
    const encoded = await encodeIssuedCredential({ design, data: { course: 'Algebra' }, back });
    const decoded = await decodeIssuedCredential(encoded);

    // URL-safe, and everything comes back intact
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decoded.design).toEqual(design);
    expect(decoded.data).toEqual({ course: 'Algebra' });
    expect(decoded.back).toEqual(back);
  });

  test('drops image URLs that are not inline images or https', async () => {
    // setup: a link carrying a javascript: image and an https: photo
    const base = blankDesign();
    const design = {
      ...base,
      display: {
        ...base.display,
        styleImage: 'javascript:alert(1)',
        artworkOptions: { imageUrl: 'https://example.com/photo.jpg' },
      },
    };

    // call our method under test
    const decoded = await decodeIssuedCredential(await encodeIssuedCredential({ design, data: {}, back }));

    // unsafe URL removed, safe one kept
    expect(decoded.design.display.styleImage).toBeNull();
    expect(decoded.design.display.artworkOptions?.imageUrl).toBe('https://example.com/photo.jpg');
  });

  test('rejects damaged or foreign links with a readable error', async () => {
    // call our method under test / garbage and wrong-shape payloads fail clearly
    await expect(decodeIssuedCredential('not-a-link')).rejects.toThrow('damaged');
    const encoded = await encodeIssuedCredential({ design: blankDesign(), data: {}, back });
    await expect(decodeIssuedCredential(encoded.slice(0, encoded.length / 2))).rejects.toThrow();
  });

  test('design links round-trip and drop unsafe image URLs', async () => {
    // setup: a schema-bound design carrying a javascript: image
    const base = blankDesign();
    const design = {
      ...base,
      schemaId: 'sha256:abc',
      schema: { title: 'Course', type: 'object' },
      display: { ...base.display, styleImage: 'javascript:alert(1)' },
    };

    // call our method under test
    const encoded = await encodeDesign(design);
    const decoded = await decodeDesign(encoded);

    // URL-safe; same design except the unsafe image
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decoded).toEqual({ ...design, display: { ...design.display, styleImage: null } });
  });

  test('view options ride along after the encoded credential, and old links get the default', () => {
    const view = { layout: 'card', size: 'fill' } as const;
    expect(parseSharePayload(withShareView('abc_-1', view))).toEqual({ encoded: 'abc_-1', view });
    expect(parseSharePayload('abc_-1')).toEqual({ encoded: 'abc_-1', view: { layout: 'framed', size: 'large' } });
    expect(parseSharePayload('abc&layout=evil&size=huge').view).toEqual({ layout: 'framed', size: 'large' });
  });
});
