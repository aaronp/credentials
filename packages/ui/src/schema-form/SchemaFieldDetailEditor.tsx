import { List, Plus, Star, Trash2, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/button.js';
import type { ComboboxOption } from '../components/ui/combobox.js';
import { Combobox } from '../components/ui/combobox.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { Textarea } from '../components/ui/textarea.js';
import { cn } from '../lib/utils.js';
import { FieldTypeIcon } from './SchemaFieldTypeIcon.js';
import { FIELD_TYPE_LABELS, FIELD_TYPES, type FieldWithId, MAX_DEPTH_WARNING } from './schema-field-model.js';

type SchemaFieldDetailEditorProps = {
  field: FieldWithId;
  depth?: number;
  schemaOptions: ComboboxOption[];
  onUpdate: (updates: Partial<FieldWithId>) => void;
  autoFocusName?: boolean;
  onNameFocused?: () => void;
  /** Enter in the name field — typically add a sibling and focus it. */
  onNameEnter?: () => void;
  canRemove?: boolean;
  onRemove?: () => void;
};

function TogglePill({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? 'default' : 'outline'}
      className={cn('h-7 shrink-0 rounded-full px-3 text-xs', !active && 'bg-background')}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}

function IconToggle({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant={active ? 'default' : 'outline'}
      className={cn('h-8 w-8 shrink-0', !active && 'bg-background')}
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function DeleteFieldButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
      title={`Delete ${label}`}
      aria-label={`Delete ${label}`}
      onClick={onClick}
    >
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  );
}

export function SchemaFieldDetailEditor({
  field,
  depth = 0,
  schemaOptions,
  onUpdate,
  autoFocusName = false,
  onNameFocused,
  onNameEnter,
  canRemove = false,
  onRemove,
}: SchemaFieldDetailEditorProps) {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const [newOption, setNewOption] = useState('');
  const [showDescription, setShowDescription] = useState(() => Boolean(field.description));
  const showDepthWarning = depth >= MAX_DEPTH_WARNING;
  const deleteLabel = field.name.trim() || 'field';

  useEffect(() => {
    if (!autoFocusName) return;
    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus();
      onNameFocused?.();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [autoFocusName, onNameFocused]);

  const addOption = () => {
    if (!newOption.trim()) return;
    onUpdate({ options: [...(field.options || []), newOption.trim()] });
    setNewOption('');
  };

  const removeOption = (optionIndex: number) => {
    onUpdate({ options: (field.options || []).filter((_, i) => i !== optionIndex) });
  };

  const setType = (type: FieldWithId['type']) => {
    onUpdate({
      type,
      options: type === 'choice' ? field.options || [] : undefined,
      fields:
        type === 'object'
          ? field.fields || [{ id: crypto.randomUUID(), name: '', type: 'string', required: true }]
          : undefined,
      schemaId: type === 'schema' ? field.schemaId : undefined,
    });
  };

  const toggleDescription = () => {
    setShowDescription((open) => {
      const next = !open;
      if (next) {
        window.setTimeout(() => descriptionRef.current?.focus(), 0);
      }
      return next;
    });
  };

  const toggleRequired = () => onUpdate({ required: !field.required });
  const toggleMultiple = () => onUpdate({ isArray: !field.isArray });

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8 shrink-0"
              title={FIELD_TYPE_LABELS[field.type]}
              aria-label={`Field type: ${FIELD_TYPE_LABELS[field.type]}`}
            >
              <FieldTypeIcon type={field.type} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-[10rem]">
            {FIELD_TYPES.map((type) => (
              <DropdownMenuItem
                key={type}
                onClick={() => setType(type)}
                className={cn('gap-2', field.type === type && 'bg-accent')}
              >
                <FieldTypeIcon type={type} />
                {FIELD_TYPE_LABELS[type]}
                {type === 'object' && showDepthWarning && <span className="ml-auto text-xs text-amber-500">deep</span>}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Input
          ref={nameInputRef}
          id={`field-name-${field.id}`}
          className="h-8 min-w-0 flex-1"
          placeholder="Field name"
          value={field.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            onNameEnter?.();
          }}
        />

        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <TogglePill active={Boolean(field.required)} label="Required" onClick={toggleRequired} />
          <TogglePill active={Boolean(field.isArray)} label="Multiple" onClick={toggleMultiple} />
          {canRemove && onRemove ? <DeleteFieldButton label={deleteLabel} onClick={onRemove} /> : null}
        </div>
      </div>

      <div className="flex items-center gap-1 md:hidden">
        <IconToggle active={Boolean(field.required)} label="Required" onClick={toggleRequired}>
          <Star className={cn('h-4 w-4', field.required && 'fill-current')} />
        </IconToggle>
        <IconToggle active={Boolean(field.isArray)} label="Multiple" onClick={toggleMultiple}>
          <List className="h-4 w-4" />
        </IconToggle>
        <div className="min-w-0 flex-1" />
        {canRemove && onRemove ? <DeleteFieldButton label={deleteLabel} onClick={onRemove} /> : null}
      </div>

      <button
        type="button"
        className={cn(
          'self-start text-xs underline-offset-4 hover:underline',
          showDescription ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
        )}
        aria-expanded={showDescription}
        aria-controls={`field-desc-${field.id}`}
        onClick={toggleDescription}
      >
        Description
      </button>

      {showDescription && (
        <Textarea
          ref={descriptionRef}
          id={`field-desc-${field.id}`}
          placeholder="Optional field description"
          value={field.description || ''}
          onChange={(e) => onUpdate({ description: e.target.value || undefined })}
          rows={2}
        />
      )}

      {field.type === 'schema' && (
        <div className="space-y-2">
          <Label>Referenced schema</Label>
          <Combobox
            options={schemaOptions}
            value={field.schemaId || ''}
            onChange={(value) => onUpdate({ schemaId: value })}
            placeholder="Search schemas..."
            emptyText="No schemas found."
          />
        </div>
      )}

      {field.type === 'choice' && (
        <div className="space-y-2">
          <Label>Options</Label>
          <div className="flex flex-wrap gap-2">
            {(field.options || []).map((option, optionIndex) => (
              <span key={optionIndex} className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-sm">
                {option}
                <button
                  type="button"
                  onClick={() => removeOption(optionIndex)}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label={`Remove ${option}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Add choice option..."
              value={newOption}
              onChange={(e) => setNewOption(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addOption();
                }
              }}
            />
            <Button type="button" size="sm" variant="outline" onClick={addOption}>
              <Plus className="mr-1 h-3 w-3" />
              Add
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
