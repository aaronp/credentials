import { createSchema, type JSONSchema, type Schema, schemaId } from '@credentials/schemas';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { Textarea } from '../components/ui/textarea.js';
import { cn } from '../lib/utils.js';
import { SchemaFieldsEditor } from './SchemaFieldsEditor.js';
import { SchemaHeader } from './SchemaHeader.js';
import {
  buildFieldSchema,
  type FieldWithId,
  parseSchemaProperty,
  pruneEmptyFields,
  validateFields,
} from './schema-field-model.js';

type Props = {
  /** Schema to edit. Saving always creates a new schema (new id) whose `previous` is this one. */
  readonly defaultValue?: Schema;
  /** Other schemas, offered as targets for schema-reference fields. */
  readonly schemas: readonly Schema[];
  readonly onSave: (schema: Schema) => void;
  readonly onCancel?: () => void;
  /** Label for the cancel/back button, e.g. "Back to credential design". */
  readonly cancelLabel?: string;
};

function schemaTitle(schema: JSONSchema | undefined): string {
  return typeof schema?.title === 'string' ? schema.title : '';
}

function fieldsFrom(schema: JSONSchema | undefined): FieldWithId[] {
  const properties = (schema?.properties ?? {}) as Record<string, unknown>;
  const required = (schema?.required ?? []) as string[];
  const parsed = Object.entries(properties).map(([name, prop]) => parseSchemaProperty(name, prop, required));
  return parsed.length > 0 ? parsed : [{ id: crypto.randomUUID(), name: '', type: 'string', required: true }];
}

/** JSON schema from the editor state. */
export function buildSchemaDefinition(
  name: string,
  description: string,
  fields: readonly FieldWithId[],
  base?: JSONSchema,
): JSONSchema {
  const pruned = pruneEmptyFields([...fields]);
  const required = pruned.filter((f) => f.required && f.name).map((f) => f.name);
  const properties: Record<string, unknown> = {};
  for (const field of pruned) properties[field.name] = buildFieldSchema(field);
  // Keep an edited schema's own $schema (or lack of one) so an untouched edit hashes to the same id.
  const dialect = base ? base.$schema : 'http://json-schema.org/draft-07/schema#';
  return {
    ...(dialect ? { $schema: dialect } : {}),
    title: name,
    type: 'object',
    properties,
    ...(description ? { description } : {}),
    ...(required.length > 0 ? { required } : {}),
  };
}

export function SchemaEditor({ defaultValue, schemas, onSave, onCancel, cancelLabel = 'Back' }: Props) {
  const base = defaultValue?.schema;
  const [name, setName] = useState(() => schemaTitle(base));
  const [description, setDescription] = useState(() => (base?.description as string | undefined) ?? '');
  const [fields, setFields] = useState<FieldWithId[]>(() => fieldsFrom(base));
  const [showDescription, setShowDescription] = useState(Boolean(base?.description));
  const [previewId, setPreviewId] = useState<string | null>(defaultValue?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const definition = useMemo(() => buildSchemaDefinition(name, description, fields, base), [name, description, fields, base]);
  const schemaOptions = useMemo(
    () =>
      schemas
        .filter((entry) => entry.id !== defaultValue?.id)
        .map((entry) => ({ value: entry.id, label: schemaTitle(entry.schema) || entry.id, description: entry.id })),
    [schemas, defaultValue?.id],
  );

  // Live id preview — the id is the hash of what would be saved.
  useEffect(() => {
    if (!name.trim()) return setPreviewId(null);
    let cancelled = false;
    void schemaId(definition).then((id) => !cancelled && setPreviewId(id));
    return () => {
      cancelled = true;
    };
  }, [name, definition]);

  const unchanged = Boolean(defaultValue) && previewId === defaultValue?.id;

  const handleSave = async () => {
    const pruned = pruneEmptyFields(fields);
    const problem = !name.trim()
      ? 'Please enter a schema name'
      : pruned.length === 0
        ? 'Please add at least one field'
        : validateFields(pruned);
    if (problem) return setError(problem);
    setError(null);
    setSaving(true);
    try {
      onSave(await createSchema(buildSchemaDefinition(name.trim(), description, pruned, base), defaultValue?.id));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 lg:px-0" data-testid="schema-editor">
      {onCancel ? (
        <Button variant="ghost" size="sm" onClick={onCancel} data-testid="schema-editor-back">
          <ArrowLeft className="mr-2 h-4 w-4" />
          {cancelLabel}
        </Button>
      ) : null}

      {name.trim() ? (
        <SchemaHeader
          title={name}
          avatarSeed={previewId || name}
          schemaId={previewId}
          titleClassName="text-2xl font-semibold leading-none tracking-tight"
        />
      ) : (
        <div>
          <h2 className="text-2xl font-semibold">{defaultValue ? 'Edit schema' : 'New schema'}</h2>
          <p className="text-sm text-muted-foreground">Define the fields a credential carries</p>
        </div>
      )}

      <div className="space-y-3">
        <Label htmlFor="schema-name">Schema name *</Label>
        <Input
          id="schema-name"
          placeholder="e.g. Employee badge"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="button"
          className={cn(
            'text-xs underline-offset-4 hover:underline',
            showDescription ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
          aria-expanded={showDescription}
          onClick={() => {
            setShowDescription((open) => !open);
            setTimeout(() => descriptionRef.current?.focus(), 0);
          }}
        >
          Description
        </button>
        {showDescription ? (
          <Textarea
            ref={descriptionRef}
            placeholder="Optional schema description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        ) : null}
      </div>

      <SchemaFieldsEditor
        fields={fields}
        onFieldsChange={setFields}
        schemaOptions={schemaOptions}
        rootLabel={name.trim() || 'Schema'}
      />

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center">
        <Button
          variant="primary"
          onClick={() => void handleSave()}
          disabled={saving || !name.trim() || unchanged}
          data-testid="schema-editor-save"
        >
          {defaultValue ? 'Save as new version' : 'Create schema'}
        </Button>
        {onCancel ? (
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        {unchanged ? <span className="text-xs text-muted-foreground">No changes yet</span> : null}
      </div>
    </div>
  );
}
