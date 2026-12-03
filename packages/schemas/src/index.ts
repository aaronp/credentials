/** Content-addressed JSON schemas: the id is the SHA-256 of the schema's canonical JSON. */

export type SchemaId = string & { readonly __brand: 'SchemaId' };

export type JSONSchema = {
  readonly $id?: string;
  readonly title?: string;
  readonly description?: string;
  readonly type?: string;
  readonly properties?: Readonly<Record<string, unknown>>;
  readonly required?: readonly string[];
  readonly [key: string]: unknown;
};

/** A stored schema. `previous` (the schema this one was edited from) is metadata, not part of the hash. */
export type Schema = { readonly id: SchemaId; readonly schema: JSONSchema; readonly previous?: SchemaId };

const ID_PREFIX = 'sha256:';

/**
 * JSON with object keys sorted recursively, so equal content hashes equally.
 * ponytail: relies on JSON.stringify for numbers/strings — matches RFC 8785 except exotic floats; swap in a JCS lib if ids must interop.
 */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((v) => canonicalJson(v ?? null)).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.keys(value)
      .sort()
      .filter((k) => (value as Record<string, unknown>)[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}

/** Id of a schema. `$id` is excluded, so a schema can carry its own id. */
export async function schemaId(schema: JSONSchema): Promise<SchemaId> {
  const { $id: _ignored, ...body } = schema;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalJson(body)));
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return `${ID_PREFIX}${hex}` as SchemaId;
}

export async function createSchema(schema: JSONSchema, previous?: SchemaId): Promise<Schema> {
  const id = await schemaId(schema);
  return previous && previous !== id ? { id, schema, previous } : { id, schema };
}

/** True when `id` is the content hash of `schema` (use on anything loaded from outside). */
export async function verifySchema(candidate: Schema): Promise<boolean> {
  return (await schemaId(candidate.schema)) === candidate.id;
}

export function isSchemaId(value: string): value is SchemaId {
  return /^sha256:[0-9a-f]{64}$/.test(value);
}
