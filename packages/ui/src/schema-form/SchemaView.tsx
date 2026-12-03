/**
 * SchemaPropertiesView - Reusable schema properties table with JSON toggle
 *
 * Shows a properties table (Field, Type, Description, Required) by default,
 * with a JSON toggle that flips the card to reveal the raw JSON.
 *
 */

import { isSchemaId, type Schema } from '@credentials/schemas';
import { Code, Table } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/button.js';
import { cn } from '../lib/utils.js';

interface SchemaViewProps {
  schema: Record<string, unknown>;
  /** Known schemas — used to label schema-reference fields. */
  schemas?: readonly Schema[];
  /** Makes schema-reference fields clickable. */
  onOpenSchema?: (id: string) => void;
  className?: string;
}

/** Schema id referenced by a property (`$ref` holding a content-addressed id). */
function referencedSchemaId(prop: Record<string, unknown>): string | undefined {
  const ref = prop.$ref;
  return typeof ref === 'string' && isSchemaId(ref) ? ref : undefined;
}

/** Renders the Type column — schema references show the target's title and can open it. */
function PropertyType({
  prop,
  schemas,
  onOpenSchema,
}: {
  prop: Record<string, unknown>;
  schemas: readonly Schema[];
  onOpenSchema?: (id: string) => void;
}) {
  const id = referencedSchemaId(prop);
  if (!id) return <>{(prop.type as string) || 'any'}</>;
  const target = schemas.find((entry) => entry.id === id);
  const label = (target?.schema.title as string | undefined) || `${id.slice(0, 13)}…`;
  return onOpenSchema ? (
    <button type="button" className="text-primary hover:underline" onClick={() => onOpenSchema(id)}>
      {label}
    </button>
  ) : (
    <>{label}</>
  );
}

export function SchemaPropertiesView({ schema, schemas = [], onOpenSchema, className }: SchemaViewProps) {
  const [showJson, setShowJson] = useState(false);
  const frontRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);

  const properties = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;
  const required = (schema.required ?? []) as string[];
  const hasProperties = Object.keys(properties).length > 0;

  // Use the table height as the fixed height; JSON scrolls within it
  useEffect(() => {
    const measure = () => {
      const fh = frontRef.current?.scrollHeight ?? 0;
      if (fh > 0) setHeight(fh);
    };
    measure();
  }, []);

  return (
    <div className={cn('rounded-lg border', 'bg-slate-50 dark:bg-slate-900', className)}>
      {/* Toggle */}
      <div className="flex justify-end px-3 pt-2">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 text-xs text-muted-foreground"
          onClick={() => setShowJson(!showJson)}
        >
          {showJson ? <Table className="h-3.5 w-3.5" /> : <Code className="h-3.5 w-3.5" />}
          {showJson ? 'Table' : 'JSON'}
        </Button>
      </div>

      {/* Flip container */}
      <div className="px-3 pb-3 [perspective:1200px]">
        <div
          className={cn(
            'relative [transform-style:preserve-3d] transition-transform duration-500 ease-in-out',
            showJson && '[transform:rotateY(180deg)]',
          )}
          style={{ height }}
        >
          {/* Front: Table */}
          <div ref={frontRef} className="absolute inset-0 [backface-visibility:hidden] overflow-auto">
            {hasProperties ? (
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-slate-100 dark:bg-slate-800">
                    <tr>
                      <th className="px-4 py-2 text-left text-sm font-medium">Field</th>
                      <th className="px-4 py-2 text-left text-sm font-medium">Type</th>
                      <th className="px-4 py-2 text-left text-sm font-medium">Description</th>
                      <th className="px-4 py-2 text-left text-sm font-medium">Required</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {Object.entries(properties).map(([fieldName, prop]) => {
                      const isRequired = required.includes(fieldName);
                      return (
                        <tr key={fieldName} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-2 text-sm font-mono">{fieldName}</td>
                          <td className="px-4 py-2 text-sm text-muted-foreground">
                            <PropertyType prop={prop} schemas={schemas} onOpenSchema={onOpenSchema} />
                          </td>
                          <td className="px-4 py-2 text-sm text-muted-foreground">
                            {(prop.description as string) || '—'}
                          </td>
                          <td className="px-4 py-2 text-sm">
                            {isRequired ? (
                              <span className="text-amber-600 font-medium">Yes</span>
                            ) : (
                              <span className="text-muted-foreground">No</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No properties defined</p>
            )}
          </div>

          {/* Back: JSON (scrolls within the table's height) */}
          <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] overflow-auto">
            <pre
              className={cn('p-4 rounded-lg text-sm font-mono min-h-full', 'bg-slate-100 dark:bg-slate-800')}
            >
              {JSON.stringify(schema, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
