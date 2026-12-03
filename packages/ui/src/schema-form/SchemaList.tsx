import type { Schema } from '@credentials/schemas';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { SchemaHeader } from './SchemaHeader.js';

type Props = {
  readonly schemas: readonly Schema[];
  readonly onOpen: (id: string) => void;
  readonly onNew: () => void;
  readonly onDelete?: (id: string) => void;
};

export function schemaTitleOf(schema: Schema): string {
  return typeof schema.schema.title === 'string' && schema.schema.title ? schema.schema.title : schema.id;
}

/** Text filter over title, description and id. */
export function filterSchemas(schemas: readonly Schema[], text: string): readonly Schema[] {
  const needle = text.trim().toLowerCase();
  if (!needle) return schemas;
  return schemas.filter((entry) =>
    [schemaTitleOf(entry), entry.schema.description, entry.id].some(
      (value) => typeof value === 'string' && value.toLowerCase().includes(needle),
    ),
  );
}

export function SchemaList({ schemas, onOpen, onNew, onDelete }: Props) {
  const [filter, setFilter] = useState('');
  const shown = filterSchemas(schemas, filter);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 lg:px-0" data-testid="schema-list">
      <div className="flex items-center gap-3">
        <h2 className="text-2xl font-semibold">Schemas</h2>
        <Input
          className="ml-auto max-w-xs"
          placeholder="Filter schemas"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <Button variant="primary" onClick={onNew} data-testid="schema-list-new">
          <Plus className="mr-1 h-4 w-4" /> New schema
        </Button>
      </div>

      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {schemas.length === 0 ? 'No schemas yet.' : 'No schemas match this filter.'}
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {shown.map((entry) => (
            <li key={entry.id} className="flex items-center gap-2 hover:bg-muted/50">
              <button
                type="button"
                className="min-w-0 flex-1 p-3 text-left"
                onClick={() => onOpen(entry.id)}
                data-testid="schema-list-row"
              >
                <SchemaHeader
                  title={schemaTitleOf(entry)}
                  avatarSeed={entry.id}
                  schemaId={entry.id}
                  description={entry.schema.description ?? (entry.previous ? 'Edited version' : null)}
                  avatarSize={32}
                  titleClassName="text-sm font-medium truncate"
                  stopPropagationOnCopy
                />
              </button>
              {onDelete ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="mr-2"
                  title="Delete schema"
                  onClick={() => onDelete(entry.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
