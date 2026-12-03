/**
 * SchemaForm - Renders a JSON Schema as an interactive form.
 *
 * Supports:
 * - Recursive rendering of nested object properties
 * - Array fields with add/remove in edit mode
 * - Field annotations (pass/fail/neutral) with visual indicators
 * - Edit and readonly modes
 * - Dark mode via useTheme()
 */

import { AlignLeft, CheckCircle2, ChevronDown, ChevronRight, Plus, Rows3, Trash2, XCircle } from 'lucide-react';
import { type ReactNode, useCallback, useState } from 'react';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select.js';
import { Switch } from '../components/ui/switch.js';
import { cn } from '../lib/utils.js';

const SCHEMA_FORM_LAYOUT_KEY = 'schema-form-layout';

function readStoredSchemaFormLayout(): 'stacked' | 'inline' {
  try {
    const stored = localStorage.getItem(SCHEMA_FORM_LAYOUT_KEY);
    if (stored === 'stacked' || stored === 'comfortable') return 'stacked';
    if (stored === 'inline' || stored === 'compact') return 'inline';
  } catch {
    /* ignore */
  }
  return 'inline';
}

function writeStoredSchemaFormLayout(layout: 'stacked' | 'inline'): void {
  try {
    localStorage.setItem(SCHEMA_FORM_LAYOUT_KEY, layout);
  } catch {
    /* ignore */
  }
}

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface FieldAnnotation {
  status: 'pass' | 'fail' | 'neutral';
  message?: string;
}

/**
 * Per-field rendering override, keyed by JSON Pointer path (e.g. `/contractAddress`).
 * - `hidden`: field is not rendered at all (caller must supply its value in `values`)
 * - `disabled`: field is rendered as readonly with its current value from `values`
 */
export type FieldOverride = { readonly hidden: true } | { readonly disabled: true };

/** Synchronous resolver for $ref schemas. Returns the referenced schema JSON or undefined. */
export type SchemaRefResolver = (ref: string) => Record<string, unknown> | undefined;

export interface SchemaFormProps {
  schema: Record<string, unknown>;
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
  mode: 'edit' | 'readonly';
  /**
   * `inline` = labels beside fields; `stacked` = labels above.
   * Omit to let SchemaForm own layout + a toggle (persisted in localStorage).
   */
  layout?: 'stacked' | 'inline';
  fieldAnnotations?: Record<string, FieldAnnotation>;
  resolveRef?: SchemaRefResolver;
  /** Per-field overrides keyed by JSON Pointer path (e.g. `/contractAddress`). */
  fieldOverrides?: Record<string, FieldOverride>;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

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

/**
 * Convert a property key to a human-readable Title Case label.
 * Handles camelCase and snake_case.
 */
function formatPropertyKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Derive the display label for a schema property.
 * Prefers the schema `title` field, falls back to formatted key.
 */
function getLabel(key: string, property: SchemaProperty): string {
  return property.title || formatPropertyKey(key);
}

// ---------------------------------------------------------------------------
// Annotation icon
// ---------------------------------------------------------------------------

function AnnotationIcon({ annotation }: { annotation: FieldAnnotation | undefined }) {
  if (!annotation || annotation.status === 'neutral') return null;

  if (annotation.status === 'pass') {
    return <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />;
  }

  return (
    <span title={annotation.message}>
      <XCircle className="h-4 w-4 text-red-500 shrink-0" />
    </span>
  );
}

function FieldErrorMessage({ annotation }: { annotation: FieldAnnotation | undefined }) {
  if (annotation?.status !== 'fail' || !annotation.message) return null;
  return <p className="text-xs text-destructive">{annotation.message}</p>;
}

function RequiredMark({ isRequired }: { isRequired: boolean }) {
  if (!isRequired) return null;
  return <span className="text-destructive ml-0.5">*</span>;
}

function inlineFieldGridClass(): string {
  return 'grid grid-cols-[7rem_auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1';
}

function inlineLabelClass(): string {
  return 'justify-self-end text-right font-medium text-muted-foreground';
}

function FormFieldShell({
  layout,
  label,
  isRequired,
  annotation,
  htmlFor,
  children,
  error,
}: {
  readonly layout: 'stacked' | 'inline';
  readonly label: string;
  readonly isRequired: boolean;
  readonly annotation: FieldAnnotation | undefined;
  readonly htmlFor?: string;
  readonly children: ReactNode;
  readonly error?: ReactNode;
}) {
  if (layout === 'stacked') {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Label htmlFor={htmlFor}>
            {label}
            <RequiredMark isRequired={isRequired} />
          </Label>
          <AnnotationIcon annotation={annotation} />
        </div>
        {children}
        {error}
      </div>
    );
  }

