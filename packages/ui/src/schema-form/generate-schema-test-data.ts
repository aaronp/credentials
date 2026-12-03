import type { SchemaRefResolver } from './SchemaForm.js';

interface SchemaProperty {
  type?: string;
  format?: string;
  title?: string;
  description?: string;
  enum?: string[];
  properties?: Record<string, SchemaProperty>;
  items?: SchemaProperty;
  required?: string[];
  $ref?: string;
}

const ARRAY_MIN_ITEMS = 2;
const ARRAY_MAX_ITEMS = 5;

const FIRST_NAMES = ['Ada', 'Grace', 'Alan', 'Katherine', 'Tim', 'Margaret', 'Dennis'] as const;
const LAST_NAMES = ['Lovelace', 'Hopper', 'Turing', 'Johnson', 'Berners-Lee', 'Hamilton', 'Ritchie'] as const;
const CITIES = ['Austin', 'Portland', 'Denver', 'Chicago', 'Seattle', 'Boston', 'Atlanta'] as const;
const COMPANIES = ['Open Forge', 'Northwind Labs', 'Summit Works', 'Blue Harbor', 'Keystone Systems'] as const;
const SKILLS = ['Collaboration', 'Security', 'Leadership', 'Design', 'Analysis', 'Communication'] as const;
const STATUSES = ['active', 'valid', 'pending', 'approved'] as const;

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[randomInt(0, items.length - 1)]!;
}

function randomDate(): string {
  const year = randomInt(2020, 2026);
  const month = String(randomInt(1, 12)).padStart(2, '0');
  const day = String(randomInt(1, 28)).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function randomDateTime(): string {
  return `${randomDate()}T${String(randomInt(8, 18)).padStart(2, '0')}:${String(randomInt(0, 59)).padStart(2, '0')}:00Z`;
}

function fakeId(): string {
  return crypto.randomUUID();
}

function titleCaseWords(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function sampleString(fieldName: string, property: SchemaProperty): string {
  const key = fieldName.toLowerCase();

  if (property.enum && property.enum.length > 0) return pick(property.enum);
  if (key.includes('email')) return `${pick(FIRST_NAMES).toLowerCase()}.${pick(LAST_NAMES).toLowerCase()}@example.com`;
  if (key.includes('url') || key.includes('website') || key.includes('link')) {
    return `https://example.com/${pick(['docs', 'profile', 'verify', 'registry'])}/${randomInt(100, 999)}`;
  }
  if (key.includes('city')) return pick(CITIES);
  if (key.includes('zip') || key.includes('postal')) return String(randomInt(10000, 99999));
  if (key.includes('phone') || key.includes('mobile'))
    return `+1-555-${String(randomInt(100, 999))}-${String(randomInt(1000, 9999))}`;
  if (key.includes('name') && key.includes('first')) return pick(FIRST_NAMES);
  if (key.includes('name') && key.includes('last')) return pick(LAST_NAMES);
  if (key.includes('holder') || key.includes('recipient') || key === 'name' || key.endsWith('name')) {
    return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
  }
  if (key.includes('issuer') || key.includes('company') || key.includes('organization')) return pick(COMPANIES);
  if (key.includes('skill') || key.includes('program')) return pick(SKILLS);
  if (key.includes('status')) return pick(STATUSES);
  if (key.includes('id')) return fakeId();
  if (key.includes('country')) return pick(['US', 'CA', 'GB', 'DE', 'AU'] as const);
  if (key.includes('state') || key.includes('region')) return pick(['CA', 'TX', 'NY', 'WA', 'CO'] as const);
  if (key.includes('street') || key.includes('address'))
    return `${randomInt(100, 9999)} ${pick(['Oak', 'Maple', 'Pine', 'Cedar'] as const)} St`;
  if (key.includes('title') || key.includes('role') || key.includes('position')) {
    return pick(['Engineer', 'Analyst', 'Director', 'Specialist', 'Coordinator'] as const);
  }
  if (property.description) return `${property.description} ${randomInt(1, 99)}`;
  return `${titleCaseWords(fieldName)} ${randomInt(1, 999)}`;
}

function generatePropertyValue(fieldName: string, property: SchemaProperty, resolveRef?: SchemaRefResolver): unknown {
  if (property.$ref && resolveRef) {
    const refSchema = resolveRef(property.$ref);
    if (refSchema) {
      return generateObjectValue(refSchema as Record<string, unknown>, resolveRef);
    }
  }

  if (property.enum && property.enum.length > 0) return pick(property.enum);

  const fieldType = property.type ?? 'string';

  if (fieldType === 'boolean') return Math.random() < 0.5;

  if (fieldType === 'number' || fieldType === 'integer') {
    return fieldType === 'integer' ? randomInt(1, 100) : Number((Math.random() * 100 + 1).toFixed(2));
  }

  if (fieldType === 'object' && property.properties) {
    return generateObjectProperties(property.properties, property.required ?? [], resolveRef);
  }

  if (fieldType === 'array' && property.items) {
    const count = randomInt(ARRAY_MIN_ITEMS, ARRAY_MAX_ITEMS);
    return Array.from({ length: count }, () => generatePropertyValue(fieldName, property.items!, resolveRef));
  }

  if (fieldType === 'string') {
    if (property.format === 'date') return randomDate();
    if (property.format === 'date-time') return randomDateTime();
    if (property.format === 'email') return sampleString('email', property);
    if (property.format === 'uri') return sampleString('url', property);
    return sampleString(fieldName, property);
  }

  return sampleString(fieldName, property);
}

function generateObjectProperties(
  properties: Record<string, SchemaProperty>,
  _required: string[],
  resolveRef?: SchemaRefResolver,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [name, prop] of Object.entries(properties)) {
    result[name] = generatePropertyValue(name, prop, resolveRef);
  }
  return result;
}

function generateObjectValue(
  schema: Readonly<Record<string, unknown>>,
  resolveRef?: SchemaRefResolver,
): Record<string, unknown> {
  const properties = schema.properties as Record<string, SchemaProperty> | undefined;
  if (!properties) return {};
  return generateObjectProperties(properties, (schema.required ?? []) as string[], resolveRef);
}

/** Generate random sample credential data from a JSON Schema object. */
export function generateSchemaTestData(
  schema: Readonly<Record<string, unknown>>,
  resolveRef?: SchemaRefResolver,
): Record<string, unknown> {
  return generateObjectValue(schema, resolveRef);
}
