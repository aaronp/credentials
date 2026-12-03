import { isSchemaId } from '@credentials/schemas';

export interface SchemaField {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'email' | 'url' | 'choice' | 'object' | 'schema';
  required?: boolean;
  description?: string;
  options?: string[];
  isArray?: boolean;
  fields?: SchemaField[];
  /** Content-addressed id of the referenced schema (`$ref`). */
  schemaId?: string;
}

export const FIELD_TYPES: Array<SchemaField['type']> = [
  'string',
  'number',
  'boolean',
  'date',
  'email',
  'url',
  'choice',
  'object',
  'schema',
];

export const FIELD_TYPE_LABELS: Record<SchemaField['type'], string> = {
  string: 'Text',
  number: 'Number',
  boolean: 'Boolean',
  date: 'Date',
  email: 'Email',
  url: 'URL',
  choice: 'Choice',
  object: 'Object',
  schema: 'Schema Ref',
};

export interface FieldWithId extends SchemaField {
  id: string;
  fields?: FieldWithId[];
}

export const MAX_DEPTH_WARNING = 3;

export function parseSchemaProperty(name: string, prop: any, requiredFields: string[]): FieldWithId {
  let type: SchemaField['type'] = 'string';
  let options: string[] | undefined;
  let isArray = false;
  let nestedFields: FieldWithId[] | undefined;

  const actualProp = prop.type === 'array' && prop.items ? prop.items : prop;
  if (prop.type === 'array') {
    isArray = true;
  }

  const ref: string | undefined = actualProp.$ref;
  if (ref && isSchemaId(ref)) {
    return {
      id: crypto.randomUUID(),
      name,
      type: 'schema',
      required: requiredFields.includes(name),
      description: actualProp.description,
      isArray,
      schemaId: ref,
    };
  }

  if (actualProp.type === 'object' && actualProp.properties) {
    type = 'object';
    const nestedRequired = actualProp.required || [];
    nestedFields = Object.entries(actualProp.properties).map(([fieldName, fieldProp]) =>
      parseSchemaProperty(fieldName, fieldProp, nestedRequired),
    );
  } else if (actualProp.enum) {
    type = 'choice';
    options = actualProp.enum;
  } else if (actualProp.type === 'number') {
    type = 'number';
  } else if (actualProp.type === 'boolean') {
    type = 'boolean';
  } else if (actualProp.type === 'string') {
    if (actualProp.format === 'email') type = 'email';
    else if (actualProp.format === 'uri') type = 'url';
    else if (actualProp.format === 'date-time') type = 'date';
    else type = 'string';
  }

  return {
    id: crypto.randomUUID(),
    name,
    type,
    required: requiredFields.includes(name),
    description: actualProp.description,
    options,
    isArray,
    fields: nestedFields,
  };
}

export function buildFieldSchema(field: SchemaField): any {
  let schema: any = {};

  switch (field.type) {
    case 'string':
    case 'email':
    case 'url':
      schema.type = 'string';
      if (field.type === 'email') schema.format = 'email';
      if (field.type === 'url') schema.format = 'uri';
      break;
    case 'number':
      schema.type = 'number';
      break;
    case 'boolean':
      schema.type = 'boolean';
      break;
    case 'date':
      schema.type = 'string';
      schema.format = 'date-time';
      break;
    case 'choice':
      schema.type = 'string';
      schema.enum = field.options || [];
      break;
    case 'object': {
      schema.type = 'object';
      schema.properties = {};
      const nested = pruneEmptyFields(field.fields || []);
      const requiredNested = nested.filter((f) => f.required && f.name).map((f) => f.name);
      for (const subField of nested) {
        schema.properties[subField.name] = buildFieldSchema(subField);
      }
      if (requiredNested.length > 0) schema.required = requiredNested;
      break;
    }
    case 'schema': {
      if (field.schemaId) schema.$ref = field.schemaId;
      break;
    }
  }

  if (field.description) schema.description = field.description;

  if (field.isArray) {
    schema = { type: 'array', items: schema };
  }

  return schema;
}

/** Drop blank-name fields (and empty nested placeholders) before validate/save. */
export function pruneEmptyFields<T extends SchemaField>(fields: readonly T[]): T[] {
  return fields
    .filter((f) => f.name.trim().length > 0)
    .map((f) => (f.type === 'object' && f.fields ? { ...f, fields: pruneEmptyFields(f.fields) } : f));
}

export function validateFields(fields: FieldWithId[], path: string = ''): string | null {
  for (const field of fields) {
    const fieldPath = path ? `${path}.${field.name || 'unnamed'}` : field.name || 'unnamed';

    if (!field.name.trim()) return `Field "${fieldPath}" needs a name`;
    if (field.type === 'choice' && (!field.options || field.options.length === 0)) {
      return `Choice field "${fieldPath}" needs at least one option`;
    }
    if (field.type === 'object') {
      if (!field.fields || field.fields.length === 0) {
        return `Object field "${fieldPath}" needs at least one sub-field`;
      }
      const nestedError = validateFields(field.fields, fieldPath);
      if (nestedError) return nestedError;
    }
  }
  return null;
}

export function fieldDisplayName(field: FieldWithId): string {
  return field.name.trim() || 'Unnamed field';
}

/** Compact type/constraints line for mobile field cards. */
export function fieldSummaryLine(field: FieldWithId): string {
  if (field.type === 'object') {
    const count = field.fields?.length ?? 0;
    return `Object · ${count} field${count === 1 ? '' : 's'}`;
  }
  const parts: string[] = [FIELD_TYPE_LABELS[field.type]];
  if (field.required) parts.push('Required');
  if (field.isArray) parts.push('Multiple');
  return parts.join(' · ');
}
