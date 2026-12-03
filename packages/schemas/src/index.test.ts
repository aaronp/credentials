import { describe, expect, test } from 'bun:test';
import { canonicalJson, createSchema, isSchemaId, schemaId, verifySchema } from './index.js';

const person = {
  title: 'Person',
  type: 'object',
  properties: { name: { type: 'string' }, age: { type: 'number' } },
  required: ['name'],
};

describe('schemas', () => {
  test('id is stable across key order and ignores $id', async () => {
    // setup: same schema with keys reordered, and with its own id embedded
    const reordered = { required: ['name'], properties: { age: { type: 'number' }, name: { type: 'string' } }, type: 'object', title: 'Person' };

    // call our method under test
    const id = await schemaId(person);

    // ids match for equal content; embedding $id does not change the id
    expect(isSchemaId(id)).toBe(true);
    expect(await schemaId(reordered)).toBe(id);
    expect(await schemaId({ ...person, $id: id })).toBe(id);
  });

  test('different content gives a different id', async () => {
    // call our method under test
    const a = await schemaId(person);
    const b = await schemaId({ ...person, title: 'Human' });

    // content change must change the address
    expect(a).not.toBe(b);
  });

  test('verifySchema rejects a tampered schema', async () => {
    // setup: create a schema, then tamper with its body
    const created = await createSchema(person);
    const tampered = { ...created, schema: { ...created.schema, title: 'Evil' } };

    // call our method under test / tampering is detected
    expect(await verifySchema(created)).toBe(true);
    expect(await verifySchema(tampered)).toBe(false);
  });

  test('createSchema links an edit to its previous version, outside the hash', async () => {
    // setup: an original schema and an edited copy
    const original = await createSchema(person);

    // call our method under test
    const edited = await createSchema({ ...person, title: 'Human' }, original.id);
    const unchanged = await createSchema(person, original.id);

    // edit points back; the link does not affect the id; a no-op edit has no self-link
    expect(edited.previous).toBe(original.id);
    expect(edited.id).toBe(await schemaId({ ...person, title: 'Human' }));
    expect(await verifySchema(edited)).toBe(true);
    expect(unchanged.previous).toBeUndefined();
  });

  test('canonicalJson sorts keys and drops undefined', () => {
    // call our method under test / output is deterministic
    expect(canonicalJson({ b: 1, a: [2, { d: undefined, c: 'x' }] })).toBe('{"a":[2,{"c":"x"}],"b":1}');
  });
});
