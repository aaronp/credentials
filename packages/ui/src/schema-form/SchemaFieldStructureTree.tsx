import { closestCenter, DndContext, type DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronDown, ChevronLeft, ChevronRight, GripVertical, Plus } from 'lucide-react';
import { type CSSProperties, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '../components/ui/button.js';
import type { ComboboxOption } from '../components/ui/combobox.js';
import { useIsMobile } from '../lib/use-is-mobile.js';
import { cn } from '../lib/utils.js';
import { SchemaFieldBreadcrumbs } from './SchemaFieldBreadcrumbs.js';
import { SchemaFieldDetailEditor } from './SchemaFieldDetailEditor.js';
import { FieldTypeIcon } from './SchemaFieldTypeIcon.js';
import { type FieldWithId, fieldDisplayName, fieldSummaryLine } from './schema-field-model.js';
import { buildBreadcrumbs, type FieldPath, fieldAtPath } from './schema-field-tree.js';

type SchemaFieldStructureTreeProps = {
  fields: FieldWithId[];
  rootLabel?: string;
  schemaOptions: ComboboxOption[];
  onReorderSiblings: (parentPath: FieldPath, activeId: string, overId: string) => void;
  onUpdateField: (path: FieldPath, updates: Partial<FieldWithId>) => void;
  onAddSubField: (parentPath: FieldPath) => void;
  onAddRootField: () => void;
  onRequestRemove: (path: FieldPath) => void;
  focusNameFieldId: string | null;
  onNameFocused: () => void;
};

/** Rail + owner-chip colors that cycle by nesting depth so each level reads distinctly. */
const DEPTH_PALETTE = [
  {
    rail: 'border-sky-400',
    chip: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
    accent: 'text-sky-700 dark:text-sky-300',
    objectCard: 'border-sky-200 bg-sky-50 dark:border-sky-800 dark:bg-sky-950/40',
    addButton:
      'border-sky-300 bg-sky-50/80 text-sky-700 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/30 dark:text-sky-300',
    addDashed:
      'border-dashed border-sky-300 bg-sky-50/50 text-sky-600 hover:bg-sky-50 dark:border-sky-700 dark:bg-sky-950/20 dark:text-sky-400',
  },
  {
    rail: 'border-violet-400',
    chip: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
    accent: 'text-violet-700 dark:text-violet-300',
    objectCard: 'border-violet-200 bg-violet-50 dark:border-violet-800 dark:bg-violet-950/40',
    addButton:
      'border-violet-300 bg-violet-50/80 text-violet-700 hover:bg-violet-100 dark:border-violet-700 dark:bg-violet-950/30 dark:text-violet-300',
    addDashed:
      'border-dashed border-violet-300 bg-violet-50/50 text-violet-600 hover:bg-violet-50 dark:border-violet-700 dark:bg-violet-950/20 dark:text-violet-400',
  },
  {
    rail: 'border-emerald-400',
    chip: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    accent: 'text-emerald-700 dark:text-emerald-300',
    objectCard: 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40',
    addButton:
      'border-emerald-300 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300',
    addDashed:
      'border-dashed border-emerald-300 bg-emerald-50/50 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400',
  },
  {
    rail: 'border-amber-400',
    chip: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
    accent: 'text-amber-700 dark:text-amber-300',
    objectCard: 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40',
    addButton:
      'border-amber-300 bg-amber-50/80 text-amber-700 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300',
    addDashed:
      'border-dashed border-amber-300 bg-amber-50/50 text-amber-600 hover:bg-amber-50 dark:border-amber-700 dark:bg-amber-950/20 dark:text-amber-400',
  },
  {
    rail: 'border-rose-400',
    chip: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
    accent: 'text-rose-700 dark:text-rose-300',
    objectCard: 'border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40',
    addButton:
      'border-rose-300 bg-rose-50/80 text-rose-700 hover:bg-rose-100 dark:border-rose-700 dark:bg-rose-950/30 dark:text-rose-300',
    addDashed:
      'border-dashed border-rose-300 bg-rose-50/50 text-rose-600 hover:bg-rose-50 dark:border-rose-700 dark:bg-rose-950/20 dark:text-rose-400',
  },
] as const;

function depthStyle(depth: number) {
  return DEPTH_PALETTE[depth % DEPTH_PALETTE.length]!;
}

function FieldsHeading({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-sm font-semibold">Fields</div>
      <button
        type="button"
        aria-label="Add field"
        data-testid="schema-add-field"
        onClick={onAdd}
        className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

function AddFieldButton({
  label,
  onClick,
  className,
  style,
}: {
  label: string;
  onClick: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className={cn('mt-1 h-7 gap-1 px-2 text-xs', className)}
      style={style}
      onClick={onClick}
    >
      <Plus className="h-3 w-3" />
      {label}
    </Button>
  );
}

/** "Owner clip" — names the object whose sub-fields follow, tinted to match the rail. */
function GroupOwnerChip({ name, chipClassName }: { name: string; chipClassName: string }) {
  return (
    <span
      className={cn(
        'mb-1 inline-flex max-w-full items-center gap-1 truncate rounded-full px-2 py-0.5 text-[11px] font-medium',
        chipClassName,
      )}
    >
      {'{ }'} {name}
    </span>
  );
}

function SortableFieldRow({
  field,
  path,
  depth,
  schemaOptions,
  canRemove,
  expanded,
  onToggleExpand,
  onDrillIn,
  onUpdate,
  onRequestRemove,
  focusNameFieldId,
  onNameFocused,
  onNameEnter,
}: {
  field: FieldWithId;
  path: FieldPath;
  depth: number;
  schemaOptions: ComboboxOption[];
  canRemove: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  /** When set (mobile), the object chevron navigates into the field instead of expanding inline. */
  onDrillIn?: () => void;
  onUpdate: (updates: Partial<FieldWithId>) => void;
  onRequestRemove: (path: FieldPath) => void;
  focusNameFieldId: string | null;
  onNameFocused: () => void;
  onNameEnter: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: field.id });
  const isObject = field.type === 'object';

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('py-1', isDragging && 'opacity-60')}
    >
      <div className="flex items-start gap-1">
        <button
          type="button"
          className="mt-1.5 cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
          aria-label="Drag to reorder"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>

        {isObject ? (
          <button
            type="button"
            className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
            onClick={onDrillIn ?? onToggleExpand}
            aria-label={onDrillIn ? 'Open object' : expanded ? 'Collapse sub-fields' : 'Expand sub-fields'}
          >
            {onDrillIn ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : expanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        ) : (
          <span className="mt-1 inline-block h-5 w-5 shrink-0" />
        )}

        <SchemaFieldDetailEditor
          field={field}
          depth={depth}
          schemaOptions={schemaOptions}
          onUpdate={onUpdate}
          autoFocusName={focusNameFieldId === field.id}
          onNameFocused={onNameFocused}
          onNameEnter={onNameEnter}
          canRemove={canRemove}
          onRemove={() => onRequestRemove(path)}
        />
      </div>
    </div>
  );
}

/** Recursive inline tree used on desktop, with a colored rail + owner chip per nested group. */
function TreeBranch({
  fields,
  parentPath,
  depth,
  schemaOptions,
  expandedIds,
  onToggleExpandId,
  onReorderSiblings,
  onUpdateField,
  onAddSubField,
  onRequestRemove,
  focusNameFieldId,
  onNameFocused,
}: {
  fields: FieldWithId[];
  parentPath: FieldPath;
  depth: number;
  schemaOptions: ComboboxOption[];
  expandedIds: Set<string>;
  onToggleExpandId: (id: string) => void;
  onReorderSiblings: (parentPath: FieldPath, activeId: string, overId: string) => void;
  onUpdateField: (path: FieldPath, updates: Partial<FieldWithId>) => void;
  onAddSubField: (parentPath: FieldPath) => void;
  onRequestRemove: (path: FieldPath) => void;
  focusNameFieldId: string | null;
  onNameFocused: () => void;
}) {
  const dndId = useId();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onReorderSiblings(parentPath, String(active.id), String(over.id));
  };

  return (
    <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {fields.map((field) => {
            const path = [...parentPath, field.id];
            const isObject = field.type === 'object';
            const expanded = expandedIds.has(field.id);
            const childStyle = depthStyle(depth);

            return (
              <div key={field.id}>
                <SortableFieldRow
                  field={field}
                  path={path}
                  depth={depth}
                  schemaOptions={schemaOptions}
                  canRemove={fields.length > 1}
                  expanded={expanded}
                  onToggleExpand={() => onToggleExpandId(field.id)}
                  onUpdate={(updates) => onUpdateField(path, updates)}
                  onRequestRemove={onRequestRemove}
                  focusNameFieldId={focusNameFieldId}
                  onNameFocused={onNameFocused}
                  onNameEnter={() => onAddSubField(parentPath)}
                />
                {isObject && expanded && (
                  <div className={cn('ml-3 border-l-2 pl-3', childStyle.rail)}>
                    <GroupOwnerChip name={fieldDisplayName(field)} chipClassName={childStyle.chip} />
                    {(field.fields?.length ?? 0) > 0 && (
                      <TreeBranch
                        fields={field.fields!}
                        parentPath={path}
                        depth={depth + 1}
                        schemaOptions={schemaOptions}
                        expandedIds={expandedIds}
                        onToggleExpandId={onToggleExpandId}
                        onReorderSiblings={onReorderSiblings}
                        onUpdateField={onUpdateField}
                        onAddSubField={onAddSubField}
                        onRequestRemove={onRequestRemove}
                        focusNameFieldId={focusNameFieldId}
                        onNameFocused={onNameFocused}
                      />
                    )}
                    <AddFieldButton label="Add sub-field" className="ml-7" onClick={() => onAddSubField(path)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SortableContext>
    </DndContext>
  );
}

/** Full-width add button styled to match the current nesting depth on mobile. */
function MobileAddFieldButton({
  label,
  onClick,
  levelStyle,
  dashed = false,
}: {
  label: string;
  onClick: () => void;
  levelStyle: (typeof DEPTH_PALETTE)[number];
  dashed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-medium transition-colors',
        dashed ? levelStyle.addDashed : levelStyle.addButton,
      )}
    >
      <Plus className="h-4 w-4" />
      {label}
    </button>
  );
}

function MobileTypeIconBox({ type }: { type: FieldWithId['type'] }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-background/80">
      <FieldTypeIcon type={type} className="h-4 w-4" />
    </div>
  );
}

/** Tappable object row — drills into nested fields. */
function MobileObjectFieldCard({
  field,
  levelStyle,
  onDrillIn,
}: {
  field: FieldWithId;
  levelStyle: (typeof DEPTH_PALETTE)[number];
  onDrillIn: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onDrillIn}
      className={cn('w-full rounded-xl border p-3 text-left shadow-sm transition-colors', levelStyle.objectCard)}
    >
      <div className="flex items-center gap-3">
        <MobileTypeIconBox type="object" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium">{fieldDisplayName(field)}</div>
          <div className="text-xs text-muted-foreground">{fieldSummaryLine(field)}</div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </div>
    </button>
  );
}

/** Scalar field card with inline editing. */
function MobileScalarFieldCard({
  field,
  path,
  depth,
  schemaOptions,
  canRemove,
  onUpdate,
  onRequestRemove,
  focusNameFieldId,
  onNameFocused,
  onNameEnter,
}: {
  field: FieldWithId;
  path: FieldPath;
  depth: number;
  schemaOptions: ComboboxOption[];
  canRemove: boolean;
  onUpdate: (updates: Partial<FieldWithId>) => void;
  onRequestRemove: (path: FieldPath) => void;
  focusNameFieldId: string | null;
  onNameFocused: () => void;
  onNameEnter: () => void;
}) {
  return (
    <div className="rounded-xl border bg-card p-3 shadow-sm">
      <div className="flex items-start gap-3">
        <MobileTypeIconBox type={field.type} />
        <div className="min-w-0 flex-1 space-y-1">
          <SchemaFieldDetailEditor
            field={field}
            depth={depth}
            schemaOptions={schemaOptions}
            onUpdate={onUpdate}
            autoFocusName={focusNameFieldId === field.id}
            onNameFocused={onNameFocused}
            onNameEnter={onNameEnter}
            canRemove={canRemove}
            onRemove={() => onRequestRemove(path)}
          />
          <p className="text-xs text-muted-foreground">{fieldSummaryLine(field)}</p>
        </div>
      </div>
    </div>
  );
}

/** Header for the object level currently drilled into. */
function MobileDrillHeader({
  field,
  onUpdate,
}: {
  field: FieldWithId;
  onUpdate: (updates: Partial<FieldWithId>) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <MobileTypeIconBox type="object" />
      <input
        type="text"
        className="min-w-0 flex-1 border-0 bg-transparent p-0 text-xl font-semibold outline-none placeholder:text-muted-foreground focus:ring-0"
        placeholder="Object name"
        value={field.name}
        onChange={(e) => onUpdate({ name: e.target.value })}
        aria-label="Object name"
      />
    </div>
  );
}

/** Flat, card-based list used on mobile; object rows drill into deeper levels. */
function MobileDrillBranch({
  fields,
  focusPath,
  schemaOptions,
  onUpdateField,
  onDrillInto,
  onRequestRemove,
  focusNameFieldId,
  onNameFocused,
  onAddSibling,
}: {
  fields: FieldWithId[];
  focusPath: FieldPath;
  schemaOptions: ComboboxOption[];
  onUpdateField: (path: FieldPath, updates: Partial<FieldWithId>) => void;
  onDrillInto: (path: FieldPath) => void;
  onRequestRemove: (path: FieldPath) => void;
  focusNameFieldId: string | null;
  onNameFocused: () => void;
  onAddSibling: () => void;
}) {
  const listStyle = depthStyle(focusPath.length);

  return (
    <div className="space-y-2">
      {fields.map((field) => {
        const path = [...focusPath, field.id];
        if (field.type === 'object') {
          return (
            <MobileObjectFieldCard
              key={field.id}
              field={field}
              levelStyle={listStyle}
              onDrillIn={() => onDrillInto(path)}
            />
          );
        }
        return (
          <MobileScalarFieldCard
            key={field.id}
            field={field}
            path={path}
            depth={focusPath.length}
            schemaOptions={schemaOptions}
            canRemove={fields.length > 1}
            onUpdate={(updates) => onUpdateField(path, updates)}
            onRequestRemove={onRequestRemove}
            focusNameFieldId={focusNameFieldId}
            onNameFocused={onNameFocused}
            onNameEnter={onAddSibling}
          />
        );
      })}
    </div>
  );
}

export function SchemaFieldStructureTree({
  fields,
  rootLabel = 'Schema',
  schemaOptions,
  onReorderSiblings,
  onUpdateField,
  onAddSubField,
  onAddRootField,
  onRequestRemove,
  focusNameFieldId,
  onNameFocused,
}: SchemaFieldStructureTreeProps) {
  const isMobile = useIsMobile();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [focusPath, setFocusPath] = useState<FieldPath>([]);
  const seenObjectIdsRef = useRef<Set<string>>(new Set());

  const objectFieldIds = useMemo(() => {
    const ids = new Set<string>();
    const walk = (nodes: FieldWithId[]) => {
      for (const node of nodes) {
        if (node.type === 'object') ids.add(node.id);
        if (node.fields?.length) walk(node.fields);
      }
    };
    walk(fields);
    return ids;
  }, [fields]);

  // Auto-expand only newly added object fields — preserve manual collapse across edits.
  useEffect(() => {
    const toExpand: string[] = [];
    for (const id of objectFieldIds) {
      if (!seenObjectIdsRef.current.has(id)) {
        seenObjectIdsRef.current.add(id);
        toExpand.push(id);
      }
    }
    if (toExpand.length === 0) return;
    setExpandedIds((prev) => {
      const next = new Set(prev);
      for (const id of toExpand) next.add(id);
      return next;
    });
  }, [objectFieldIds]);

  // Clamp the drilled-in focus back to the nearest surviving ancestor when a field is
  // deleted or its type changes away from object.
  useEffect(() => {
    if (focusPath.length === 0) return;
    if (fieldAtPath(fields, focusPath)?.type === 'object') return;
    let candidate: FieldPath = focusPath;
    while (candidate.length > 0 && fieldAtPath(fields, candidate)?.type !== 'object') {
      candidate = candidate.slice(0, -1);
    }
    setFocusPath(candidate);
  }, [fields, focusPath]);

  const toggleExpandId = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (isMobile) {
    const focusedObject = focusPath.length > 0 ? fieldAtPath(fields, focusPath) : null;
    const focusedFields = focusPath.length === 0 ? fields : (focusedObject?.fields ?? []);
    const breadcrumbs = buildBreadcrumbs(fields, focusPath, rootLabel);
    const levelStyle = depthStyle(Math.max(0, focusPath.length - 1));
    const listStyle = depthStyle(focusPath.length);
    const parentPath = focusPath.slice(0, -1);
    const parentField = parentPath.length > 0 ? fieldAtPath(fields, parentPath) : null;

    return (
      <div className="space-y-3">
        {focusPath.length === 0 ? (
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Schema</div>
            <div className="text-xl font-semibold">{rootLabel}</div>
          </div>
        ) : null}

        <SchemaFieldBreadcrumbs
          items={breadcrumbs}
          selectedPath={focusPath}
          onNavigate={setFocusPath}
          variant="mobile"
          accentClassName={levelStyle.accent}
        />

        {focusedObject ? (
          <MobileDrillHeader field={focusedObject} onUpdate={(updates) => onUpdateField(focusPath, updates)} />
        ) : null}

        {focusPath.length === 0 ? (
          <FieldsHeading onAdd={onAddRootField} />
        ) : (
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Fields</div>
        )}

        <MobileDrillBranch
          fields={focusedFields}
          focusPath={focusPath}
          schemaOptions={schemaOptions}
          onUpdateField={onUpdateField}
          onDrillInto={setFocusPath}
          onRequestRemove={onRequestRemove}
          focusNameFieldId={focusNameFieldId}
          onNameFocused={onNameFocused}
          onAddSibling={() => onAddSubField(focusPath)}
        />

        {focusPath.length > 0 ? (
          <MobileAddFieldButton
            label="Add sub-field"
            levelStyle={listStyle}
            dashed
            onClick={() => onAddSubField(focusPath)}
          />
        ) : null}

        {parentField ? (
          <button
            type="button"
            className="flex w-full items-center justify-center gap-1 py-1 text-sm text-muted-foreground hover:text-foreground"
            onClick={() => setFocusPath(parentPath)}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            back to {fieldDisplayName(parentField)}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <FieldsHeading onAdd={onAddRootField} />
      <TreeBranch
        fields={fields}
        parentPath={[]}
        depth={0}
        schemaOptions={schemaOptions}
        expandedIds={expandedIds}
        onToggleExpandId={toggleExpandId}
        onReorderSiblings={onReorderSiblings}
        onUpdateField={onUpdateField}
        onAddSubField={onAddSubField}
        onRequestRemove={onRequestRemove}
        focusNameFieldId={focusNameFieldId}
        onNameFocused={onNameFocused}
      />
    </div>
  );
}