  return (
    <div className={inlineFieldGridClass()}>
      <Label htmlFor={htmlFor} className={inlineLabelClass()}>
        {label}
        <RequiredMark isRequired={isRequired} />
      </Label>
      <span className="text-muted-foreground" aria-hidden>
        :
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1">{children}</div>
        <AnnotationIcon annotation={annotation} />
      </div>
      {error ? <div className="col-start-3">{error}</div> : null}
    </div>
  );
}

function ReadonlyFieldShell({
  layout,
  label,
  isRequired,
  annotation,
  children,
}: {
  readonly layout: 'stacked' | 'inline';
  readonly label: string;
  readonly isRequired: boolean;
  readonly annotation: FieldAnnotation | undefined;
  readonly children: ReactNode;
}) {
  if (layout === 'stacked') {
    return (
      <div className="flex flex-col gap-1 py-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            {label}
            <RequiredMark isRequired={isRequired} />
          </span>
          <AnnotationIcon annotation={annotation} />
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className={cn(inlineFieldGridClass(), 'py-1')}>
      <span className={cn('text-sm', inlineLabelClass())}>
        {label}
        <RequiredMark isRequired={isRequired} />
      </span>
      <span className="text-muted-foreground" aria-hidden>
        :
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1">{children}</div>
        <AnnotationIcon annotation={annotation} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Recursive field renderer
// ---------------------------------------------------------------------------

interface FieldRendererProps {
  fieldName: string;
  property: SchemaProperty;
  value: unknown;
  onChange: (value: unknown) => void;
  mode: 'edit' | 'readonly';
  layout: 'stacked' | 'inline';
  isRequired: boolean;
  fieldAnnotations?: Record<string, FieldAnnotation>;
  path: string; // JSON Pointer path, e.g. "/address/city"
  depth: number;
  resolveRef?: SchemaRefResolver;
  fieldOverrides?: Record<string, FieldOverride>;
}

function FieldRenderer({
  fieldName,
  property,
  value,
  onChange,
  mode,
  layout,
  isRequired,
  fieldAnnotations,
  path,
  depth,
  resolveRef,
  fieldOverrides,
}: FieldRendererProps) {
  const [isCollapsed, setIsCollapsed] = useState(depth > 1);
  const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const fieldType = property.type || 'string';
  const annotation = fieldAnnotations?.[path];
  const label = getLabel(fieldName, property);

  // Field overrides: hidden fields are not rendered, disabled fields render as readonly
  const override = fieldOverrides?.[path];
  if (override && 'hidden' in override) return null;
  // Shadow `mode` so all downstream checks use the effective value
  // eslint-disable-next-line no-param-reassign
  mode = override && 'disabled' in override ? 'readonly' : mode;

  // -- Boolean ---------------------------------------------------------------
  if (fieldType === 'boolean') {
    if (mode === 'readonly') {
      return (
        <ReadonlyFieldShell layout={layout} label={label} isRequired={isRequired} annotation={annotation}>
          <span className="text-sm text-foreground">{value === true ? 'Yes' : 'No'}</span>
        </ReadonlyFieldShell>
      );
    }

    return (
      <FormFieldShell layout={layout} label={label} isRequired={isRequired} annotation={annotation}>
        <Switch checked={value === true} onCheckedChange={(checked) => onChange(checked)} />
      </FormFieldShell>
    );
  }

  // -- $ref (schema reference) ------------------------------------------------
  if (property.$ref && resolveRef && value && typeof value === 'object') {
    const refSchema = resolveRef(property.$ref);
    if (refSchema) {
      const refProperties = (refSchema.properties ?? {}) as Record<string, SchemaProperty>;
      const refRequired = (refSchema.required ?? []) as string[];
      const refTitle = (refSchema.title as string) ?? label;
      // Render as an object block using the resolved schema
      return (
        <FieldRenderer
          fieldName={fieldName}
          property={{ type: 'object', title: refTitle, properties: refProperties, required: refRequired }}
          value={value}
          onChange={onChange}
          mode={mode}
          layout={layout}
          isRequired={isRequired}
          fieldAnnotations={fieldAnnotations}
          path={path}
          depth={depth}
          resolveRef={resolveRef}
          fieldOverrides={fieldOverrides}
        />
      );
    }
  }

  // -- Object with properties ------------------------------------------------
  if (fieldType === 'object' && property.properties) {
    const nestedRequired = property.required || [];
    const objValue = (value as Record<string, unknown>) || {};

    if (mode === 'readonly') {
      return (
        <div className={cn('py-2', depth > 0 && 'border-l-2 border-muted pl-4')}>
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-full text-left"
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
            <span>
              {label}
              {isRequired && <span className="text-destructive ml-0.5">*</span>}
            </span>
            <AnnotationIcon annotation={annotation} />
          </button>
          {!isCollapsed && (
            <div className="mt-2 ml-5 space-y-1">
              {Object.entries(property.properties).map(([nestedName, nestedProp]) => {
                const nestedPath = `${path}/${nestedName}`;
                return (
                  <FieldRenderer
                    key={nestedName}
                    fieldName={nestedName}
                    property={nestedProp}
                    value={objValue[nestedName]}
                    onChange={() => {}}
                    mode="readonly"
                    layout={layout}
                    isRequired={nestedRequired.includes(nestedName)}
                    fieldAnnotations={fieldAnnotations}
                    path={nestedPath}
                    depth={depth + 1}
                    resolveRef={resolveRef}
                  />
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className={cn('space-y-3', depth > 0 && 'border-l-2 border-muted pl-4')}>
        <div
          className="flex items-center gap-2 cursor-pointer select-none"
          onClick={() => setIsCollapsed(!isCollapsed)}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
          <Label className="cursor-pointer">
            {label}
            {isRequired && <span className="text-destructive ml-0.5">*</span>}
            <span className="text-xs text-muted-foreground ml-2">(object)</span>
          </Label>
          <AnnotationIcon annotation={annotation} />
        </div>

        {!isCollapsed && (
          <div className="space-y-4 ml-2">
            {Object.entries(property.properties).map(([nestedName, nestedProp]) => {
              const nestedPath = `${path}/${nestedName}`;
              return (
                <FieldRenderer
                  key={nestedName}
                  fieldName={nestedName}
                  property={nestedProp}
                  value={objValue[nestedName]}
                  onChange={(nestedValue) => {
                    onChange({
                      ...objValue,
                      [nestedName]: nestedValue,
                    });
                  }}
                  mode={mode}
                  layout={layout}
                  isRequired={nestedRequired.includes(nestedName)}
                  fieldAnnotations={fieldAnnotations}
                  path={nestedPath}
                  depth={depth + 1}
                  fieldOverrides={fieldOverrides}
                />
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // -- Array -----------------------------------------------------------------
  if (fieldType === 'array' && property.items) {
    const arrayValue = Array.isArray(value) ? (value as unknown[]) : [];
    const itemSchema = property.items;
    const itemType = itemSchema.type || 'string';
    const isObjectArray = itemType === 'object' && itemSchema.properties;

    if (mode === 'readonly') {
      return (
        <div className={cn('py-2', depth > 0 && 'border-l-2 border-muted pl-4')}>
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-full text-left"
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
            <span>
              {label}
              {isRequired && <span className="text-destructive ml-0.5">*</span>}
            </span>
            <span className="text-xs text-muted-foreground ml-1">({arrayValue.length} items)</span>
            <AnnotationIcon annotation={annotation} />
          </button>
          {!isCollapsed && (
            <div className="mt-2 ml-5 space-y-2">
              {arrayValue.length === 0 && <span className="text-sm text-muted-foreground italic">Empty list</span>}
              {arrayValue.map((item, index) => {
                const itemPath = `${path}/${index}`;
                if (isObjectArray && typeof item === 'object' && item !== null) {
                  return (
                    <div key={index} className="rounded-lg border border-border bg-muted/30 p-3">
                      <span className="text-xs font-semibold text-muted-foreground mb-2 block">{index + 1}.</span>
                      {Object.entries(itemSchema.properties!).map(([nestedName, nestedProp]) => {
                        const nestedPath = `${itemPath}/${nestedName}`;
                        return (
                          <FieldRenderer
                            key={nestedName}
                            fieldName={nestedName}
                            property={nestedProp}
                            value={(item as Record<string, unknown>)[nestedName]}
                            onChange={() => {}}
                            mode="readonly"
                            layout={layout}
                            isRequired={itemSchema.required?.includes(nestedName) ?? false}
                            fieldAnnotations={fieldAnnotations}
                            path={nestedPath}
                            depth={depth + 1}
                            fieldOverrides={fieldOverrides}
                          />
                        );
                      })}
                    </div>
                  );
                }
                return (
                  <div key={index} className="text-sm text-foreground">
                    {index + 1}. {String(item)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // Edit mode for arrays
    const addItem = () => {
      if (isObjectArray) {
        onChange([...arrayValue, {}]);
      } else {
        onChange([...arrayValue, '']);
      }
    };

    const removeItem = (index: number) => {
      onChange(arrayValue.filter((_, i) => i !== index));
    };

    const updateItem = (index: number, newValue: unknown) => {
      const updated = [...arrayValue];
      updated[index] = newValue;
      onChange(updated);
    };

    return (
      <div className={cn('space-y-3', depth > 0 && 'border-l-2 border-muted pl-4')}>
        <div
          className="flex items-center gap-2 cursor-pointer select-none"
          onClick={() => setIsCollapsed(!isCollapsed)}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
          <Label className="cursor-pointer">
            {label}
            {isRequired && <span className="text-destructive ml-0.5">*</span>}
            <span className="text-xs text-muted-foreground ml-2">(array of {itemType})</span>
          </Label>
          <span className="text-xs text-muted-foreground">({arrayValue.length} items)</span>
          <AnnotationIcon annotation={annotation} />
        </div>

        {!isCollapsed && (
          <div className="space-y-3 ml-2">
            {arrayValue.map((item, index) => {
              const itemPath = `${path}/${index}`;
              return (
                <div key={index} className="flex gap-2 items-start">
                  <div className="flex-1">
                    {isObjectArray ? (
                      <div className={cn('border rounded-md p-3', isDark ? 'bg-white/5' : 'bg-muted/30')}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-muted-foreground">Item {index + 1}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                            onClick={() => removeItem(index)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                        {Object.entries(itemSchema.properties!).map(([nestedName, nestedProp]) => {
                          const nestedPath = `${itemPath}/${nestedName}`;
                          const itemObj = (item as Record<string, unknown>) || {};
                          return (
                            <div key={nestedName} className="mb-3 last:mb-0">
                              <FieldRenderer
                                fieldName={nestedName}
                                property={nestedProp}
                                value={itemObj[nestedName]}
                                onChange={(nestedValue) => {
                                  updateItem(index, {
                                    ...itemObj,
                                    [nestedName]: nestedValue,
                                  });
                                }}
                                mode={mode}
                                layout={layout}
                                isRequired={itemSchema.required?.includes(nestedName) ?? false}
                                fieldAnnotations={fieldAnnotations}
                                path={nestedPath}
                                depth={depth + 1}
                                fieldOverrides={fieldOverrides}
                              />
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Input
                          type={itemType === 'number' || itemType === 'integer' ? 'number' : 'text'}
                          placeholder={`Item ${index + 1}`}
                          value={String(item ?? '')}
                          onChange={(e) =>
                            updateItem(
                              index,
                              itemType === 'number' || itemType === 'integer' ? Number(e.target.value) : e.target.value,
                            )
                          }
                          className={cn(
                            'flex-1',
                            isDark
                              ? 'bg-slate-950 border-slate-700 focus-visible:ring-blue-500/40 focus-visible:border-blue-500'
                              : 'bg-white border-slate-300 focus-visible:ring-blue-500/30 focus-visible:border-blue-500',
                          )}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-10 w-10 p-0 text-destructive hover:text-destructive"
                          onClick={() => removeItem(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            <Button variant="outline" size="sm" onClick={addItem} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add {isObjectArray ? 'Item' : 'Value'}
            </Button>
          </div>
        )}
      </div>
    );
  }

  // -- Enum (select) ---------------------------------------------------------
  if (property.enum && property.enum.length > 0) {
    if (mode === 'readonly') {
      return (
        <ReadonlyFieldShell layout={layout} label={label} isRequired={isRequired} annotation={annotation}>
          <span className="text-sm text-foreground">{String(value ?? '')}</span>
        </ReadonlyFieldShell>
      );
    }

    return (
      <FormFieldShell
        layout={layout}
        label={label}
        isRequired={isRequired}
        annotation={annotation}
        error={<FieldErrorMessage annotation={annotation} />}
      >
        <Select value={String(value ?? '')} onValueChange={(v) => onChange(v)}>
          <SelectTrigger
            className={cn(
              'w-full',
              annotation?.status === 'fail' && 'border-destructive',
              isDark
                ? 'bg-slate-950 border-slate-700 focus-visible:ring-blue-500/40 focus-visible:border-blue-500'
                : 'bg-white border-slate-300 focus-visible:ring-blue-500/30 focus-visible:border-blue-500',
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Select...</SelectItem>
            {property.enum.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormFieldShell>
    );
  }

  // -- Simple fields (string, number, integer, date, email) ------------------
  const inputType = (() => {
    if (fieldType === 'number' || fieldType === 'integer') return 'number';
    if (property.format === 'date' || property.format === 'date-time') return 'date';
    if (property.format === 'email') return 'email';
    return 'text';
  })();

  if (mode === 'readonly') {
    // If value is an object/array (e.g. $ref field the schema didn't inline), render as JSON
    const displayValue =
      value !== null && typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value ?? '');
    const isJson = value !== null && typeof value === 'object';

    return (
      <ReadonlyFieldShell layout={layout} label={label} isRequired={isRequired} annotation={annotation}>
        {isJson ? (
          <pre className="text-sm text-foreground break-words whitespace-pre-wrap overflow-auto">
            <code>{displayValue}</code>
          </pre>
        ) : (
          <span className="text-sm text-foreground break-words">{displayValue}</span>
        )}
      </ReadonlyFieldShell>
    );
  }

  return (
    <FormFieldShell
      layout={layout}
      label={label}
      isRequired={isRequired}
      annotation={annotation}
      htmlFor={path}
      error={<FieldErrorMessage annotation={annotation} />}
    >
      <Input
        id={path}
        type={inputType}
        placeholder={`Enter ${label.toLowerCase()}`}
        value={String(value ?? '')}
        onChange={(e) =>
          onChange(fieldType === 'number' || fieldType === 'integer' ? Number(e.target.value) : e.target.value)
        }
        className={cn(
          'w-full',
          annotation?.status === 'fail' && 'border-destructive',
          isDark
            ? 'bg-slate-950 border-slate-700 focus-visible:ring-blue-500/40 focus-visible:border-blue-500'
            : 'bg-white border-slate-300 focus-visible:ring-blue-500/30 focus-visible:border-blue-500',
        )}
      />
    </FormFieldShell>
  );
}

// ---------------------------------------------------------------------------
// SchemaForm (main export)
// ---------------------------------------------------------------------------

export function SchemaForm({
  schema,
  values,
  onChange,
  mode,
  layout: layoutProp,
  fieldAnnotations,
  resolveRef,
  fieldOverrides,
}: SchemaFormProps) {
  const properties = (schema.properties || {}) as Record<string, SchemaProperty>;
  const required = (schema.required || []) as string[];
  const controlled = layoutProp !== undefined;
  const [ownedLayout, setOwnedLayout] = useState<'stacked' | 'inline'>(readStoredSchemaFormLayout);
  const layout = controlled ? layoutProp : ownedLayout;

  const toggleLayout = useCallback(() => {
    setOwnedLayout((prev) => {
      const next = prev === 'inline' ? 'stacked' : 'inline';
      writeStoredSchemaFormLayout(next);
      return next;
    });
  }, []);

  return (
    <div className={cn('flex flex-col', layout === 'inline' ? 'gap-3' : 'gap-4')}>
      {!controlled && mode === 'edit' ? (
        <div className="flex items-center justify-end">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            title={
              layout === 'stacked'
                ? 'Switch to compact (labels beside fields)'
                : 'Switch to comfortable (labels above fields)'
            }
            aria-label="Toggle form layout"
            data-testid="schema-form-layout-toggle"
            onClick={toggleLayout}
          >
            {layout === 'stacked' ? <AlignLeft className="h-4 w-4" /> : <Rows3 className="h-4 w-4" />}
          </Button>
        </div>
      ) : null}
      {Object.entries(properties).map(([fieldName, property]) => {
        const path = `/${fieldName}`;
        return (
          <FieldRenderer
            key={fieldName}
            fieldName={fieldName}
            property={property}
            value={values[fieldName]}
            onChange={(fieldValue) => {
              onChange({
                ...values,
                [fieldName]: fieldValue,
              });
            }}
            mode={mode}
            layout={layout}
            isRequired={required.includes(fieldName)}
            fieldAnnotations={fieldAnnotations}
            path={path}
            depth={0}
            resolveRef={resolveRef}
            fieldOverrides={fieldOverrides}
          />
        );
      })}
    </div>
  );
}
