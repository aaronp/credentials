import type { Schema } from '@credentials/schemas';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button.js';
import { SchemaHeader } from './SchemaHeader.js';
import { schemaTitleOf } from './SchemaList.js';
import { SchemaPropertiesView } from './SchemaView.js';

type Props = {
  readonly schema: Schema;
  /** All known schemas — labels references and the previous version. */
  readonly schemas: readonly Schema[];
  readonly onOpenSchema: (id: string) => void;
  readonly onEdit: () => void;
  readonly onBack?: () => void;
  readonly onDelete?: () => void;
  /** Optional extra action, e.g. "Design a credential". */
  readonly onDesignCredential?: () => void;
};

export function SchemaDetail({ schema, schemas, onOpenSchema, onEdit, onBack, onDelete, onDesignCredential }: Props) {
  const previous = schema.previous ? schemas.find((entry) => entry.id === schema.previous) : undefined;
  const next = schemas.filter((entry) => entry.previous === schema.id);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 lg:px-0" data-testid="schema-detail">
      {onBack ? (
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Schemas
        </Button>
      ) : null}

      <SchemaHeader
        title={schemaTitleOf(schema)}
        avatarSeed={schema.id}
        schemaId={schema.id}
        description={schema.schema.description}
        titleClassName="text-2xl font-semibold leading-none tracking-tight"
      />

      {schema.previous || next.length > 0 ? (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {schema.previous ? (
            <button type="button" className="hover:underline" onClick={() => onOpenSchema(schema.previous!)}>
              ← Previous version{previous ? `: ${schemaTitleOf(previous)}` : ' (not stored)'}
            </button>
          ) : null}
          {next.map((entry) => (
            <button key={entry.id} type="button" className="hover:underline" onClick={() => onOpenSchema(entry.id)}>
              Newer version: {schemaTitleOf(entry)} →
            </button>
          ))}
        </div>
      ) : null}

      <SchemaPropertiesView schema={schema.schema} schemas={schemas} onOpenSchema={onOpenSchema} />

      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={onEdit} data-testid="schema-detail-edit">
          Edit
        </Button>
        {onDesignCredential ? (
          <Button variant="outline" onClick={onDesignCredential}>
            Design a credential
          </Button>
        ) : null}
        {onDelete ? (
          <Button variant="outline" onClick={onDelete}>
            Delete
          </Button>
        ) : null}
      </div>
    </div>
  );
}
